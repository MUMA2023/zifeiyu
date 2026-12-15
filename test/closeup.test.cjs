'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(fish = '0000000') {
  const scripts = ['agents', 'varieties', 'school', 'profiles', 'macro', 'lens'].map((name) =>
    fs.readFileSync(path.join(__dirname, '../docs', name + '.js'), 'utf8'),
  );
  const env = {
    document: {
      documentElement: { dataset: {} },
      head: { append() {} },
      createElement: () => ({}),
      getElementById: () => ({ addEventListener() {} }),
    },
    location: { search: '?fish=' + fish },
    URLSearchParams,
    Image: class {},
    sources: Object.keys(require('../docs/agents.js')),
    water: { style: {} },
    matchMedia: () => ({ matches: false }),
    Event,
    sea: {
      dispatchEvent() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1672, height: 941 }),
    },
  };
  return vm.runInNewContext(scripts.join('\n') + '\n;({fishAnatomy,lens,shoal,agents})', env);
}
const editions = ['0000000', '1111111', '2222222'].map(load);
const allFish = editions.flatMap((e) => Object.values(e.agents));
const allProfiles = editions.flatMap((e) => e.fishAnatomy.profiles);
test('21 species are distinct and a mixed choice only changes the selected agents', () => {
  assert.equal(new Set(allFish.map((a) => a.latin)).size, 21);
  assert.equal(new Set(allFish.map((a) => a.cn)).size, 21);
  const mix = '0210121';
  const { agents, fishAnatomy } = load(mix);
  for (const [i, id] of Object.keys(agents).entries()) {
    const chosen = editions[mix[i]];
    assert.equal(agents[id].latin, chosen.agents[id].latin);
    assert.equal(agents[id].key, editions[0].agents[id].key);
    assert.equal(fishAnatomy.byId[id].sheet, chosen.fishAnatomy.byId[id].sheet);
  }
  assert.equal(load('234').agents.codex.collection, 0);
});
test('every agent can use all 21 fish independently, including seven copies of one fish', () => {
  const defaults = Object.entries(editions[0].agents);
  for (const species of allFish) {
    const { agents, fishAnatomy, shoal } = load(species.code.repeat(7));
    const expected = editions[species.collection].fishAnatomy.byId[species.row];
    for (const [id, base] of defaults) {
      assert.equal(agents[id].name, base.name);
      assert.equal(agents[id].key, base.key);
      for (const field of ['latin', 'color', 'flexible', 'translucent', 'warm'])
        assert.equal(agents[id][field], species[field]);
      assert.deepEqual([...agents[id].swim], [...species.swim]);
      const shape = fishAnatomy.byId[id];
      assert.equal(shape.id, id);
      assert.equal(shape.sheet, expected.sheet);
      assert.deepEqual([...shape.crop], [...expected.crop]);
      assert(shoal.some((b) => b.id === id));
    }
  }
});
test('cross-row swaps preserve the other five assignments', () => {
  const { agents } = load('ubcdefa');
  assert.equal(agents.codex.latin, allFish[20].latin);
  assert.equal(agents.copilot.latin, allFish[0].latin);
  for (const id of ['hermes', 'claude', 'opencode', 'cursor', 'gemini'])
    assert.equal(agents[id].latin, editions[0].agents[id].latin);
  assert.equal(load('abvdefg').agents.codex.code, 'a');
});
test('close-up mesh has finite UVs, two independent pectoral fins and valid triangle indices', () => {
  const { fishAnatomy } = load();
  const registry = require('../docs/agents.js');
  assert.deepEqual(Object.keys(fishAnatomy.byId).sort(), Object.keys(registry).sort());
  assert.equal(new Set(Object.values(registry).map((a) => a.latin)).size, 7);
  const crops = new Set();
  for (const profile of allProfiles) {
    const key = [profile.sheet, ...profile.crop].join('/');
    assert(!crops.has(key));
    crops.add(key);
    assert(profile.fork < profile.rings.at(-1)[0] && profile.fork > profile.nose);
    const { vertices, indices } = fishAnatomy.mesh(profile);
    assert(vertices.every(Number.isFinite));
    assert(indices.length > 0 && indices.length % 3 === 0);
    assert(indices.every((i) => i < vertices.length / 8));
    const sides = new Set();
    for (let i = 0; i < vertices.length; i += 8) {
      assert(vertices[i + 3] >= 0 && vertices[i + 3] <= 1);
      assert(vertices[i + 4] >= 0 && vertices[i + 4] <= 1);
      const row = vertices[i + 4] * profile.height;
      assert(row >= profile.crop[0] - 0.01 && row <= profile.crop[1] + 0.01);
      if (vertices[i + 7] === 3) sides.add(Math.sign(vertices[i + 2]));
    }
    assert.deepEqual(sides, new Set([-1, 1]));
  }
});
test('both field guides list the same species as the interactive schools', () => {
  for (const [file, language] of [
    ['README.md', 'fish'],
    ['README.zh-CN.md', 'cn'],
  ]) {
    const guide = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    for (const species of allFish) {
      const habitat = language === 'cn' ? species.region : species.water;
      assert.ok(habitat);
      const row = `| ${species.name} | ${species[language]} | *${species.latin}* | ${habitat} |`;
      assert(guide.includes(row), file + ' is missing ' + species.latin);
    }
  }
});
test('each school has slim ordered sections inside the matching offline texture', () => {
  const sheets = ['fish', 'silver', 'shoal', 'reed', 'sand', 'silt', 'pool', 'stone'].map(
    (name) => {
      const file = fs.readFileSync(
        path.join(__dirname, '../docs/assets', name + '-atlas.js'),
        'utf8',
      );
      const start = file.indexOf('base64,');
      assert(start >= 0);
      const header = Buffer.from(file.slice(start + 7, start + 47), 'base64');
      assert.equal(header.toString('ascii', 1, 4), 'PNG');
      return [header.readUInt32BE(16), header.readUInt32BE(20)];
    },
  );
  for (const p of allProfiles) {
    assert.deepEqual([p.width, p.height], sheets[p.sheet]);
    assert(p.fins.some((f) => f[2] < 0));
    let last = p.nose - 1;
    for (const [x, hi, lo] of p.rings) {
      assert(x > last && x < p.tail && hi <= lo);
      assert((lo - hi) / (p.tail - p.nose) < 0.17, p.id);
      last = x;
    }
  }
});
test('each vertebra maintains its length through a tail beat and bank', () => {
  const { fishAnatomy } = load();
  for (let phase = 0; phase < 2 * Math.PI; phase += 0.16) {
    const joints = fishAnatomy.articulate({ phase, bend: 0.32 * Math.sin(phase) }, 0.13);
    const n = joints.length / 4 - 1;
    for (let i = 4; i < joints.length; i += 4) {
      assert(
        Math.abs(Math.hypot(joints[i] - joints[i - 4], joints[i + 1] - joints[i - 3]) - 1 / n) <
          1e-6,
      );
      assert(Math.abs(Math.hypot(joints[i + 2], joints[i + 3]) - 1) < 1e-6);
    }
  }
});
test('the lens keeps the selected fish in frame at varied refresh rates and resets exactly', () => {
  const { lens, shoal } = load();
  for (const b of shoal) {
    const d = 1610 / (1610 + b.z);
    b.wx = b.screenX = 836 + (b.x - 836) * d;
    b.wy = b.screenY = 430 + (b.y - 430) * d;
    b.baseLength = b.size * d;
  }
  for (const id of Object.keys(require('../docs/agents.js'))) {
    lens.approach(id);
    const target = lens.subject;
    assert.equal(target.id, id);
    for (let i = 0; i < 90; i++) {
      lens.tick([1 / 24, 1 / 60, 1 / 120][i % 3]);
      const p = lens.project(target.screenX, target.screenY);
      assert(p.x > 0 && p.x < 1672 && p.y > 0 && p.y < 941);
    }
    assert(lens.zoom > 25);
    lens.reset();
    for (let i = 0; i < 120; i++) lens.tick(1 / 60);
    assert.equal(lens.zoom, 1);
    assert.equal(lens.subject, null);
    assert.equal(lens.project(400, 300).x, 400);
  }
});
