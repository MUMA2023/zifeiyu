'use strict';
const { strict: assert } = require('node:assert');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { Hermes } = require('../src/hermes.cjs');
const { inspect, safeTitle } = require('../src/inspect.cjs');
const { actor, ingest } = require('../src/events.cjs');
{
  const a = actor(),
    now = Date.now();
  const event = (type, payload) =>
    ingest(a, { timestamp: new Date(now).toISOString(), type, payload });
  event('event_msg', { type: 'task_started' });
  event('response_item', {
    type: 'function_call',
    call_id: 'test',
    name: 'update_plan',
    arguments: JSON.stringify({
      plan: [{ status: 'completed', step: 'DO_NOT_EXPORT' }, { status: 'in_progress' }],
    }),
  });
  event('response_item', {
    type: 'function_call_output',
    call_id: 'test',
    output: 'DO_NOT_EXPORT',
  });
  const detail = inspect([a], false, () => 'Task name', null, now);
  assert.equal(detail[0].title, 'Task name');
  assert.equal(detail[0].returned, 1);
  assert.deepEqual(detail[0].plan, { done: 1, total: 2 });
  assert(!JSON.stringify(detail).includes('DO_NOT_EXPORT'));
  assert(!safeTitle('token=DO_NOT_EXPORT').includes('DO_NOT_EXPORT'));
  console.log('PASS hover title, redaction, plan progress and tool results');
}
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'zifeiyu-hermes-'));
const db = new DatabaseSync(path.join(home, 'state.db')),
  h = new Hermes(home);
try {
  db.exec(
    "PRAGMA journal_mode=WAL; CREATE TABLE sessions(id TEXT PRIMARY KEY,hidden INTEGER,archived INTEGER); CREATE TABLE session_turn_leases(acquired_at REAL,expires_at REAL); CREATE TABLE messages(id INTEGER PRIMARY KEY,session_id TEXT,role TEXT, timestamp REAL,finish_reason TEXT,tool_calls TEXT,active INTEGER,compacted INTEGER); INSERT INTO sessions VALUES('one',0,0),('two',0,0),('skip',1,0),('old',0,1)",
  );
  let t = Date.now() / 1000;
  const add = db.prepare(
    'INSERT INTO messages(session_id,role,timestamp,finish_reason,tool_calls,active,compacted) VALUES(?,?,?,?,?,1,0)',
  );
  const put = (role, sid = 'one', finish = null, calls = null) =>
    add.run(sid, role, ++t, finish, calls);
  const state = () => h.read(t * 1000);
  const check = (mode) => {
    const s = state();
    assert(s.available);
    assert.equal(s.mode, mode);
  };
  check(0);
  put('user', 'skip');
  put('user', 'old');
  check(0);
  put('user');
  check(1);
  assert.throws(() => h.db.exec('DELETE FROM messages'), /readonly/i);
  put(
    'assistant',
    'one',
    'tool_calls',
    JSON.stringify([
      { function: { name: 'clarify', arguments: 'DO_NOT_EXPORT' } },
      { function: { name: 'search' } },
    ]),
  );
  check(3);
  assert.equal(state().tools, 2);
  put('tool');
  check(1);
  put('user', 'two');
  check(2);
  put('assistant', 'two', 'cancelled');
  check(1);
  put('assistant', 'one', 'stop');
  check(4);
  assert.equal(h.clip.events.length, 4);
  assert(!JSON.stringify([state(), h.clip]).includes('DO_NOT_EXPORT'));
  t += 24;
  check(0);
  db.prepare('INSERT INTO session_turn_leases VALUES(?,?)').run(t - 1, t + 10);
  check(1);
  t += 11;
  check(0);
  fs.writeFileSync(
    path.join(home, 'gateway_state.json'),
    JSON.stringify({
      gateway_state: 'running',
      updated_at: new Date(t * 1000).toISOString(),
      active_agents: 2,
    }),
  );
  check(2);
  t += 95;
  check(0);
  put('user');
  put('assistant', 'one', 'error');
  check(0);
  assert.equal(new Hermes(path.join(home, 'absent')).read().available, false);
  console.log(
    'PASS read-only SQLite, concurrent WAL, isolation, 5 modes, cancellation, leases, heartbeat expiry, replay and privacy',
  );
} finally {
  h.close();
  db.close();
  if (path.dirname(home) === os.tmpdir() && path.basename(home).startsWith('zifeiyu-hermes-'))
    fs.rmSync(home, { recursive: true });
}
