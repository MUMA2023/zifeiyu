'use strict';
const { strict: assert } = require('node:assert');
const { actor, ingest, snapshot, replay, ttl, Reader } = require('../src/events.cjs');
const path = require('node:path'),
  fs = require('node:fs'),
  os = require('node:os');
const one = actor(),
  two = actor(true),
  all = [one, two];
let now = Date.now();
function row(type, extra = {}, kind = 'event_msg') {
  now += 1500;
  return { type: kind, timestamp: new Date(now).toISOString(), payload: { type, ...extra } };
}
function check(mode, count) {
  const s = snapshot(all, now);
  assert.equal(s.mode, mode);
  assert.equal(s.active, count);
}
check(0, 0);
ingest(one, row('task_started', { turn_id: 't' }));
check(1, 1);
ingest(one, row('custom_tool_call', { name: 'exec', input: 'NEVER_FORWARD' }, 'response_item'));
ingest(two, row('task_started'));
check(2, 2);
ingest(one, row('function_call', { name: 'request_user_input', call_id: 'req' }, 'response_item'));
check(3, 2);
ingest(one, row('function_call_output', { call_id: 'req' }, 'response_item'));
check(2, 2);
ingest(two, row('task_complete'));
check(1, 1);
ingest(one, row('task_complete', { turn_id: 'old' }));
check(1, 1);
ingest(one, row('task_complete', { turn_id: 't', last_agent_message: 'NEVER_FORWARD' }));
check(4, 0);
assert(!JSON.stringify([snapshot(all, now), replay(all)]).includes('NEVER_FORWARD'));
assert.deepEqual(
  replay(all).events.map((e) => e[1]),
  [1, 1, 3, 2],
);
now += ttl;
check(0, 0);
ingest(one, row('task_started'));
ingest(one, row('turn_aborted'));
check(0, 0);
ingest(one, row('task_started'));
now += 31 * 60000;
check(0, 0);
console.log('PASS five states, cancellation, stale jobs, replay and privacy');
// Use isolated synthetic data, never write into the user's Codex directory.
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'zifeiyu-test-'));
try {
  now = Date.now();
  const dir = path.join(base, ...new Date(now).toISOString().slice(0, 10).split('-'));
  fs.mkdirSync(dir, { recursive: true });
  const session = (name, cwd, source) => {
    const file = path.join(dir, 'rollout-' + name + '.jsonl');
    fs.writeFileSync(
      file,
      JSON.stringify({ type: 'session_meta', payload: { cwd, source } }) +
        '\n' +
        JSON.stringify(row('task_started')) +
        '\n',
    );
    return file;
  };
  const file = session('main', base, 'vscode');
  session('ignore', path.join(base, 'other'), 'vscode');
  session('review', base, { subagent: { other: 'guardian' } });
  const r = new Reader(base, base),
    sample = () => snapshot(r.scan(now), now);
  assert.equal(sample().active, 1);
  assert.equal(r.skip.size, 2);
  const bytes = Buffer.from(
    JSON.stringify(row('custom_tool_call', { name: 'exec', input: '⚓' }, 'response_item')) + '\n',
  );
  const cut = bytes.indexOf(Buffer.from('⚓')) + 1;
  fs.appendFileSync(file, bytes.subarray(0, cut));
  assert.equal(sample().tools, 0);
  fs.appendFileSync(file, bytes.subarray(cut));
  assert.equal(sample().tools, 1);
  assert.equal(sample().tools, 1);
  fs.appendFileSync(
    file,
    JSON.stringify(row('message', { content: 'x'.repeat(1500000) }, 'response_item')) + '\n',
  );
  fs.appendFileSync(file, JSON.stringify(row('task_complete')) + '\n');
  assert.equal(sample().mode, 4);
  const sub = session('sub', base, { subagent: { thread_spawn: {} } });
  now += 5000;
  assert.equal(sample().active, 1);
  fs.appendFileSync(file, JSON.stringify(row('task_started')) + '\n');
  assert.equal(sample().mode, 2);
  fs.appendFileSync(sub, JSON.stringify(row('task_complete')) + '\n');
  assert.equal(sample().mode, 1);
  console.log(
    'PASS project and guardian filtering, partial UTF-8, large lines, concurrent writes, appends',
  );
} finally {
  if (path.dirname(base) === os.tmpdir() && path.basename(base).startsWith('zifeiyu-test-'))
    fs.rmSync(base, { recursive: true });
}
