'use strict';
// All coordinates here are in the original water column. The camera never
// changes an agent's simulation, including while the clock is paused.
const lens = (() => {
  const mid = { x: WIDTH / 2, y: HEIGHT / 2 };
  const state = { zoom: 1, ...mid, subject: null, moving: false, gesture: false };
  let goal = 1,
    aim = { ...mid },
    tracking = null,
    dx = 0,
    dy = 0,
    dirty = false;
  let lastPoint = null;
  const pointers = new Map();
  function world(p) {
    return { x: state.x + (p.x - mid.x) / state.zoom, y: state.y + (p.y - mid.y) / state.zoom };
  }
  function project(x, y) {
    return { x: mid.x + (x - state.x) * state.zoom, y: mid.y + (y - state.y) * state.zoom };
  }
  function position(e) {
    const r = sea.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * WIDTH) / r.width,
      y: ((e.clientY - r.top) * HEIGHT) / r.height,
    };
  }
  function select(p) {
    const r = sea.getBoundingClientRect();
    let nearest = null,
      distance = Infinity;
    for (const b of shoal) {
      const x = ((b.screenX - p.x) * r.width) / WIDTH,
        y = ((b.screenY - p.y) * r.height) / HEIGHT;
      const d = hypot(x, y * 1.2);
      if (d < distance) {
        distance = d;
        nearest = b;
      }
    }
    return state.zoom <= 1.05 ||
      distance <= max(58, ((nearest?.halfWidth * r.width) / WIDTH) * 1.4 || 0)
      ? nearest
      : null;
  }
  function change() {
    dirty = true;
    sea.dispatchEvent(new Event('lenschange'));
  }
  function zoomAt(p, factor) {
    const moved = lastPoint && hypot(lastPoint.x - p.x, lastPoint.y - p.y) > 42;
    if (
      factor > 1 &&
      (goal === 1 || (!state.subject && !state.gesture) || (moved && !state.gesture))
    ) {
      const found = select(p);
      if (found || state.zoom < 1.05) {
        if (found !== state.subject) tracking = null;
        state.subject = found;
        aim = world(p);
        dx = dy = 0;
      }
      lastPoint = p;
    }
    const ceiling = state.subject ? min(48, (0.83 * WIDTH) / (state.subject.baseLength || 30)) : 48;
    const next = bound(goal * factor, 1, ceiling);
    if (next === goal) return;
    goal = next;
    change();
  }
  function reset() {
    goal = 1;
    change();
  }
  function approach(id) {
    const fish = schools[id].shoal;
    const b = fish.find((f) => f.rank > 0.52 && f.rank < 0.56) || fish[Math.floor(fish.length / 2)];
    state.subject = b;
    aim = { x: b.wx, y: b.wy };
    tracking = null;
    dx = dy = 0;
    lastPoint = null;
    goal = min(42, (0.83 * WIDTH) / (b.baseLength || 30));
    change();
  }
  function move(a, b) {
    const k = max(0.001, state.zoom - 1);
    dx -= (b.x - a.x) / k;
    dy -= (b.y - a.y) / k;
    change();
  }
  function tick(dt) {
    if (!dirty && goal === 1 && state.zoom === 1) return false;
    const old = state.zoom;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rate = reduced || state.gesture ? 1 : 1 - exp(-dt / 0.125);
    state.zoom = exp(blend(Math.log(old), Math.log(goal), rate));
    if (abs(goal - state.zoom) < 0.001 * goal) state.zoom = goal;
    const z = state.zoom,
      f = state.subject;
    const depth = ease((z - 1) / 2.6);
    // Smooth only the subject's swimming motion. Smoothing the optical
    // centre a second time can throw the fish offscreen during a fast pinch.
    if (f) {
      const scale = 1610 / (1610 + f.z);
      const fx = 836 + (f.x - 836) * scale,
        fy = 430 + (f.y - 430) * scale;
      if (!tracking) tracking = { x: fx, y: fy };
      const follow = reduced ? 1 : 1 - exp(-dt / 0.082);
      tracking.x = blend(tracking.x, fx, follow);
      tracking.y = blend(tracking.y, fy, follow);
    }
    const x = f ? blend(aim.x, tracking.x, depth) : aim.x,
      y = f ? blend(aim.y, tracking.y, depth) : aim.y;
    const weight = 1 - 1 / z;
    // Smoothly bring the selected animal to the centre at high magnification.
    const centred = f ? ease((z - 1) / 9) : 0;
    const k = weight + centred / z;
    const tx = bound(mid.x + (x - mid.x) * k + dx * weight, mid.x / z, WIDTH - mid.x / z);
    const ty = bound(mid.y + (y - mid.y) * k + dy * weight, mid.y / z, HEIGHT - mid.y / z);
    state.x = tx;
    state.y = ty;
    state.moving = z !== goal;
    if (z === 1) {
      state.x = mid.x;
      state.y = mid.y;
      dx = dy = 0;
      state.subject = null;
      tracking = null;
      water.style.transform = '';
    } else {
      const mag = 1 + 1.7 * (1 - 1 / z);
      water.style.transform =
        'translate(' +
        (((mid.x - state.x) * 100) / WIDTH) * (mag - 1) +
        '%,' +
        (((mid.y - state.y) * 100) / HEIGHT) * (mag - 1) +
        '%) scale(' +
        mag +
        ')';
    }
    dirty = state.moving;
    return true;
  }
  function bind() {
    sea.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 240 : 1);
        zoomAt(position(e), exp(-bound(delta * (e.ctrlKey ? 0.013 : 0.0036), -1.1, 1.1)));
      },
      { passive: false },
    );
    let start,
      dragged = false,
      blockClick = false,
      pinch = null;
    function pair() {
      const [a, b] = [...pointers.values()];
      if (!b) return { p: a, gap: 0 };
      const r = sea.getBoundingClientRect();
      return {
        p: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        gap: hypot(((b.x - a.x) * r.width) / WIDTH, ((b.y - a.y) * r.height) / HEIGHT),
      };
    }
    sea.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (!pointers.size) {
        start = position(e);
        dragged = blockClick = false;
        pressTimer = setTimeout(() => {
          blockClick = true;
          togglePanel();
        }, 600);
      }
      sea.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, position(e));
      if (pointers.size > 1) {
        clearTimeout(pressTimer);
        state.gesture = dragged = blockClick = true;
        pinch = { ...pair(), dx, dy };
        change();
      }
    });
    sea.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pair(),
        p = position(e);
      pointers.set(e.pointerId, p);
      const current = pair();
      const r = sea.getBoundingClientRect();
      if (
        !dragged &&
        hypot(((p.x - start.x) * r.width) / WIDTH, ((p.y - start.y) * r.height) / HEIGHT) < 5
      )
        return;
      clearTimeout(pressTimer);
      dragged = blockClick = true;
      state.gesture = true;
      if (pointers.size === 2 && prev.gap > 1 && current.gap > 1) {
        zoomAt(prev.p, current.gap / prev.gap);
        if (goal > 1.05) {
          dx = pinch.dx - (current.p.x - pinch.p.x) / max(1, goal - 1);
          dy = pinch.dy - (current.p.y - pinch.p.y) / max(1, goal - 1);
        }
        change();
      }
      if (state.zoom > 1.05 && pointers.size === 1) move(prev.p, current.p);
    });
    function release(e) {
      if (!pointers.delete(e.pointerId)) return;
      clearTimeout(pressTimer);
      if (!pointers.size) state.gesture = false;
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      sea.addEventListener(name, release);
    for (const name of ['click', 'dblclick'])
      sea.addEventListener(
        name,
        (e) => {
          if (blockClick) {
            e.stopImmediatePropagation();
            e.preventDefault();
          }
        },
        true,
      );
    addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target.tagName === 'BUTTON') return;
      if (e.code === 'Escape' || e.code === 'Home') reset();
      if (e.key === '+' || e.key === '=' || e.key === '-') {
        const b = state.subject || shoal[0];
        zoomAt({ x: b.screenX, y: b.screenY }, e.key === '-' ? 1 / 1.55 : 1.55);
      }
    });
    byId('overview').textContent = tr('Wide view', '回到远景');
    byId('overview').onclick = () => {
      reset();
      togglePanel(false);
    };
  }
  return Object.assign(state, { tick, project, bind, reset, approach });
})();
