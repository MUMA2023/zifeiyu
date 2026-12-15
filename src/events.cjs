'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { codexQuota } = require('./quota.cjs');
const cmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
const stale = 30 * 60 * 1000;
const ttl = 22000;
const waitTools = new Set([
  'request_user_input',
  'request_user_input_async',
  'functions.request_user_input',
]);
const calls = new Set(['function_call', 'custom_tool_call', 'local_shell_call']);
const results = new Set(['function_call_output', 'custom_tool_call_output']);
function actor(child = false) {
  return {
    child,
    active: false,
    start: 0,
    last: 0,
    end: 0,
    tools: 0,
    pending: new Set(),
    trace: [],
    replay: null,
  };
}
function ingest(a, record) {
  const t = Date.parse(record.timestamp),
    p = record.payload;
  if (!Number.isFinite(t) || !p) return;
  const ev = record.type === 'event_msg' ? p.type : '';
  if (ev === 'token_count' && t >= (a.quota?.at ?? 0)) {
    const sample = codexQuota(p.rate_limits, t);
    if (sample) a.quota = sample;
  }
  if (ev === 'task_started' || ev === 'turn_started') {
    if (a.active && p.turn_id && p.turn_id === a.id) return;
    Object.assign(a, {
      active: true,
      start: t,
      id: p.turn_id,
      last: t,
      end: 0,
      tools: 0,
      trace: [],
      failed: false,
      returned: 0,
      inFlight: new Set(),
      plan: null,
      activity: 'start',
      activityAt: t,
    });
    a.pending.clear();
    return;
  }
  if (!a.active || (p.turn_id && a.id && p.turn_id !== a.id)) return;
  if (
    ev === 'task_complete' ||
    ev === 'turn_complete' ||
    ev === 'turn_aborted' ||
    ev === 'task_aborted' ||
    ev === 'turn_failed'
  ) {
    a.active = false;
    a.last = t;
    const success =
      (ev === 'task_complete' || ev === 'turn_complete') &&
      !a.failed &&
      !['failed', 'aborted', 'interrupted', 'cancelled'].includes(p.status);
    a.end = success ? t : 0;
    if (success && !a.child) a.replay = { start: a.start, end: t, trace: a.trace.slice(-1200) };
    a.pending.clear();
    return;
  }
  if (ev === 'error' && p.will_retry !== true) a.failed = true;
  if (ev === 'item_completed') {
    const kind = {
      FileChange: 'edit',
      CommandExecution: 'command',
      ImageView: 'image',
      McpToolCall: 'tool',
      AgentMessage: 'reply',
    }[p.item?.type];
    if (kind) {
      a.activity = kind;
      a.activityAt = t;
    }
  }
  if (ev === 'plan_update' || ev === 'plan_updated') a.plan = counts(p.plan);
  const old = a.pending.size;
  if (record.type === 'response_item') {
    if (calls.has(p.type)) {
      a.tools++;
      a.activity = 'tool';
      a.activityAt = t;
      if (p.call_id) a.inFlight.add(p.call_id);
      if (p.name === 'update_plan') {
        try {
          a.plan = counts(JSON.parse(p.arguments).plan);
        } catch {}
      }
      if (waitTools.has(p.name)) a.pending.add(p.call_id || 'input');
      a.trace.push([t, 1]);
    } else if (results.has(p.type)) {
      if (a.inFlight.delete(p.call_id)) a.returned++;
      a.pending.delete(p.call_id || 'input');
    }
  } else if (
    [
      'request_user_input',
      'exec_approval_request',
      'apply_patch_approval_request',
      'request_permissions',
    ].includes(ev)
  ) {
    a.pending.add(p.call_id || p.id || 'input');
  } else if (
    [
      'user_input_response',
      'approval_response',
      'exec_approval_response',
      'permissions_response',
    ].includes(ev)
  ) {
    a.pending.delete(p.call_id || p.id || 'input');
  }
  if (!!old !== !!a.pending.size) a.trace.push([t, a.pending.size ? 3 : 2]);
  if (a.trace.length > 2400) a.trace.splice(0, 1200);
  a.last = t;
}
function counts(plan) {
  if (!Array.isArray(plan) || !plan.length) return null;
  return { done: plan.filter((p) => p?.status === 'completed').length, total: plan.length };
}
function snapshot(all, now = Date.now()) {
  const active = all.filter((a) => a.active && now - a.last < stale);
  const ended = all.filter((a) => !a.child && a.end && now - a.end < ttl);
  const latest = ended.sort((a, b) => b.end - a.end)[0];
  const waiting = active.some((a) => a.pending.size);
  const mode = waiting ? 3 : active.length > 1 ? 2 : active.length ? 1 : latest ? 4 : 0;
  const relevant = active.length ? active : latest ? [latest] : [];
  return {
    mode,
    active: active.length,
    tools: relevant.reduce((v, a) => v + a.tools, 0),
    last: all.reduce((v, a) => Math.max(v, a.last), 0),
    ended: latest?.end || 0,
    replay: all.some((a) => a.replay),
    matched: all.length > 0,
  };
}
function replay(all) {
  const a = all
    .map((a) => a.replay)
    .filter(Boolean)
    .sort((a, b) => b.end - a.end)[0];
  if (!a) return null;
  const start = Math.max(a.start, a.end - 60000);
  let wait = false,
    tools = 0;
  for (const [t, k] of a.trace)
    if (t < start) {
      if (k === 1) tools++;
      else wait = k === 3;
    }
  return {
    duration: a.end - start,
    wait,
    tools,
    events: a.trace.filter(([t]) => t >= start && t <= a.end).map(([t, k]) => [t - start, k]),
  };
}
// Never retain prompts, arguments, tool outputs, file contents or model messages.
function line(a, s) {
  if (!s || !s.startsWith('{')) return;
  const head = s.slice(0, 190);
  if (!/"type"\s*:\s*"(event_msg|response_item|token_usage_record)"/.test(head)) return;
  if (s.length > 1024 * 1024) return;
  try {
    ingest(a, JSON.parse(s));
  } catch {}
}
function read(fd, pos, len) {
  const bytes = Buffer.allocUnsafe(len);
  const n = fs.readSync(fd, bytes, 0, len, pos);
  return bytes.subarray(0, n);
}
function metadata(fd, sz) {
  let data = Buffer.alloc(0);
  while (data.length < Math.min(sz, 2097152)) {
    const buf = read(fd, data.length, Math.min(32768, sz - data.length));
    if (!buf.length) break;
    data = Buffer.concat([data, buf]);
    const i = data.indexOf(10);
    if (i !== -1) {
      const first = JSON.parse(data.subarray(0, i).toString('utf8'));
      if (first.type !== 'session_meta') return false;
      return first.payload;
    }
  }
  return null;
}
// Read back to the last two turns, not the whole conversation on each poll.
function tailOffset(fd, size) {
  let pos = size,
    n = 0,
    overlap = '';
  while (pos > 0 && n < 2) {
    const begin = Math.max(0, pos - 262144);
    const part = read(fd, begin, pos - begin).toString('latin1');
    for (const m of (part + overlap).matchAll(
      /\n\{"timestamp":"[^"]+","type":"event_msg","payload":\{"type":"(?:task_started|turn_started)"/g,
    ))
      if (m.index < part.length) n++;
    overlap = part.slice(0, 160);
    pos = begin;
  }
  return pos;
}
function feed(file, fd, sz) {
  while (file.pos < sz) {
    const bytes = read(fd, file.pos, Math.min(131072, sz - file.pos));
    if (!bytes.length) break;
    file.pos += bytes.length;
    let p = 0;
    while (p < bytes.length) {
      const i = bytes.indexOf(10, p),
        piece = bytes.subarray(p, i < 0 ? bytes.length : i);
      if (file.pending !== null) {
        if (file.pending.length + piece.length > 1048576) file.pending = null;
        else file.pending = Buffer.concat([file.pending, piece]);
      }
      if (i < 0) break;
      if (file.pending?.length) line(file.a, file.pending.toString('utf8'));
      file.pending = Buffer.alloc(0);
      p = i + 1;
    }
  }
}
class Reader {
  constructor(folder, project) {
    this.root = folder;
    this.project = cmp(project);
    this.files = new Map();
    this.skip = new Set();
    this.next = 0;
    this.dirty = new Set();
  }
  inspect(name) {
    if (this.skip.has(name)) return;
    let fd;
    try {
      const stat = fs.lstatSync(name);
      if (!stat.isFile()) return;
      let f = this.files.get(name);
      if (f && f.pos === stat.size && f.ino === stat.ino) return;
      fd = fs.openSync(name, 'r');
      if (!f || f.pos > stat.size || f.ino !== stat.ino) {
        const meta = metadata(fd, stat.size);
        if (meta === null) return;
        const sub = meta?.source?.subagent;
        if (!meta?.cwd || cmp(meta.cwd) !== this.project || (sub && !sub.thread_spawn)) {
          this.skip.add(name);
          this.files.delete(name);
          return;
        }
        f = {
          ino: stat.ino,
          a: actor(!!sub),
          pos: tailOffset(fd, stat.size),
          pending: Buffer.alloc(0),
        };
        f.a.thread = meta.id;
        this.files.set(name, f);
      }
      feed(f, fd, stat.size);
    } catch (e) {
      if (e.code === 'ENOENT') this.files.delete(name);
      else this.error = true;
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
  }
  watch() {
    // Older open chats can append to the directory of the day they were created.
    try {
      this.watcher = fs.watch(this.root, { recursive: true, persistent: false }, (_, n) => {
        if (n && /^\d{4}[\\/]\d\d[\\/]\d\d[\\/]rollout-[\w-]+\.jsonl$/.test(n))
          this.dirty.add(path.join(this.root, n));
      });
      this.watcher.on('error', () => this.watcher.close());
    } catch {}
  }
  scan(now = Date.now()) {
    this.error = false;
    if (now >= this.next) {
      this.next = now + 4000;
      for (const d of new Set(
        [now, now - 86400000].flatMap((t) => {
          const date = new Date(t);
          return [
            date.toISOString().slice(0, 10),
            new Date(t - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
          ];
        }),
      )) {
        const dir = path.join(this.root, ...d.split('-'));
        try {
          for (const name of fs.readdirSync(dir))
            if (/^rollout-[\w-]+\.jsonl$/.test(name)) this.dirty.add(path.join(dir, name));
        } catch (e) {
          if (e.code !== 'ENOENT') this.error = true;
        }
      }
    }
    for (const name of this.files.keys()) this.dirty.add(name);
    for (const name of this.dirty) this.inspect(name);
    this.dirty.clear();
    return [...this.files.values()].map((f) => f.a);
  }
}
module.exports = { Reader, actor, ingest, snapshot, replay, ttl };
