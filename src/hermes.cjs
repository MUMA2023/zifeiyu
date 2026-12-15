'use strict';
// Hermes Desktop: use the local database in read-only mode. No message bodies,
// command arguments, project paths, model output or profile credentials leave it.
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { DatabaseSync } = require('node:sqlite');
const { actor, snapshot, replay } = require('./events.cjs');
const locate = () =>
  process.env.HERMES_HOME ||
  (process.platform === 'win32' && process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, 'hermes')
    : path.join(os.homedir(), '.hermes'));
const transcript = String.raw`
 SELECT m.session_id AS sid, m.role, m.timestamp AS ts, m.finish_reason AS finish,
 CASE WHEN m.role='assistant' AND json_valid(m.tool_calls)
      THEN coalesce(json_array_length(m.tool_calls),0) ELSE 0 END AS n,
 CASE WHEN m.role='assistant' AND json_valid(m.tool_calls)
      THEN EXISTS (SELECT 1 FROM json_each(m.tool_calls) j WHERE j.type='object'
      AND coalesce(json_extract(j.value,'$.function.name'),json_extract(j.value,'$.name'))
          IN ('clarify','request_user_input','ask_user','request_approval')) ELSE 0 END AS ask
 FROM messages m JOIN sessions s ON s.id=m.session_id
 WHERE s.hidden=0 AND s.archived=0 AND m.active=1 AND m.compacted=0
 AND m.role IN ('user','assistant','tool')
 ORDER BY m.id DESC LIMIT 3000`;
function parse(rows) {
  const states = new Map();
  let last = null,
    withTools = null;
  for (const r of rows) {
    const t = Math.round(Number(r.ts) * 1000);
    if (!Number.isFinite(t)) continue;
    let a = states.get(r.sid);
    if (r.role === 'user') {
      a = actor();
      a.thread = r.sid;
      a.returned = 0;
      a.activity = 'start';
      a.activityAt = t;
      a.active = true;
      a.last = a.start = t;
      states.set(r.sid, a);
      continue;
    }
    if (!a?.active) continue;
    a.last = t;
    if (a.pending.size) {
      a.pending.clear();
      a.trace.push([t, 2]);
    }
    if (r.role === 'tool') {
      a.returned = Math.min(a.tools, a.returned + 1);
      a.activity = 'result';
      a.activityAt = t;
      continue;
    }
    if (r.n > 0 || r.finish === 'tool_calls') {
      const n = Math.max(1, r.n);
      a.activity = 'tool';
      a.activityAt = t;
      a.tools += n;
      for (let i = 0; i < n; i++) a.trace.push([t, 1]);
      if (r.ask) {
        a.trace.push([t, 3]);
        a.pending.add('input');
      }
    } else if (['stop', 'end_turn', 'completed'].includes(r.finish)) {
      a.active = false;
      a.end = t;
      a.replay = { start: a.start, end: t, trace: a.trace };
      if (!last || last.end < t) last = a;
      if (a.tools && (!withTools || withTools.end < t)) withTools = a;
    } else if (
      [
        'error',
        'length',
        'cancelled',
        'canceled',
        'aborted',
        'interrupted',
        'failed',
        'content_filter',
      ].includes(r.finish)
    ) {
      a.active = false;
    }
  }
  // Prefer the most recent working turn for playback. Live status always uses the latest turn.
  const selection = withTools || last;
  return {
    actors: [...states.values()],
    clip: replay([selection].filter(Boolean)),
    selected: selection,
  };
}
class Hermes {
  constructor(home = locate()) {
    this.home = home;
    this.file = path.join(home, 'state.db');
    this.actors = [];
    this.clip = null;
  }
  close() {
    this.db?.close();
    this.db = null;
    this.version = null;
  }
  title(id) {
    if (!this.db || !id) return '';
    try {
      return (
        this.db
          .prepare(
            'SELECT substr(title,1,120) AS title FROM sessions WHERE id=? AND hidden=0 AND archived=0',
          )
          .get(id)?.title || ''
      );
    } catch {
      return '';
    }
  }
  read(now = Date.now()) {
    try {
      const stat = fs.statSync(this.file);
      if (!this.db || this.inode !== stat.ino) {
        this.close();
        this.inode = stat.ino;
        this.db = new DatabaseSync(this.file, { readOnly: true, allowExtension: false });
        this.db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=60; PRAGMA trusted_schema=OFF');
        this.data = this.db.prepare('PRAGMA data_version');
        this.rows = this.db.prepare(transcript);
        this.leases = this.db.prepare(
          'SELECT COUNT(*) AS n FROM session_turn_leases WHERE expires_at>? AND acquired_at<=?',
        );
      }
      const v = this.data.get().data_version;
      if (this.version !== v) {
        const rows = this.rows
          .all()
          .reverse()
          .sort((a, b) => a.ts - b.ts);
        const next = parse(rows);
        this.actors = next.actors;
        this.clip = next.clip;
        this.selected = next.selected;
        this.version = v;
      }
      const state = snapshot(this.actors, now);
      let ongoing = this.leases.get(now / 1000, now / 1000).n;
      // The gateway can report a task before the first message has been committed.
      try {
        const g = JSON.parse(fs.readFileSync(path.join(this.home, 'gateway_state.json'), 'utf8'));
        const age = now - Date.parse(g.updated_at);
        if (
          g.gateway_state === 'running' &&
          age >= -5000 &&
          age < 90000 &&
          Number.isSafeInteger(g.active_agents)
        )
          ongoing = Math.max(ongoing, g.active_agents);
      } catch {}
      if (ongoing > state.active) {
        state.active = ongoing;
        if (state.mode !== 3) state.mode = ongoing > 1 ? 2 : 1;
      }
      this.error = null;
      return { ...state, matched: true, available: true, replay: !!this.clip };
    } catch (e) {
      this.error = e.code || 'ERROR';
      this.close();
      return { ...snapshot([], now), available: false };
    }
  }
}
module.exports = { Hermes, parse };
