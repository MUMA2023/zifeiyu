'use strict';
const byId = (id) => document.getElementById(id);
const sea = byId('sea'),
  play = byId('play'),
  panel = byId('controls');
const rows = document.querySelector('.rows');
function addRow(id) {
  const name = document.createElement('button'),
    value = document.createElement('output'),
    button = document.createElement('button');
  name.className = 'agent';
  const species = agents[id];
  name.title = species.latin + ' · ' + tr('Follow this school', '拉近看这群鱼');
  name.addEventListener('click', () => {
    togglePanel(false);
    lens.approach(id);
  });
  name.style.color = agents[id].color;
  const icon = document.createElement('canvas'),
    caption = document.createElement('span'),
    common = document.createElement('small');
  icon.className = 'portrait';
  icon.setAttribute('aria-hidden', 'true');
  macro.portrait(icon, id);
  caption.textContent = labels[id];
  common.textContent = tr(species.fish, species.cn);
  caption.append(common);
  name.append(icon, caption);
  value.id = id;
  button.id = id + 'Btn';
  button.disabled = true;
  button.hidden = demo;
  const key = document.createElement('kbd');
  key.textContent = agents[id].key;
  button.append(key, document.createElement('span'));
  button.addEventListener('click', () => toggleHistory(id));
  rows.append(name, value, button);
}
for (const id of sources) addRow(id);
if (!zh) {
  sea.setAttribute(
    'aria-label',
    'Zifeiyu. Scroll or pinch to zoom. Escape for wide view. H for controls. Space to pause. Double-click to enter full screen.',
  );
  panel.setAttribute('aria-label', 'Zifeiyu controls');
  byId('hide').setAttribute('aria-label', 'Hide controls');
}
let online = false,
  feed = null,
  lastData = 0,
  historyRun = null,
  previous = '',
  requestNumber = 0;
function follow(old) {
  for (const id of sources) {
    if (historyRun?.id === id) continue;
    const state = feed?.[id],
      group = schools[id];
    group.setMode(online && state?.available ? state.mode : 0);
    if (online && old?.[id] && state?.tools > old[id].tools) group.toolMotion(state.tools);
  }
}
function syncControls() {
  const h = historyRun;
  const key = [run, online, lastData, h?.id, h?.tools, Math.floor((h?.elapsed || 0) / 1000)].join(
    '/',
  );
  if (previous === key) return;
  previous = key;
  for (const id of sources) {
    const f = feed?.[id],
      playing = h?.id === id;
    const btn = byId(id + 'Btn');
    btn.disabled = !playing && (!online || !f?.replay);
    btn.querySelector('span').textContent = playing
      ? tr('Back to live', '返回实时')
      : tr('Replay', '回看');
    const status = demo
      ? tr('Demo', '演示')
      : playing
        ? tr('Replay ', '回看 ') + Math.floor(h.elapsed / 1000) + 's'
        : !online
          ? tr('Connecting', '连接中')
          : !f?.available
            ? tr('Offline', '未连接')
            : !f.matched
              ? tr('No session', '等待会话')
              : tr('Live', '实时');
    const n = playing ? h.tools : f?.tools;
    byId(id).textContent =
      status +
      (!playing && (!online || !f?.available || !f.matched)
        ? ''
        : ' · ' +
          names[schools[id].mode] +
          (n ? ' · ' + n + tr(n === 1 ? ' call' : ' calls', ' 次调用') : ''));
  }
  document.title =
    'Zifeiyu · ' +
    (demo
      ? tr('Demo', '演示')
      : sources
          .map(
            (id) =>
              labels[id] +
              ' ' +
              (h?.id === id
                ? tr('Replay', '回看')
                : online && feed?.[id]?.available
                  ? names[schools[id].mode]
                  : tr('Offline', '未连接')),
          )
          .join(' / '));
  play.textContent = run ? tr('Pause', '暂停') : tr('Resume', '继续');
  const notice = byId('notice');
  notice.textContent = h
    ? labels[h.id] + tr(' replay · ', ' 回看 · ') + agents[h.id].key + tr(' to return', ' 返回实时')
    : !online
      ? tr('Connecting to local service', '正在连接本机服务')
      : '';
  notice.classList.toggle('show', !!notice.textContent);
}
function connect() {
  const events = new EventSource('/events');
  events.onmessage = (e) => {
    const old = feed;
    feed = JSON.parse(e.data);
    // New sources can send their first signal while the aquarium is open.
    for (const id of catalog)
      if (feed[id]?.matched && !sources.includes(id)) {
        sources.push(id);
        const school = (schools[id] = buildSchool(id, sources.length - 1, sources.length, true));
        shoal.push(...school.shoal);
        ordered.push(...school.shoal);
        addRow(id);
      }
    lastData = Date.now();
    online = true;
    follow(old);
    syncControls();
  };
  function lost() {
    online = false;
    follow();
    syncControls();
  }
  events.onerror = lost;
  setInterval(() => {
    if (online && Date.now() - lastData > 14000) lost();
  }, 4000);
}
function backToLive() {
  historyRun = null;
  follow();
  syncControls();
}
async function toggleHistory(id) {
  const ticket = ++requestNumber;
  if (historyRun?.id === id) {
    backToLive();
    return;
  }
  if (!online || !feed?.[id]?.replay) return;
  try {
    const clip = await (await fetch('/recent/' + id)).json();
    if (!clip || ticket !== requestNumber) return;
    historyRun = { ...clip, id, index: 0, elapsed: 0 };
    follow();
    schools[id].setMode(clip.wait ? 3 : 1);
    syncControls();
  } catch {
    if (ticket === requestNumber) backToLive();
  }
}
function historyStep(dt) {
  const h = historyRun;
  if (!h) return;
  const group = schools[h.id];
  h.elapsed += dt * 1000;
  while (h.index < h.events.length && h.events[h.index][0] <= h.elapsed) {
    const kind = h.events[h.index++][1];
    if (kind === 1) group.toolMotion(++h.tools);
    else group.setMode(kind === 3 ? 3 : 1);
  }
  if (h.elapsed >= h.duration) group.setMode(4);
  if (h.elapsed >= h.duration + 16000) backToLive();
}
function togglePanel(visible = panel.inert) {
  panel.inert = !visible;
  panel.classList.toggle('visible', visible);
  if (!visible) sea.focus();
  cursor();
}
document.getElementById('hide').addEventListener('click', () => togglePanel(false));
let run = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  ready = false,
  last = 0,
  speedFactor = 1,
  remainder = 0,
  mouseTimer = 0;
