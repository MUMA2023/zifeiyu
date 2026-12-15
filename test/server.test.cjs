'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  net = require('node:net');
const { once } = require('node:events'),
  { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');

async function fixture(t, flags = [], withExport = false) {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'zifeiyu-http-'));
  const hold = net.createServer().listen(0, '127.0.0.1');
  await once(hold, 'listening');
  const port = hold.address().port;
  await new Promise((done) => hold.close(done));
  const now = new Date();
  const dir = path.join(sandbox, 'sessions', ...now.toISOString().slice(0, 10).split('-'));
  fs.mkdirSync(dir, { recursive: true });
  const events = [
    ['session_meta', { id: 'sample', cwd: root }],
    ['event_msg', { type: 'task_started', turn_id: 'unit' }],
    [
      'event_msg',
      {
        type: 'token_count',
        rate_limits: {
          limit_id: 'codex',
          primary: { window_minutes: 10080, used_percent: 32 },
          secondary: null,
          credits: { balance: 'DO_NOT_SEND' },
        },
      },
    ],
    [
      'response_item',
      { type: 'function_call', call_id: 'tool1', name: 'exec', arguments: 'DO_NOT_SEND' },
    ],
    ['response_item', { type: 'function_call_output', call_id: 'tool1', output: 'DO_NOT_SEND' }],
  ];
  const event = (type, payload) =>
    JSON.stringify({ type, payload, timestamp: new Date().toISOString() }) + '\n';
  const file = path.join(dir, 'rollout-example.jsonl');
  fs.writeFileSync(file, events.map((row) => event(...row)).join(''));
  fs.writeFileSync(
    path.join(sandbox, 'session_index.jsonl'),
    JSON.stringify({ id: 'sample', thread_name: 'Example title' }) + '\n',
  );
  const home = path.join(sandbox, 'hermes');
  if (withExport) {
    fs.mkdirSync(home);
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(home, 'state.db'));
    db.exec(`
      CREATE TABLE sessions(id TEXT PRIMARY KEY,hidden INTEGER,archived INTEGER);
      CREATE TABLE session_turn_leases(acquired_at REAL,expires_at REAL);
      CREATE TABLE messages(id INTEGER PRIMARY KEY,session_id TEXT,role TEXT,timestamp REAL,finish_reason TEXT,tool_calls TEXT,active INTEGER,compacted INTEGER);
      INSERT INTO sessions VALUES('sample',0,0);
      INSERT INTO messages VALUES(1,'sample','user',unixepoch(),NULL,NULL,1,0);
    `);
    db.close();
    const file = path.join(home, 'quota.json');
    fs.writeFileSync(
      file,
      JSON.stringify({ at: Date.now(), entries: [{ minutes: 300, remaining: 23 }] }),
    );
    flags = [...flags, '--hermes-quota', file];
  }
  const server = spawn(process.execPath, ['src/server.cjs', '--port', String(port), ...flags], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      CODEX_HOME: sandbox,
      HERMES_HOME: home,
      CLAUDE_CONFIG_DIR: sandbox,
      ZIFEIYU_OPENCODE_DB: path.join(sandbox, 'opencode.db'),
      ZIFEIYU_HOME: sandbox,
    },
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const ended = once(server, 'exit');
      server.kill();
      await ended;
    }
    fs.rmSync(sandbox, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + port;
  await new Promise((ok, bad) => {
    const timer = setTimeout(() => bad(Error('Startup timed out')), 6000);
    server.once('exit', (code) => {
      clearTimeout(timer);
      bad(Error('Server exited ' + code));
    });
    server.stdout.once('data', () => {
      clearTimeout(timer);
      ok();
    });
  });
  return {
    sandbox,
    get: (url, options) => fetch(base + url, { ...options, signal: AbortSignal.timeout(5000) }),
    complete: () =>
      fs.appendFileSync(
        file,
        event('event_msg', { type: 'task_complete', last_agent_message: 'DO_NOT_SEND' }),
      ),
  };
}
const headers = { 'X-Zifeiyu': 'inspect' };
function readFrames(reader) {
  let buffer = '';
  const decoder = new TextDecoder();
  return async function next() {
    while (!buffer.includes('\n\n')) {
      const chunk = await reader.read();
      assert(!chunk.done);
      buffer += decoder.decode(chunk.value, { stream: true });
    }
    const end = buffer.indexOf('\n\n'),
      row = buffer.slice(0, end);
    buffer = buffer.slice(end + 2);
    assert(!/DO_NOT_SEND|Example title|quota|remaining/.test(row));
    return JSON.parse(row.split('data: ')[1]);
  };
}
test('selected integrations reach live inspection and replay without sharing source data', async (t) => {
  const { projectKey, record } = require('../src/hooks.cjs');
  const ids = ['cursor', 'gemini', 'copilot'];
  const { get, sandbox } = await fixture(t, ['--agents', ids.join(',')]);
  assert.match(await (await get('/')).text(), /data-agents="cursor,gemini,copilot"/);
  assert.deepEqual(await (await get('/inspect/codex/live', { headers })).json(), []);
  assert.equal((await get('/inspect/unknown/live', { headers })).status, 404);
  for (const id of ids)
    for (const kind of ['start', 'tool', 'result', 'done']) {
      record(
        { id, key: projectKey(root), sid: 'DO_NOT_SEND', kind },
        path.join(sandbox, 'activity.db'),
      );
    }
  const stream = (await get('/events')).body.getReader();
  try {
    // A server poll can land between hook writes. Wait for one complete snapshot.
    const next = readFrames(stream);
    let states = await next();
    while (!ids.every((id) => states[id].mode === 4)) states = await next();
    for (const id of ids) {
      const rows = await (await get('/inspect/' + id + '/live', { headers })).json();
      assert.equal(rows[0].phase, 'done');
      assert.equal(rows[0].returned, 1);
      assert.equal(rows[0].title, '');
      assert.equal((await (await get('/recent/' + id)).json()).events.length, 1);
    }
  } finally {
    await stream.cancel();
  }
});
test('Hermes export stays separate from Codex usage', async (t) => {
  const { get } = await fixture(t, ['--hide-titles'], true);
  const details = async (id) =>
    (await (await get('/inspect/' + id + '/live', { headers })).json())[0];
  assert.deepEqual((await details('hermes')).quota.entries, [
    { minutes: 300, remaining: 23, reset: null },
  ]);
  assert.deepEqual((await details('codex')).quota.entries, [
    { minutes: 10080, remaining: 68, reset: null },
  ]);
});
test('demo and live use separate inputs and inspection is opt-in', async (t) => {
  const { get, complete } = await fixture(t);
  assert.match(fs.readFileSync(path.join(root, 'docs/index.html'), 'utf8'), /data-source="demo"/);
  assert.match(await (await get('/')).text(), /data-source="live"/);
  assert.match(await (await get('/?lang=zh')).text(), /data-source="live"/);
  assert.match(
    await (await get('/species.html?lang=zh&fish=0120120&view=1')).text(),
    /data-source="live"/,
  );
  assert.match(await (await get('/?lang=en&fish=2222222')).text(), /data-source="live"/);
  assert.match(await (await get('/?lang=zh&fish=ubbbdca')).text(), /data-source="live"/);
  assert.match(await (await get('/species.html?fish=uuuuuuu&view=2')).text(), /data-source="live"/);
  assert.equal((await get('/?fish=vvvvvvv')).status, 404);
  assert.equal((await get('/?fish=9000000')).status, 404);
  assert.equal((await get('/species.html?file=secret')).status, 404);
  assert.equal((await get('/inspect/codex/live')).status, 403);
  assert.equal((await get('/events', { headers: { origin: 'https://example.org' } })).status, 403);
  assert.equal((await get('/src/server.cjs')).status, 404);
  const info = await (await get('/inspect/codex/live', { headers })).json();
  assert.equal(info[0].title, 'Example title');
  assert.equal(info[0].returned, 1);
  assert.deepEqual(info[0].quota.entries, [{ minutes: 10080, remaining: 68, reset: null }]);
  assert(!JSON.stringify(info).includes('DO_NOT_SEND'));
  const stream = await get('/events'),
    reader = stream.body.getReader();
  const next = readFrames(reader);
  try {
    const first = await next();
    assert.equal(first.codex.mode, 1);
    assert.equal(first.hermes.available, false);
    complete();
    assert.equal((await next()).codex.mode, 4);
    const trace = await (await get('/recent/codex')).json();
    const replay = await (await get('/inspect/codex/replay', { headers })).json();
    assert.equal(replay[0].quota, undefined);
    assert.equal(trace.events.length, 1);
    assert(!JSON.stringify(trace).includes('DO_NOT_SEND'));
  } finally {
    await reader.cancel();
  }
});
test('title suppression and disabled sources', async (t) => {
  const { get } = await fixture(t, ['--hide-titles', '--hide-quotas', '--no-hermes']);
  const info = await (await get('/inspect/codex/live', { headers })).json();
  assert.equal(info[0].title, '');
  assert.equal(info[0].quota, undefined);
  assert.deepEqual(await (await get('/inspect/hermes/live', { headers })).json(), []);
  assert.equal(await (await get('/recent/hermes')).json(), null);
});
