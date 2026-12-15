'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { codexQuota, hermesQuota, visibleQuota } = require('../src/quota.cjs');
const { actor, ingest } = require('../src/events.cjs');
const at = 1800000000000;
const week = { window_minutes: 10080, used_percent: 20.1, resets_at: at / 1000 + 60000 };
const short = { window_minutes: 300, used_percent: 100, resets_at: at / 1000 + 51 };
test('Codex windows follow duration, expire independently and preserve zero', () => {
  const sample = codexQuota({ primary: week, secondary: short }, at);
  assert.deepEqual(visibleQuota(sample, at).entries, [
    { minutes: 300, remaining: 0, reset: at + 51000 },
    { minutes: 10080, remaining: 79.9, reset: at + 60000000 },
  ]);
  assert.deepEqual(
    visibleQuota(sample, at + 51000).entries.map((w) => w.minutes),
    [10080],
  );
  assert.equal(visibleQuota(sample, at + 1800000), undefined);
  assert.equal(visibleQuota(sample, at - 1), undefined);
});
test('new snapshots replace old ones without mixing agents or limit types', () => {
  const a = actor();
  const send = (time, rate_limits) =>
    ingest(a, {
      type: 'event_msg',
      timestamp: new Date(time).toISOString(),
      payload: { type: 'token_count', rate_limits },
    });
  send(at, { primary: week, secondary: short });
  send(at + 1, { limit_id: 'codex', primary: short });
  send(at, { primary: week });
  send(at + 2, { limit_id: 'unrelated', primary: week });
  assert.deepEqual(
    visibleQuota(a.quota, at + 3).entries.map((w) => w.minutes),
    [300],
  );
  for (const invalid of [
    { used_percent: null },
    { used_percent: -1 },
    { used_percent: 101 },
    { window_minutes: 60 },
    { resets_at: 0 },
  ]) {
    assert.equal(
      visibleQuota(codexQuota({ primary: { ...short, ...invalid } }, at), at),
      undefined,
    );
  }
});
test('Hermes quota requires an explicit, fresh, well-formed local export', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zifeiyu-quota-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'quota.json');
  assert.equal(hermesQuota(), undefined);
  assert.equal(hermesQuota(file), undefined);
  fs.writeFileSync(file, '{');
  assert.equal(hermesQuota(file), undefined);
  fs.writeFileSync(
    file,
    JSON.stringify({
      at,
      entries: [
        { minutes: 300, remaining: 44, secret: 'PRIVATE' },
        { minutes: 10080, remaining: '50' },
      ],
    }),
  );
  assert.deepEqual(visibleQuota(hermesQuota(file), at), {
    at,
    entries: [{ minutes: 300, remaining: 44, reset: null }],
  });
  assert.equal(visibleQuota(hermesQuota(file), at + 1800000), undefined);
});
