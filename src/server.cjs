'use strict';
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { Reader, snapshot, replay } = require('./events.cjs');
const { Hermes } = require('./hermes.cjs');
const { inspect, codexTitle } = require('./inspect.cjs');
const { hermesQuota } = require('./quota.cjs');
const agents = require('../docs/agents.js');
const { Claude, OpenCode } = require('./sources.cjs');
const { HookSource } = require('./hooks.cjs');
const { values: opts } = require('node:util').parseArgs({
  options: {
    project: { type: 'string' },
    agents: { type: 'string' },
    port: { type: 'string' },
    'no-hermes': { type: 'boolean' },
    'no-codex': { type: 'boolean' },
    'hide-titles': { type: 'boolean' },
    'hide-quotas': { type: 'boolean' },
    'hermes-quota': { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});
if (opts.help) {
  console.log(
    'node src/server.cjs [--project PATH] [--agents all|' +
      Object.keys(agents).join(',') +
      '] [--port PORT] [--hide-titles] [--hide-quotas] [--hermes-quota PATH] [--no-hermes] [--no-codex]',
  );
  process.exit(0);
}
const ids = Object.keys(agents);
const requested =
  opts.agents === undefined || opts.agents === 'all'
    ? ids
    : [...new Set(opts.agents.split(',').map((s) => s.trim()))];
if (requested.some((id) => !ids.includes(id)))
  throw Error('Unknown agent. Choose from ' + ids.join(', '));
const enabled = requested.filter((id) => !opts['no-' + id]);
if (!enabled.length) throw Error('Select at least one agent');
const hermes = enabled.includes('hermes') ? new Hermes() : null;
const project = fs.realpathSync(opts.project || process.cwd());
if (!fs.statSync(project).isDirectory()) throw Error('Select a project directory');
const web = path.join(__dirname, '..', 'docs');
const folder = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
const reader = enabled.includes('codex') ? new Reader(folder, project) : null;
const adapters = new Map();
for (const id of enabled) {
  if (id === 'codex') continue;
  adapters.set(
    id,
    id === 'hermes'
      ? hermes
      : id === 'claude'
        ? new Claude(project)
        : id === 'opencode'
          ? new OpenCode(project)
          : new HookSource(id, project),
  );
}
const port = Number(opts.port ?? 17865),
  host = '127.0.0.1',
  origin = 'http://' + host + ':' + port;
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error('Choose a port from 1 to 65535');
const pages = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/species.html': ['species.html', 'text/html; charset=utf-8'],
  '/species.js': ['species.js', 'text/javascript; charset=utf-8'],
  '/varieties.js': ['varieties.js', 'text/javascript; charset=utf-8'],
  '/profiles.js': ['profiles.js', 'text/javascript; charset=utf-8'],
  '/player.js': ['player.js', 'text/javascript; charset=utf-8'],
  '/hover.js': ['hover.js', 'text/javascript; charset=utf-8'],
  '/school.js': ['school.js', 'text/javascript; charset=utf-8'],
  '/render.js': ['render.js', 'text/javascript; charset=utf-8'],
  '/lens.js': ['lens.js', 'text/javascript; charset=utf-8'],
  '/macro.js': ['macro.js', 'text/javascript; charset=utf-8'],
  ...Object.fromEntries(
    ['fish', 'silver', 'shoal', 'reed', 'sand', 'silt', 'pool', 'stone'].map((name) => {
      const file = 'assets/' + name + '-atlas.js';
      return ['/' + file, [file, 'text/javascript; charset=utf-8']];
    }),
  ),
  '/demo.js': ['demo.js', 'text/javascript; charset=utf-8'],
  '/agents.js': ['agents.js', 'text/javascript; charset=utf-8'],
  '/assets/open-water.png': ['assets/open-water.png', 'image/png'],
};
const peers = new Set();
let actors = [],
  displayed = enabled,
  data = '',
  lastPing = 0;
const frame = () => 'data: ' + data + '\n\n';
function update() {
  const now = Date.now();
  actors = reader?.scan(now) || [];
  const codex = {
    ...snapshot(actors, now),
    available: !!reader && !reader.error && fs.existsSync(folder),
  };
  const states = {};
  for (const id of enabled) states[id] = id === 'codex' ? codex : adapters.get(id).read(now);
  if (opts.agents === undefined) {
    const matched = enabled.filter((id) => states[id].matched);
    const available = enabled.filter((id) => states[id].available);
    displayed = matched.length ? matched : available.length ? available : enabled.slice(0, 2);
  }
  const fresh = JSON.stringify(states);
  if (fresh !== data || now - lastPing > 4000) {
    lastPing = now;
    data = fresh;
    for (const p of peers) p.write(frame());
  }
}
const server = http.createServer((req, res) => {
  // Only the two display pages accept appearance options. Keep the API routes exact.
  const page = /^(\/|\/species\.html)\?(.+)$/.exec(req.url);
  if (
    page &&
    page[2]
      .split('&')
      .every((part) => /^(?:lang=(?:zh|en)|fish=(?:[012]{7}|[a-u]{7})|view=[012])$/.test(part))
  ) {
    req.url = page[1];
  }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const { origin: from, host: authority, 'sec-fetch-site': site } = req.headers;
  if (
    req.method !== 'GET' ||
    authority !== host + ':' + port ||
    (from && from !== origin) ||
    (site && site !== 'same-origin' && site !== 'none')
  ) {
    res.writeHead(403);
    res.end();
    return;
  }
  const detail = /^\/inspect\/([a-z]+)\/(live|replay)$/.exec(req.url);
  if (detail && ids.includes(detail[1])) {
    if (req.headers['x-zifeiyu'] !== 'inspect' || (site && site !== 'same-origin')) {
      res.writeHead(403);
      res.end();
      return;
    }
    const id = detail[1],
      adapter = adapters.get(id),
      clip = detail[2] === 'replay';
    const rows = inspect(
      id === 'codex' ? actors : adapter?.actors || [],
      clip,
      (thread) =>
        opts['hide-titles']
          ? ''
          : id === 'codex'
            ? codexTitle(folder, thread)
            : adapter?.title(thread),
      adapter?.selected,
      Date.now(),
      opts['hide-quotas']
        ? undefined
        : (a) => (id === 'hermes' ? hermesQuota(opts['hermes-quota']) : a.quota),
    );
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(rows));
    return;
  }
  if (req.url === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive' });
    peers.add(res);
    res.write('retry: 1600\n' + frame());
    res.on('close', () => peers.delete(res));
    return;
  }
  const recent = /^\/recent\/([a-z]+)$/.exec(req.url)?.[1];
  if (ids.includes(recent) || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify(
        req.url === '/health'
          ? { service: 'zifeiyu', version: 1 }
          : recent === 'hermes'
            ? hermes?.clip || null
            : replay(recent === 'codex' ? actors : adapters.get(recent)?.actors || []),
      ),
    );
    return;
  }
  if (!Object.hasOwn(pages, req.url)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const [file, mime] = pages[req.url];
  fs.readFile(path.resolve(web, file), (error, buf) => {
    if (!error && (file === 'index.html' || file === 'species.html'))
      buf = buf
        .toString()
        .replace(
          'data-source="demo"',
          'data-source="live" data-agents="' + displayed.join(',') + '"',
        );
    res.writeHead(error ? 500 : 200, { 'Content-Type': mime });
    res.end(error ? 'Unavailable' : buf);
  });
});
function stop() {
  clearInterval(timer);
  reader?.watcher?.close();
  for (const adapter of adapters.values()) adapter.close?.();
  for (const res of peers) res.end();
  server.close();
}
server.on('error', (err) => {
  console.error(err.code);
  process.exitCode = 1;
  stop();
});
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
reader?.watch();
update();
const timer = setInterval(update, 650);
server.listen(port, host, () => console.log('Zifeiyu  ' + origin + '  ·  Ctrl+C to stop'));
