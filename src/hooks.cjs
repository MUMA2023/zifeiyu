'use strict';
// One-shot local observer. Only a short allowlist of event kinds and digests
// can cross the boundary from a host's stdin to the local activity store.
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { createHash } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { SqlSource, canonical, group } = require('./sources.cjs');
const hooks = {
  cursor: {
    beforeSubmitPrompt: 'start',
    preToolUse: 'tool',
    postToolUse: 'result',
    postToolUseFailure: 'result',
    stop: 'done',
    sessionEnd: 'abort',
  },
  gemini: {
    BeforeAgent: 'start',
    BeforeTool: 'tool',
    AfterTool: 'result',
    AfterAgent: 'done',
    SessionEnd: 'abort',
  },
  copilot: {
    userPromptSubmitted: 'start',
    preToolUse: 'tool',
    postToolUse: 'result',
    postToolUseFailure: 'result',
    agentStop: 'done',
    sessionEnd: 'abort',
  },
};
const hash = (v) => createHash('sha256').update(v).digest('hex');
const location = () =>
  path.join(process.env.ZIFEIYU_HOME || path.join(os.homedir(), '.zifeiyu'), 'activity.db');
function projectKey(project) {
  return hash(canonical(fs.realpathSync(project)));
}
function normalize(id, event, data, key) {
  if (!Object.hasOwn(hooks, id) || !Object.hasOwn(hooks[id], event)) return;
  const sid = data.conversation_id || data.session_id || data.sessionId;
  if (typeof sid !== 'string' || !sid) return;
  const cwd = id === 'cursor' ? data.workspace_roots?.[0] || data.cwd : data.cwd;
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd) || projectKey(cwd) !== key) return;
  let kind = hooks[id][event];
  if (kind === 'done' && (['aborted', 'error', 'cancelled'].includes(data.status) || data.error))
    kind = 'abort';
  if (
    kind === 'tool' &&
    [
      'AskQuestion',
      'ask_question',
      'ask_user',
      'ask_user_question',
      'AskUserQuestion',
      'askQuestions',
    ].includes(data.tool_name || data.toolName)
  )
    kind = 'ask';
  return { id, key, sid: hash(sid), kind };
}
function record(row, file = location()) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file, { allowExtension: false });
  try {
    db.exec(
      'PRAGMA busy_timeout=300; PRAGMA trusted_schema=OFF; CREATE TABLE IF NOT EXISTS events(project TEXT,source TEXT,sid TEXT,kind TEXT,at INTEGER); CREATE INDEX IF NOT EXISTS by_time ON events(at); CREATE INDEX IF NOT EXISTS by_project ON events(project,source,at)',
    );
    const at = Date.now();
    db.prepare('DELETE FROM events WHERE at<?').run(at - 86400000);
    db.prepare('INSERT INTO events VALUES(?,?,?,?,?)').run(row.key, row.id, row.sid, row.kind, at);
  } finally {
    db.close();
  }
}
class HookSource extends SqlSource {
  constructor(id, project, file = location()) {
    super(file);
    this.id = id;
    this.key = projectKey(project);
  }
  load(now) {
    const rows = this.db
      .prepare(
        'SELECT sid,kind,at FROM events WHERE project=? AND source=? AND at>=? ORDER BY at DESC,rowid DESC LIMIT 4096',
      )
      .all(this.key, this.id, now - 86400000);
    return group(rows.reverse());
  }
}
function config(id, project = process.cwd()) {
  if (!Object.hasOwn(hooks, id)) throw Error('Choose cursor, gemini or copilot');
  const key = projectKey(project);
  const list = {};
  for (const event of Object.keys(hooks[id])) {
    // Only fixed install paths and a project digest appear in host commands.
    const quote = (v) =>
      '"' +
      v.replaceAll('\\', '/').replace(/["$'\x60!%&|<>\r\n]/g, () => {
        throw Error('Choose an installation path without shell metacharacters');
      }) +
      '"';
    const command = [quote(process.execPath), quote(__filename), id, event, key].join(' ');
    if (id === 'gemini')
      list[event] = [{ hooks: [{ name: 'zifeiyu', type: 'command', command, timeout: 3000 }] }];
    if (id === 'cursor') list[event] = [{ command }];
    if (id === 'copilot')
      list[event] = [{ type: 'command', bash: command, powershell: '& ' + command, timeoutSec: 3 }];
  }
  return id === 'gemini' ? { hooks: list } : { version: 1, hooks: list };
}
async function main() {
  const [id, event, key] = process.argv.slice(2);
  if (id === '--config') {
    console.log(JSON.stringify(config(event, key), null, 2));
    return;
  }
  try {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of process.stdin) {
      bytes += chunk.length;
      if (bytes <= 2097152) chunks.push(chunk);
    }
    if (bytes <= 2097152) {
      const row = normalize(id, event, JSON.parse(Buffer.concat(chunks).toString('utf8')), key);
      if (row) record(row);
    }
  } catch {} // Host tasks must keep running when the observer is unavailable.
  process.stdout.write(
    id === 'cursor' && event === 'beforeSubmitPrompt' ? '{"continue":true}\n' : '{}\n',
  );
}
if (require.main === module)
  main().catch(() => {
    console.error('Use --config cursor|gemini|copilot [project-directory]');
    process.exitCode = 1;
  });
module.exports = { hooks, HookSource, normalize, record, config, projectKey };