function resize() {
  const r = sea.getBoundingClientRect();
  const scale = min(2.15, max(1.5, devicePixelRatio), 3072 / max(r.width, r.height));
  surface.width = Math.round(scale * r.width);
  surface.height = Math.round(scale * r.height);
  if (ready) paint();
}
function advance(sec) {
  if (demo) demoStep();
  historyStep(sec);
  remainder += sec;
  while (remainder >= step - 1e-10) {
    clock += step;
    for (const id of sources) schools[id].advanceSchool(step);
    remainder -= step;
  }
}
function update(now) {
  if (!document.hidden) {
    const dt = last ? min((now - last) / 1000, 0.08) : 1 / 60;
    if (run && last) advance(dt * speedFactor);
    const changed = lens.tick(dt);
    if (run || changed) paint();
    if (run) syncControls();
  }
  last = now;
  requestAnimationFrame(update);
}
function pause() {
  run = !run;
  last = 0;
  syncControls();
}
async function fullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (document.documentElement.requestFullscreen)
    await document.documentElement.requestFullscreen();
}
function cursor() {
  sea.classList.remove('still');
  clearTimeout(mouseTimer);
  mouseTimer = setTimeout(() => {
    if (panel.inert) sea.classList.add('still');
  }, 1700);
}
addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
  if (demo && /^[1-5]$/.test(e.key)) selectDemo(Number(e.key) - 1);
  if (demo && e.code === 'KeyA') selectDemo(-1);
  if (e.code === 'KeyL') {
    const url = new URL(location.href);
    url.searchParams.set('lang', zh ? 'en' : 'zh');
    location.href = url.href;
    return;
  }
  const replayId = sources.find((id) => e.code === 'Key' + agents[id].key);
  if (replayId) toggleHistory(replayId);
  if (e.code === 'KeyH') togglePanel();
  if (e.code === 'Escape') togglePanel(false);
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    pause();
  }
  if (e.code === 'KeyF') fullscreen();
  if (e.code === 'ArrowDown') speedFactor = max(0.25, speedFactor - 0.25);
  if (e.code === 'ArrowUp') speedFactor = min(1.5, speedFactor + 0.25);
  if (e.code === 'Digit0') speedFactor = 1;
});
sea.addEventListener('pointermove', cursor);
let pressTimer = 0;
lens.bind();
sea.addEventListener('dblclick', fullscreen);
play.addEventListener('click', pause);
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  last = 0;
});
water.decode().then(() => {
  resize();
  ready = true;
  paint();
  syncControls();
  const guideLink = byId('guideLink');
  guideLink.hidden = false;
  guideLink.textContent = tr('Field guide ↗', '鱼种图鉴 ↗');
  function updateGuideLink() {
    guideLink.href = zifeiyuLink(true, chosenFish, undefined, lens.subject?.id || sources[0]);
  }
  updateGuideLink();
  guideLink.addEventListener('click', updateGuideLink);
  if (demo) setupDemo();
  else connect();
  const closeup = location.hash.slice(1);
  if (sources.includes(closeup)) {
    byId('hint').classList.remove('intro');
    lens.approach(closeup);
  }
  if (!run && !lens.subject) togglePanel(true);
  // A paused deep link may have settled before all texture sheets decoded.
  if (!run)
    macro
      .ready()
      .then(paint)
      .catch(() => {});
  cursor();
  requestAnimationFrame(update);
});
