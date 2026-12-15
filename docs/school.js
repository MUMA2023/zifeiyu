'use strict';
// The water column is in world units. +x to the right, +y downward,
// +z into the sea. State advances independently of the screen refresh rate.
const WIDTH = 1672,
  HEIGHT = 941;
const { sin, cos, sqrt, exp, PI, pow, abs, min, max, floor, hypot, atan2 } = Math;
const tau = 2 * PI,
  bound = (v, a, b) => min(b, max(a, v));
const blend = (a, b, x) => a + (b - a) * x;
let rng = 0xad7529;
function rand() {
  rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
  return rng / 4294967296;
}
function noise() {
  return (rand() + rand() + rand() - 1.5) * 2;
}
const left = 322,
  length = 1028,
  radius = 170,
  bend = PI * radius;
const lap = 2 * (length + bend),
  step = 1 / 120;
let clock = 0;
const ease = (x) => {
  x = bound(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const relax = (a, b, dt, time) => blend(a, b, 1 - exp(-dt / time));
const bell = (x) => exp(-x * x);
function createSchool(id, count, centre, mirror, initial, compact = 1) {
  const amber = typeof agents === 'undefined' ? id === 'hermes' : !!agents[id].warm;
  const [lengthScale, cruise, tailRate, finRate] =
    typeof agents === 'undefined' ? (amber ? [0.77, 1, 1.12, 1] : [1, 1, 1, 1]) : agents[id].swim;
  let distance = initial,
    shoal = [],
    mode = 0,
    since = 0,
    flow = 0.65,
    light = 0,
    crestStart = 0;
  let ripple = null;
  function setMode(next) {
    if (next !== mode) {
      since = 0;
      // The returning branches need time to rejoin before their flanks catch light.
      crestStart = mode === 2 ? 13 : 5.3;
      mode = next;
    }
  }
  function tide(dt) {
    since += dt;
    const target = [
      0.65,
      11.15,
      8.6,
      0.42 + 4.4 * (1 - ease((since - 6) / 8)),
      7.8 * (1 - ease((since - 9) / 6)) + 0.7,
    ][mode];
    const rhythm = amber
      ? 0.81 + 0.11 * sin(0.34 * clock + 0.35) + 0.04 * cos(0.12 * clock)
      : 1 + 0.055 * sin(clock * 0.19);
    flow = relax(flow, target * rhythm * cruise, dt, mode === 3 ? 3.4 : 1.9);
    light = relax(light, mode === 3 ? 1 : 0, dt, mode === 3 ? 5 : 3.3);
    distance += dt * flow;
  }

  // The current doubles back behind the visible school. Turns sweep into
  // deeper water, never reflecting a fish off the side of the viewport.
  function channel(s, lane) {
    s = ((s % lap) + lap) % lap;
    const r = radius + lane;
    if (s < length) return [left + length - s, -lane, -1, 0];
    if (s < length + bend) {
      const a = (s - length) / radius;
      return [left - r * sin(a), radius - r * cos(a), -cos(a), sin(a)];
    }
    if (s < 2 * length + bend) return [left + s - length - bend, radius + r, 1, 0];
    const a = (s - 2 * length - bend) / radius;
    return [left + length + r * sin(a), radius + r * cos(a), cos(a), -sin(a)];
  }
  function guide(b, t) {
    const k = b.offset,
      phase = b.seed,
      pulse = t * 0.18 + k * 0.0031,
      s = b.s;
    const lane = b.lane + 9 * cos(t * 0.105 + phase) + 6 * sin(pulse + phase * 0.67) + b.side;
    const [x, z, dx, dz] = channel(s, lane);
    const y =
      centre +
      compact *
        ((amber
          ? 16 * sin(0.14 * t + 0.012 * k) + 7 * cos(0.16 * t + k * 0.006)
          : 0.052 * (x - 880)) -
          z * 0.088 +
          b.lift +
          7 * cos(0.14 * t + k * 0.008 + 1.4) +
          5 * sin(0.24 * t + phase) +
          11 * sin(t * 0.084 + 0.55) +
          7 * sin(0.073 * t + k * 0.0042 - 1.2) +
          13 * sin(((s - 360) * tau) / lap) * sin(((s - 1110) * tau) / lap));
    return mirror ? { x: WIDTH - x, y, z, dx: -dx, dz } : { x, y, z, dx, dz };
  }

  function spawn() {
    // A loose trailing fringe, a fuller leading edge, distinct depth planes.
    for (let i = 0; i < count; i++) {
      let b, g;
      for (let n = 0; n < 150; n++) {
        let q =
          i < count * 0.08
            ? rand() * 0.32
            : i < count * 0.32
              ? 0.27 + 0.47 * rand()
              : 0.56 + 0.43 * rand() ** 0.81;
        let envelope = sqrt(1 - (q - 0.59) ** 2 * 1.94);
        b = {
          id,
          offset: amber ? 450 + 350 * q * compact : 326 + 565 * q * compact,
          level: noise() * (amber ? 25 : 15) * envelope,
          lane: noise() * 37,
          seed: rand() * tau,
          size: (20.2 + rand() * 12.8) * lengthScale,
          phase: rand() * tau,
          span: 0.93 + rand() * 0.14,
          hz: 0.65 + rand() * 0.36,
          lustre: rand(),
          tone: 0.66 + 0.32 * rand(),
          drift: rand() * tau,
        };
        Object.assign(b, {
          s: distance + b.offset,
          side: 0,
          lift: 1.47 * b.level,
          pace: 0.65,
          climb: 0,
          glint: 0,
          active: 0,
          turnRoll: 0,
          rest: b.level * 1.47,
          breath: b.seed,
          stroke: b.drift,
        });
        g = guide(b, 0);
        if (
          !shoal.some(
            (p) => ((p.x - g.x) / 22) ** 2 + ((p.y - g.y) / 6.4) ** 2 < 1 && abs(g.z - p.z) < 84,
          )
        )
          break;
      }
      const slope = -0.08 + 0.075 * cos(b.seed) + 0.049 * sin(b.offset * 0.013);
      Object.assign(b, {
        x: g.x,
        y: g.y,
        z: g.z,
        vx: g.dx * 0.65,
        vy: slope,
        vz: g.dz * 0.65,
        ux: g.dx,
        uy: slope,
        uz: g.dz,
        ax: 0,
        ay: 0,
        az: 0,
        bank: 0,
        bend: 0,
      });
      shoal.push(b);
    }
    // Assign neighbours once, so fish keep their identities when interrupted.
    const ranks = shoal
      .slice()
      .sort((a, b) => a.offset - 2.5 * a.level - (b.offset - 2.5 * b.level));
    ranks.forEach((b, i) => {
      b.rank = i / (count - 1);
      b.group = b.rank < 0.29 ? -1 : b.rank < 0.67 ? 0 : 1;
      b.delay = 0.14 + 0.87 * (1 - b.rank) + 0.46 * (1 + sin(b.drift));
      b.intent = 0;
      b.sinceIntent = 0;
    });
  }
  spawn();
  // Commands change only the intended velocity. Lane, lift, roll, direction and
  // phase keep their current values, including when a transition is interrupted.
  function navigate(b, dt) {
    if (since > b.delay && b.intent !== mode) {
      b.intent = mode;
      b.sinceIntent = 0;
    }
    b.sinceIntent += dt;
    const k = b.offset,
      p = b.seed,
      c = b.group,
      t = clock;
    const time = b.sinceIntent;
    let pace = flow,
      height = b.level,
      side = 0,
      bias = 0;
    if (b.intent === 0) height = b.rest + 4 * sin(0.17 * t + p);
    if (b.intent === 1) height = b.level * 0.9 + 5 * sin(0.15 * t + 0.009 * k);
    if (b.intent === 2) {
      const arc = 0.18 * t + 2.1 * c;
      height = -c * (66 + 8 * sin(arc)) + 0.78 * b.level + 10 * cos(0.21 * t + 0.005 * k + c * 2.6);
      side = c * 23 + 9 * sin(arc);
      bias = c * 24 + 17 * sin(arc) + 0.13 * ([548, 770, 909][c + 1] - k);
    }
    if (b.intent === 3) {
      height = -48 + b.level * 0.88 + 5 * sin(0.16 * t + p);
      bias = 0.21 * (965 - k);
      side = -9 + 6 * sin(0.09 * t + p);
    }
    if (b.intent === 4) {
      const settle = ease((time - crestStart - 3) / 6);
      height = blend(-32 + 0.83 * b.level, b.rest, settle);
      bias = 0.14 * (900 - k) * (1 - settle);
    }
    // Neighbouring fish roll in succession. Stagger the reflection by depth.
    const wave = since - crestStart - 3.35 * (1 - b.rank) - 0.18 * sin(p) - 0.0012 * b.lane;
    const pulse = mode === 4 ? bell(wave / 0.43) : 0;
    b.glint = relax(b.glint, pulse, dt, 0.105);
    b.turnRoll = relax(b.turnRoll, mode === 4 ? 0.22 * bell((wave + 0.13) / 0.88) : 0, dt, 0.26);
    const off =
      distance + k + bias - b.s + 10 * sin(0.163 * t + p) + 7 * cos(0.108 * t + 0.011 * k);
    const drive = pace + bound(off * 0.185, -6.4, 8.9) + 0.39 * sin(0.42 * t + b.drift);
    b.pace = relax(b.pace, bound(drive, -0.62, 14.1), dt, 1.13 + 0.18 * sin(p));
    b.s += dt * b.pace;
    if (ripple && b.intent === 1) {
      const phase = bound((clock - ripple.start - 0.43 * (1 + sin(b.seed))) / 7, 0, 1);
      height += ripple.sign * 21 * bell((b.rank - ripple.center) / 0.061) * sin(PI * phase) ** 2;
    }
    const riseRate = 7.2 + 0.82 * cos(0.29 * t + p) + 0.62 * sin(0.44 * t + k * 0.018);
    const climb = riseRate * Math.tanh((0.39 * (height - b.lift)) / riseRate);
    b.climb = relax(b.climb, climb, dt, 1.24 + 0.19 * cos(p));
    b.lift += dt * b.climb;
    b.side = relax(b.side, side, dt, 6);
    b.active = relax(b.active, bound((b.pace + 0.65 * abs(b.climb)) / 10, 0, 1), dt, 0.95);
  }
  function advanceSchool(dt) {
    if (ripple && clock - ripple.start > 8) ripple = null;
    tide(dt);
    for (const b of shoal) {
      navigate(b, dt);
      const g = guide(b, clock);
      b.dx = g.dx;
      b.dz = g.dz;
      b.ax = (g.dx * b.pace + 0.62 * (g.x - b.x) - b.vx) * 1.35;
      b.ay = (b.climb + 0.85 * (g.y - b.y) - b.vy) * 1.37;
      b.az = (g.dz * b.pace + 0.6 * (g.z - b.z) - b.vz) * 1.32;
    }
    // Avoid close contact in three dimensions. At larger distances borrow
    // a little of a neighbour's velocity, without synchronising tail beats.
    for (let i = 0; i < shoal.length; i++) {
      let a = shoal[i];
      for (let j = 0; j < i; j++) {
        let b = shoal[j],
          x = a.x - b.x;
        if (abs(x) > 55) continue;
        let y = a.y - b.y,
          z = a.z - b.z,
          dd = x * x + y * y + z * z;
        if (dd > 3025) continue;
        let fore = x * a.ux + y * a.uy + z * a.uz;
        let gap = sqrt(max(0.001, dd - 0.864 * fore * fore));
        let sep = (max(0, 1 - gap / 12) ** 2 * 11) / gap,
          align = (1 - dd / 3025) * 0.074;
        let ax = (x - 0.864 * fore * a.ux) * sep + (b.vx - a.vx) * align;
        let ay = (y - 0.864 * fore * a.uy) * sep + (b.vy - a.vy) * align;
        let az = (z - 0.864 * fore * a.uz) * sep + (b.vz - a.vz) * align;
        a.ax += ax;
        b.ax -= ax;
        a.ay += ay;
        b.ay -= ay;
        a.az += az;
        b.az -= az;
      }
    }
    for (let b of shoal) {
      b.vx += dt * b.ax;
      b.vy += dt * b.ay;
      b.vz += dt * b.az;
      const speed = sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz);
      const scale = min(1, 16.45 / max(0.01, speed));
      b.vx *= scale;
      b.vy *= scale;
      b.vz *= scale;
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      b.z += dt * b.vz;
      const k = 1 - exp(-dt * 1.7),
        cross = b.ux * b.dz - b.uz * b.dx;
      b.bend = blend(b.bend, cross, k);
      b.bank =
        0.092 * sin(clock * 0.48 + b.drift) +
        0.058 * sin(clock * 0.81 + b.seed) +
        b.bend * 0.62 +
        b.turnRoll;
      {
        // Drifting water should not make a hovering fish reverse its heading.
        const pitch = bound(b.vy / (8 + 0.5 * abs(b.pace)), -0.61, 0.61);
        const yaw =
          0.12 * sin(clock * 0.43 + b.seed) + 0.055 * cos(clock * 0.72 + b.drift) + b.turnRoll;
        const norm = 1 / sqrt(1 + pitch * pitch + yaw * yaw);
        b.ux = blend(b.ux, (b.dx - b.dz * yaw) * norm, k);
        b.uy = blend(b.uy, pitch * norm, k);
        b.uz = blend(b.uz, (b.dz + b.dx * yaw) * norm, k);
        const size = sqrt(b.ux * b.ux + b.uy * b.uy + b.uz * b.uz);
        b.ux /= size;
        b.uy /= size;
        b.uz /= size;
      }
      b.phase +=
        dt * tau * b.hz * tailRate * (0.36 + 0.58 * b.active + 0.13 * sin(clock * 0.81 + b.seed));
      // Ventilation continues during a glide. Steering fins work harder
      // when hovering or banking and fold towards the body at speed.
      b.breath +=
        dt * tau * (0.46 + 0.19 * b.hz + 0.25 * b.active + 0.038 * sin(clock * 0.63 + b.seed));
      b.stroke +=
        dt *
        tau *
        finRate *
        (0.33 + 0.28 * b.hz + 0.21 * abs(b.bank) + 0.09 * cos(0.71 * clock + b.drift));
    }
  }
  function toolMotion(n) {
    if (ripple || !n || mode !== 1) return;
    ripple = { start: clock, center: 0.12 + 0.76 * ((n * 0.618034) % 1), sign: n % 2 ? 1 : -1 };
  }
  return {
    id,
    shoal,
    centre,
    advanceSchool,
    setMode,
    toolMotion,
    get light() {
      return light;
    },
    get mode() {
      return mode;
    },
    get flow() {
      return flow;
    },
  };
}
const schools = {};
const roster = typeof sources === 'undefined' ? ['codex', 'hermes'] : sources;
function buildSchool(id, i, count, joining = false) {
  if (joining) {
    const options = [168, 260, 352, 444, 536, 628, 720, 792];
    const gap = (y) => min(...Object.values(schools).map((s) => abs(s.centre - y)));
    const y = options.sort((a, b) => gap(b) - gap(a))[0];
    return createSchool(id, 18, y, i % 2 === 1, -90 - 53 * (i % 4), 0.48);
  }
  if (count <= 2)
    return createSchool(id, i ? 55 : 62, count === 1 ? 465 : i ? 545 : 352, !!i, i ? -324 : -390);
  const compact = max(0.55, 3.1 / count);
  // Irregular spacing lets several groups share a current without the
  // evenly spaced bands of a chart. Two-agent framing stays unchanged.
  const centre =
    count === 7
      ? [230, 310, 367, 468, 513, 612, 686][i]
      : (count > 4 ? 180 : 244) + (i * (count > 4 ? 594 : 438)) / (count - 1);
  const mirror = i % 2 === 1;
  const x = [1040, 570, 905, 464, 1232, 730, 1008][i % 7];
  const middle = agents[id].warm ? 450 + 225 * compact : 326 + 363 * compact;
  return createSchool(
    id,
    max(18, Math.round(117 / count)),
    centre,
    mirror,
    1350 - (mirror ? WIDTH - x : x) - middle,
    compact,
  );
}
for (const [i, id] of roster.entries()) schools[id] = buildSchool(id, i, roster.length);
const shoal = Object.values(schools).flatMap((s) => s.shoal);
