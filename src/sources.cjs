'use strict';
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { actor, ingest, snapshot } = require('./events.cjs');
const canonical = (p) =>
  process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
function apply(a, kind, at, call) {
  if (!Number.isFinite(at) || at <= 0) return;
  const send = (type, extra = {}, record = 'event_msg') =>
    ingest(a, { timestamp: new Date(at).toISOString(), type: record, payload: { type, ...extra } });
  if (kind === 'start') {
    send('task_started');
    return;
  }
  if (!a.active) return;
  if (kind === 'tool' || kind === 'ask') {
    send(
      'function_call',
      {
        call_id: call || String(a.tools + 1),
        name: kind === 'ask' ? 'request_user_input' : 'tool',
      },
      'response_item',
    );
  } else if (kind === 'result') {
    send(
      'function_call_output',
      { call_id: call || a.inFlight.values().next().value },
      'response_item',
    );
  } else if (kind === 'done') send('task_complete');
  else if (kind === 'abort') send('turn_aborted');
  else if (kind === 'reply') send('item_completed', { item: { type: 'AgentMessage' } });
}
function status(source, now, available = true) {
  return { ...snapshot(source.actors, now), available };
}
// A bounded tail keeps old chats cheap. A partial first/last line is ignored.
function tail(file, size) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(Math.min(size, 2 ** 21));
    const count = fs.readSync(fd, buf, 0, buf.length, size - buf.length);
    const rows = buf.subarray(0, count).toString('utf8').split('\n');
    if (size > buf.length) rows.shift();
    return rows;
  } finally {
    fs.closeSync(fd);
  }
}
class Claude {
  constructor(project, home = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')) {
    this.project = canonical(project);
    this.base = path.join(home, 'projects');
    this.folder = path.join(this.base, project.replace(/[^a-z0-9]/gi, '-'));
    this.files = new Map();
    this.actors = [];
  }
  parse(name, size) {
    const a = actor(),
      seen = new Set();
    for (const line of tail(name, size)) {
      if (!line.includes('"type"')) continue;
      let r;
      try {
        r = JSON.parse(line);
      } catch {
        continue;
      }
      if (
        r.isSidechain ||
        !r.cwd ||
        canonical(r.cwd) !== this.project ||
        typeof r.sessionId !== 'string'
      )
        continue;
      if (!['assistant', 'user', 'system'].includes(r.type)) continue;
      const at = Date.parse(r.timestamp);
      if (!Number.isFinite(at)) continue;
      a.thread = r.sessionId;
      const blocks = Array.isArray(r.message?.content) ? r.message.content : [];
      if (r.type === 'user') {
        const results = blocks.filter((c) => c.type === 'tool_result');
        if (results.length) for (const c of results) apply(a, 'result', at, c.tool_use_id);
        else if (!r.isMeta && !r.isCompactSummary) apply(a, 'start', at);
      } else if (r.type === 'assistant') {
        if (!a.start) apply(a, 'start', at);
        apply(a, 'reply', at);
        for (const c of blocks)
          if (c.type === 'tool_use' && c.id && !seen.has(c.id)) {
            seen.add(c.id);
            apply(a, c.name === 'AskUserQuestion' ? 'ask' : 'tool', at, c.id);
          }
        const reason = r.message?.stop_reason;
        if (r.isApiErrorMessage || ['max_tokens', 'refusal', 'error'].includes(reason))
          apply(a, 'abort', at);
        else if (['end_turn', 'stop_sequence'].includes(reason)) apply(a, 'done', at);
      } else if (r.subtype === 'turn_duration') apply(a, 'done', at);
    }
    return a;
  }
  read(now) {
    try {
      const candidates = fs
        .readdirSync(this.folder, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.jsonl'))
        .map((e) => {
          const name = path.join(this.folder, e.name);
          return { name, stat: fs.statSync(name) };
        })
        .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)
        .slice(0, 12);
      const next = new Map();
      for (const { name, stat } of candidates) {
        const stamp = stat.size + '-' + stat.mtimeMs,
          old = this.files.get(name);
        const a = old?.stamp === stamp ? old.a : this.parse(name, stat.size);
        if (a.start) next.set(name, { a, stamp });
      }
      this.files = next;
      this.actors = [...next.values()].map((f) => f.a);
      return status(this, now);
    } catch (e) {
      this.files.clear();
      this.actors = [];
      return status(this, now, e.code === 'ENOENT' && fs.existsSync(this.base));
    }
  }
  title(id) {
    for (const [name, file] of this.files)
      if (file.a.thread === id) {
        try {
          for (const line of tail(name, fs.statSync(name).size).reverse()) {
            if (!line.includes('custom-title')) continue;
            let r;
            try {
              r = JSON.parse(line);
            } catch {
              continue;
            }
            if (
              r.type === 'custom-title' &&
              r.sessionId === id &&
              typeof r.customTitle === 'string'
            )
              return r.customTitle;
          }
        } catch {}
      }
    return '';
  }
}
class SqlSource {
  constructor(file) {
    this.file = file;
    this.actors = [];
  }
  close() {
    this.db?.close();
    this.db = null;
    this.version = null;
    this.actors = [];
  }
  read(now) {
    try {
      const stat = fs.statSync(this.file);
      if (!this.db || this.ino !== stat.ino) {
        this.close();
        this.ino = stat.ino;
        this.db = new DatabaseSync(this.file, { readOnly: true, allowExtension: false });
        this.db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=50');
      }
      const version = this.db.prepare('PRAGMA data_version').get().data_version;
      if (version !== this.version || now > this.refresh) {
        this.actors = this.load(now);
        this.version = version;
        this.refresh = now + 60000;
      }
      return status(this, now);
    } catch {
      this.close();
      return status(this, now, false);
    }
  }
  title() {
    return '';
  }
}
function group(events) {
  const sessions = new Map();
  for (const e of events.sort((a, b) => a.at - b.at)) {
    if (!sessions.has(e.sid))
      sessions.set(e.sid, Object.assign(actor(!!e.child), { thread: e.sid }));
    apply(sessions.get(e.sid), e.kind, e.at, e.call);
  }
  return [...sessions.values()].filter((a) => a.start);
}
class OpenCode extends SqlSource {
  constructor(
    project,
    file = process.env.ZIFEIYU_OPENCODE_DB ||
      path.join(
        process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'),
        'opencode',
        'opencode.db',
      ),
  ) {
    super(file);
    this.project = project;
  }
  load() {
    const collate = process.platform === 'win32' ? 'COLLATE NOCASE' : '';
    const rows = this.db
      .prepare(
        'SELECT id,parent_id FROM session WHERE time_archived IS NULL AND directory=? ' +
          collate +
          ' ORDER BY time_updated DESC LIMIT 20',
      )
      .all(this.project);
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id),
      marks = ids.map(() => '?').join(',');
    const msgs = this.db
      .prepare(
        "SELECT id,session_id sid,time_created at,time_updated last,json_extract(data,'$.role') role,json_extract(data,'$.finish') finish,json_type(data,'$.error') error,json_extract(data,'$.time.completed') ended FROM message WHERE session_id IN (" +
          marks +
          ') ORDER BY time_created DESC LIMIT 1200',
      )
      .all(...ids);
    const tools = this.db
      .prepare(
        "SELECT id,session_id sid,time_created at,time_updated last,json_extract(data,'$.state.status') status,json_extract(data,'$.tool')='question' ask FROM part WHERE session_id IN (" +
          marks +
          ") AND json_extract(data,'$.type')='tool' ORDER BY time_created DESC LIMIT 2000",
      )
      .all(...ids);
    const events = [];
    for (const m of msgs.reverse()) {
      if (m.role === 'user') events.push({ sid: m.sid, at: m.at, kind: 'start' });
      if (m.role !== 'assistant') continue;
      events.push({ sid: m.sid, at: m.at, kind: 'reply' });
      const failure =
        (m.error && m.error !== 'null') || ['length', 'content-filter', 'error'].includes(m.finish);
      if (failure || m.finish === 'stop')
        events.push({ sid: m.sid, at: m.ended || m.last, kind: failure ? 'abort' : 'done' });
    }
    for (const t of tools) {
      events.push({ sid: t.sid, at: t.at, kind: t.ask ? 'ask' : 'tool', call: t.id });
      if (['completed', 'error'].includes(t.status))
        events.push({ sid: t.sid, at: t.last, kind: 'result', call: t.id });
    }
    const children = new Set(rows.filter((r) => r.parent_id).map((r) => r.id));
    return group(events.map((e) => ({ ...e, child: children.has(e.sid) })));
  }
  title(id) {
    try {
      return (
        this.db
          .prepare(
            'SELECT substr(title,1,120) title FROM session WHERE id=? AND time_archived IS NULL',
          )
          .get(id)?.title || ''
      );
    } catch {
      return '';
    }
  }
}
module.exports = { Claude, OpenCode, SqlSource, group, canonical };
