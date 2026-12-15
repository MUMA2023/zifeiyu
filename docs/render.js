'use strict';
// Sections along the spine have different heights and
// widths. A travelling wave runs from behind the skull to the caudal fin.
const surface = document.getElementById('surface'),
  water = document.getElementById('water');
const pen = surface.getContext('2d', { alpha: true });
// Project the same anatomical landmarks used by the close-up mesh down
// to a 13-joint silhouette. Do this once, outside the animation loop.
const bones = Array.from({ length: 13 }, () => ({ x: 0, y: 0, h: 0 }));
const silhouettes = Object.fromEntries(
  fishAnatomy.profiles.map((p) => {
    const L = p.tail - p.nose,
      start = p.rings[0][0],
      end = p.rings.at(-1)[0];
    const body = bones.map((_, j) => {
      const x = blend(start, end, j / 12);
      let i = 1;
      while (i < p.rings.length - 1 && p.rings[i][0] < x) i++;
      const [xa, ha, la] = p.rings[i - 1],
        [xb, hb, lb] = p.rings[i];
      return max(0.004, blend(la - ha, lb - hb, (x - xa) / (xb - xa)) / (2 * L));
    });
    const dorsal = p.fins.find((f) => f[2] < 0);
    const at = (x) => bound(Math.round((12 * (x - start)) / (end - start)), 0, 12);
    return [
      p.id,
      {
        body,
        root: (end - start) / L,
        half: max(...body),
        tail: ((p.bottom - p.top) * 0.43) / L,
        eye: at(p.eye[0]),
        radius: p.eye[2] / L,
        dorsal: [at(dorsal[0]), at(dorsal[1]), (dorsal[3] - p.axis) / L],
      },
    ];
  }),
);
const drifting = Array.from({ length: 112 }, () => ({
  x: rand() * WIDTH,
  y: rand() * HEIGHT,
  r: 0.27 + rand() ** 3 * 1.1,
  v: 0.3 + rand() * 0.72,
  ph: rand() * tau,
}));
function haze(x, y, w, h, opacity, colour) {
  pen.save();
  pen.translate(x, y);
  pen.scale(w, h);
  pen.globalAlpha = opacity;
  const g = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(50,128,173,0)');
  pen.fillStyle = g;
  pen.fillRect(-1, -1, 2, 2);
  pen.restore();
}
function current() {
  // Surface light changes by a few percent, even in the wide view.
  const t = clock;
  haze(451 + 143 * sin(0.066 * t), -166, 710, 561, 0.032 + 0.016 * cos(t * 0.18), '#aad5e8');
  haze(1173 - 64 * sin(0.043 * t), 98, 518, 590, 0.018 + 0.015 * sin(t * 0.12), '#033259');
  for (const group of Object.values(schools)) {
    const { light, shoal, centre } = group;
    if (light <= 0.001) continue;
    // A very broad patch of surface light, anchored above the gathering fish.
    let cx = 0;
    for (const b of shoal) cx += 836 + ((b.x - 836) * 1610) / (1610 + b.z);
    cx /= shoal.length;
    pen.save();
    const at = lens.project(cx, centre - 66);
    pen.translate(at.x, at.y);
    pen.transform(1, 0, 0.24, 1, 0, 0);
    haze(0, -272, 335, 585, 0.115 * light, '#88cde1');
    haze(-42, -256, 116, 565, 0.046 * light, '#9bd3e4');
    haze(47, -236, 54, 535, 0.022 * light, '#b5ddea');
    pen.restore();
  }
  const close = ease((lens.zoom - 2) / 21);
  pen.fillStyle = '#bfdef2';
  for (let a of drifting) {
    let x = (a.x + WIDTH + 1.5 * t * a.v + 9 * sin(t * 0.19 + a.ph)) % WIDTH;
    let y = (a.y + HEIGHT + 0.62 * t * a.v + 4 * cos(t * 0.23 + a.ph)) % HEIGHT;
    // Particles at different depths drift past a tracking lens. They remain
    // faint even when a nearby speck falls out of focus.
    if (close > 0) {
      const shift = close * (0.3 + a.v * a.v * 1.22);
      x = (x + WIDTH + (WIDTH / 2 - lens.x) * shift) % WIDTH;
      y = (y + HEIGHT + (HEIGHT / 2 - lens.y) * shift) % HEIGHT;
    }
    pen.globalAlpha =
      (0.019 + 0.046 * a.v) *
      (0.68 + 0.32 * cos(t * 0.33 + a.ph)) *
      min(1, y / 72, (HEIGHT - y) / 140);
    pen.beginPath();
    pen.arc(x, y, a.r * (1 + close * (0.64 + a.v)), 0, tau);
    pen.fill();
  }
  pen.globalAlpha = 1;
}
function section(top, bottom, shade, start = 0, end = 12) {
  pen.beginPath();
  for (let j = start; j <= end; j++) {
    let p = bones[j];
    pen.lineTo(p.x, p.y + top * p.h);
  }
  for (let j = end; j >= start; j--) {
    let p = bones[j];
    pen.lineTo(p.x, p.y + bottom * p.h);
  }
  pen.closePath();
  pen.fillStyle = shade;
  pen.fill();
}
function fish(b) {
  const light = schools[b.id].light,
    shape = silhouettes[b.id],
    tint = agents[b.id].color,
    warm = (agents[b.id].tone ?? Number(!!agents[b.id].warm)) > 0.5;
  let depth = 1610 / (1610 + b.z),
    x = 836 + (b.x - 836) * depth,
    y = 430 + (b.y - 430) * depth;
  let len = b.size * depth,
    forward = b.ux,
    dive = b.uz,
    lateral = abs(forward);
  // Looking down a turning fish's spine still shows its thickness.
  const visible = sqrt(0.012 + 0.988 * forward * forward);
  // Preserve natural proportions when the water column fills a portrait screen.
  const aspect = (surface.width * HEIGHT) / (surface.height * WIDTH);
  len *= min(1.48, 1 / sqrt(aspect));
  b.wx = x;
  b.wy = y;
  b.baseLength = len;
  const projected = lens.project(x, y);
  x = b.screenX = projected.x;
  y = b.screenY = projected.y;
  len *= lens.zoom;
  b.halfWidth = 0.5 * len * visible;
  b.halfHeight = lens.zoom > 1 ? (shape.half + 0.015) * len * aspect : 0;
  if (
    x < -0.72 * len ||
    x > WIDTH + 0.72 * len ||
    y < -0.65 * len * aspect ||
    y > HEIGHT + 0.65 * len * aspect
  )
    return;
  const turn = forward < 0 ? -1 : 1;
  const pitching = bound(b.uy, -0.54, 0.54);
  const roll = b.bank,
    t = clock,
    effort = 0.5 + 0.5 * cos(t * 0.92 + b.drift);
  const push = 0.25 + 0.75 * effort * effort,
    offset = (0.108 * push * (0.54 + 0.46 * b.active) + 0.019) * agents[b.id].swim[4];
  let atten = bound(1 - (b.z + 62) / 1240, 0.57, 1),
    glow = min(1, b.tone * atten * 1.11);
  const inc =
    sin(b.drift + 0.34 * t + 0.002 * b.offset) +
    0.42 * sin(0.83 * t + b.seed) +
    1.9 * roll -
    1.3 * dive;
  const shine = max(
    exp(-inc * inc * 123) * (0.45 + 0.55 * b.lustre),
    b.glint * (0.68 + 0.32 * b.lustre),
    light * 0.48 * bell((sin(0.45 * t + b.seed) + 0.1) / 0.16),
  );
  const orient = abs(forward) * 0.76 + 0.24;
  const detail = macro.amount;
  if (detail > 0) {
    macro.draw(b, len, aspect, offset, shine, glow);
    if (detail >= 1) return;
    glow *= 1 - detail;
  }
  const bodyLength = shape.root;
  for (let i = 0; i <= 12; i++) {
    let u = i / 12,
      spine = bones[i],
      beat = sin(b.phase - u * 4.45);
    let kick = offset * u * u * u * beat + 0.6 * b.bend * u * u;
    spine.x = (0.425 - bodyLength * u) * visible + kick * dive * turn;
    spine.y =
      (0.425 - bodyLength * u) * pitching * 0.77 +
      kick * (roll + 0.117) +
      0.015 * u -
      0.024 * sin(u * PI);
    spine.h = shape.body[i] * b.span * (1 + 0.046 * cos(t * 0.64 + b.seed));
  }
  pen.save();
  pen.translate(x, y);
  pen.scale(turn * len, len * aspect);
  const root = bones[12],
    swing = sin(b.phase - 5.34) * offset * 1.48 + 0.76 * b.bend;
  const fx = -0.56 * visible + swing * dive * turn,
    fy = 0.012 - 0.46 * pitching + swing * (roll + 0.125);
  const tailHeight = shape.tail * b.span * (0.8 + 0.2 * abs(cos(b.phase)));
  // Translucent forked tail and two soft-edged stabilising fins.
  pen.globalAlpha = glow * ((warm ? 0.54 : 0.42) + 0.1 * shine);
  pen.fillStyle = tint;
  pen.beginPath();
  pen.moveTo(root.x + 0.021, root.y - 0.014);
  pen.quadraticCurveTo((fx + root.x) / 2, fy - 0.011, fx, fy - tailHeight);
  pen.lineTo(fx + 0.54 * (1 - shape.root) * visible, fy);
  pen.lineTo(fx - 0.006, fy + tailHeight * 0.86);
  pen.quadraticCurveTo((fx + root.x) / 2, fy + 0.012, root.x + 0.02, root.y + 0.014);
  pen.closePath();
  pen.fill();
  pen.globalAlpha = glow * 0.46;
  pen.fillStyle = tint;
  const [i, j, tip] = shape.dorsal;
  pen.beginPath();
  pen.moveTo(bones[i].x, bones[i].y);
  pen.lineTo(bones[j].x, bones[j].y + tip);
  pen.lineTo(bones[min(12, j + 1)].x, bones[min(12, j + 1)].y);
  pen.fill();
  // A narrow dorsal reflection keeps distant fish in the water's palette.
  const col = pen.createLinearGradient(0, -shape.half, 0, shape.half);
  col.addColorStop(0, tint);
  col.addColorStop(0.27, warm ? '#928562' : '#367e9a');
  col.addColorStop(0.67, '#103b57');
  col.addColorStop(1, '#0b3048');
  pen.globalAlpha = glow * (0.87 - 0.12 * shine);
  section(-1, 1, col);
  pen.globalAlpha = glow * (0.53 + 0.36 * shine) * orient;
  section(-0.96, -0.14, tint, 1, 11);
  pen.globalAlpha = glow * (0.38 + 0.44 * shine) * orient;
  section(-0.69, -0.3, warm ? '#ffedbf' : '#c6ecf4', 2, 9);
  pen.globalAlpha = glow * (0.24 + 0.21 * shine);
  section(0.48, 0.92, tint, 1, 9);
  pen.globalAlpha = glow * (0.15 + 0.56 * shine) * orient;
  section(-0.79, -0.22, warm ? '#dce7da' : '#c2e7f3', 2, 5);
  if (b.glint > 0.005) {
    pen.globalAlpha = 0.38 * b.glint * (0.6 + 0.4 * b.lustre) * orient;
    section(-0.82, 0.04, '#c5e7ef', 1, 10);
  }
  pen.globalAlpha = glow * 0.56 * orient;
  pen.beginPath();
  pen.arc(bones[shape.eye].x, bones[shape.eye].y - 0.005, shape.radius * 0.72, 0, tau);
  pen.fillStyle = '#00182f';
  pen.fill();
  if (lateral < 0.25) {
    pen.globalAlpha = glow * (1 - lateral * 4) * 0.94;
    pen.beginPath();
    pen.ellipse(0, 0, shape.half * 0.62, shape.half, 0, 0, tau);
    pen.fillStyle = col;
    pen.fill();
  }
  pen.restore();
}
const ordered = shoal.slice();
function paint() {
  pen.setTransform(surface.width / WIDTH, 0, 0, surface.height / HEIGHT, 0, 0);
  pen.clearRect(0, 0, WIDTH, HEIGHT);
  current();
  macro.begin();
  ordered.sort((a, b) => b.z - a.z);
  for (let b of ordered) if (b !== lens.subject || lens.zoom < 3) fish(b);
  if (lens.subject && lens.zoom >= 3) fish(lens.subject);
}
