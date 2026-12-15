'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { spawnSync } = require('node:child_process');
const { Claude, OpenCode } = require('../src/sources.cjs');
const { hooks, HookSource, config, projectKey } = require('../src/hooks.cjs');
const { inspect } = require('../src/inspect.cjs');
const { replay } = require('../src/events.cjs');
function temp(t) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), 'zifeiyu-adapters-'));
  const handles = [];
  t.after(() => {
    for (const h of handles) h.close();
    fs.rmSync(p, { recursive: true, force: true });
  });
  t.track = (...items) => handles.push(...items);
  return p;
}
const safe = (reader) => JSON.stringify(inspect(reader.actors, false, (id) => reader.title(id)));
test('Claude only observes project events, counts results as part of the same turn and accepts split writes', (t) => {
  const project = temp(t),
    dir = path.join(project, 'projects', project.replace(/[^a-z0-9]/gi, '-'));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'session.jsonl'),
    reader = new Claude(project, project);
  let now = Date.now();
  function event(type, message, other = {}) {
    return (
      JSON.stringify({
        sessionId: 'id',
        type,
        cwd: project,
        timestamp: new Date(++now).toISOString(),
        message,
        ...other,
      }) + '\n'
    );
  }
  fs.writeFileSync(
    file,
    event('custom-title', null, { customTitle: 'A short title' }) +
      event('user', { content: 'PRIVATE' }) +
      event('assistant', {
        content: [{ type: 'tool_use', name: 'AskUserQuestion', id: 'ask', input: 'PRIVATE' }],
        stop_reason: 'tool_use',
      }),
  );
  fs.writeFileSync(
    path.join(dir, 'foreign.jsonl'),
    event('user', { content: 'PRIVATE' }, { cwd: os.tmpdir() }),
  );
  assert.equal(reader.read(now).mode, 3);
  assert.equal(reader.actors.length, 1);
  assert.match(safe(reader), /A short title/);
  fs.appendFileSync(
    file,
    event('user', { content: [{ type: 'tool_result', tool_use_id: 'ask', content: 'PRIVATE' }] }),
  );
  assert.equal(reader.read(now).mode, 1);
  assert.equal(reader.actors[0].returned, 1);
  const done = event('assistant', { stop_reason: 'end_turn', content: 'PRIVATE' });
  fs.appendFileSync(file, done.slice(0, 36));
  assert.equal(reader.read(now).mode, 1);
  fs.appendFileSync(file, done.slice(36));
  assert.equal(reader.read(now).mode, 4);
  assert(!safe(reader).includes('PRIVATE'));
  assert.equal(replay(reader.actors).events.length, 3);
});
test('OpenCode filters folders and archives, tracks concurrent chats and fails closed on a missing database', (t) => {
  const p = temp(t),
    file = path.join(p, 'opencode.db'),
    reader = new OpenCode(p, file);
  assert.equal(reader.read(Date.now()).available, false);
  assert(!fs.existsSync(file));
  const db = new DatabaseSync(file);
  t.track(reader, db);
  const now = Date.now();
  db.exec(
    'CREATE TABLE session(id,parent_id,directory,time_archived,time_updated,title);CREATE TABLE message(id,session_id,time_created,time_updated,data);CREATE TABLE part(id,session_id,time_created,time_updated,data)',
  );
  for (const [id, folder, archive] of [
    ['a', p, null],
    ['b', p, null],
    ['c', p, 1],
    ['d', os.tmpdir(), null],
  ]) {
    db.prepare('INSERT INTO session VALUES(?,NULL,?,?,?,?)').run(
      id,
      folder,
      archive,
      now,
      'Sample ' + id,
    );
    db.prepare('INSERT INTO message VALUES(?,?,?,?,?)').run(
      'u',
      id,
      now - 3000,
      now - 3000,
      JSON.stringify({ role: 'user', body: 'PRIVATE' }),
    );
  }
  assert.equal(reader.read(now).mode, 2);
  assert.equal(reader.actors.length, 2);
  assert.throws(() => reader.db.exec('DELETE FROM message'), /readonly/i);
  db.prepare("INSERT INTO part VALUES('t','a',?,?,?)").run(
    now - 2000,
    now - 1500,
    JSON.stringify({
      type: 'tool',
      tool: 'question',
      state: { status: 'running', input: 'PRIVATE' },
    }),
  );
  assert.equal(reader.read(now).mode, 3);
  db.prepare('UPDATE part SET data=?').run(
    JSON.stringify({ type: 'tool', state: { status: 'completed', output: 'PRIVATE' } }),
  );
  for (const id of ['a', 'b'])
    db.prepare('INSERT INTO message VALUES(?,?,?,?,?)').run(
      'answer',
      id,
      now - 1000,
      now - 1,
      JSON.stringify({ role: 'assistant', finish: 'stop' }),
    );
  assert.equal(reader.read(now).mode, 4);
  assert.equal(reader.actors.find((a) => a.thread === 'a').returned, 1);
  assert(!safe(reader).includes('PRIVATE'));
  assert.match(safe(reader), /Sample/);
});
for (const id of Object.keys(hooks))
  test(id + ' command configuration and isolated lifecycle', (t) => {
    const p = temp(t),
      key = projectKey(p),
      file = path.join(p, 'activity.db');
    const reader = new HookSource(id, p, file);
    t.track(reader);
    const hook = path.resolve(__dirname, '../src/hooks.cjs');
    const configs = config(id, p).hooks;
    function send(kind, sid = 'PRIVATE', override = {}) {
      const event = Object.keys(hooks[id]).find((k) => hooks[id][k] === kind);
      const host =
        id === 'cursor'
          ? { conversation_id: sid, workspace_roots: [p] }
          : id === 'copilot'
            ? { sessionId: sid, cwd: p }
            : { session_id: sid, cwd: p };
      const entry = configs[event][0];
      const command = entry.hooks?.[0]?.command || entry.command || entry.bash;
      assert(command.endsWith([id, event, key].join(' ')));
      const result = spawnSync(
        process.execPath,
        ['--disable-warning=ExperimentalWarning', hook, id, event, key],
        {
          encoding: 'utf8',
          windowsHide: true,
          env: { ...process.env, ZIFEIYU_HOME: p },
          input: JSON.stringify({
            ...host,
            hook_event_name: event,
            prompt: 'PRIVATE',
            tool_input: 'PRIVATE',
            ...override,
          }),
        },
      );
      assert.equal(result.status, 0);
      assert.deepEqual(
        JSON.parse(result.stdout),
        id === 'cursor' && kind === 'start' ? { continue: true } : {},
      );
      return reader.read(Date.now());
    }
    assert.equal(
      send('start', 'other', { cwd: os.tmpdir(), workspace_roots: [os.tmpdir()] }).matched,
      false,
    );
    assert.equal(send('start').mode, 1);
    assert.equal(send('tool').tools, 1);
    send('result');
    assert.equal(reader.actors[0].returned, 1);
    assert.equal(send('start', 'sibling').mode, 2);
    assert.equal(send('abort', 'sibling').mode, 1);
    assert.equal(send('done').mode, 4);
    assert.equal(replay(reader.actors).events.length, 1);
    assert(!fs.readFileSync(file).includes('PRIVATE'));
    assert(!safe(reader).includes('PRIVATE'));
    const other = new HookSource(id, os.tmpdir(), file);
    assert.equal(other.read(Date.now()).matched, false);
    other.close();
  });
