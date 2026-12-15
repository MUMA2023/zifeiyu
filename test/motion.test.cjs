'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../docs/school.js'), 'utf8');
test('schools react independently without discontinuities', () => {
  const { schools, shoal, tick } = vm.runInThisContext(
    '(function(){' +
      source +
      ';return {schools,shoal,tick(){clock+=step;schools.codex.advanceSchool(step);schools.hermes.advanceSchool(step)}}})()',
  );
  const original = shoal.slice();
  const state = () =>
    shoal.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.phase, b.breath, b.stroke]);
  assert.equal(shoal.length, 117);
  const { codex, hermes } = schools;
  for (const [a, b, seconds] of [
    [1, 0, 8],
    [2, 3, 18],
    [3, 0, 0.5],
    [0, 1, 0.5],
    [4, 1, 7],
    [0, 4, 8],
  ]) {
    const before = state();
    codex.setMode(a);
    hermes.setMode(b);
    assert.deepEqual(state(), before);
    for (let i = 0; i < Math.round(seconds * 120); i++) tick();
    shoal.forEach((fish, i) => {
      assert.equal(fish, original[i]);
      assert(Number.isFinite(fish.x + fish.y + fish.z));
      assert(fish.breath > before[i][7] && fish.stroke > before[i][8]);
      assert(Math.hypot(fish.vx, fish.vy, fish.vz) < 16.451);
    });
    if (a === 1) assert(codex.flow > hermes.flow * 3);
    if (b === 3) assert(hermes.light > 0.9 && codex.light === 0);
    if (a === 4)
      assert(codex.shoal.some((f) => f.glint > 0.5) && hermes.shoal.every((f) => f.glint === 0));
  }
});
