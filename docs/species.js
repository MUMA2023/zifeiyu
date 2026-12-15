'use strict';
// Use the aquarium's own articulated models. Only the camera and the arrangement
// are different here. The guide never opens a connection to the local readers.
const guide = document.getElementById('guide'),
  surface = document.getElementById('surface'),
  pen = surface.getContext('2d'),
  lens = { zoom: 30 };
const wide = document.getElementById('wide');
const targetPicker = document.getElementById('targetPicker'),
  choices = document.getElementById('choices'),
  followLink = document.getElementById('follow'),
  statusLine = document.getElementById('status');
let targetId = fishSlots.includes(focusSlot) ? focusSlot : sources[0];
const assignments = [...chosenFish];
const commonName = (fish) => tr(fish.fish, fish.cn);
const targetLabel = tr('Choose an agent', '选择要换鱼的 Agent');
choices.setAttribute('aria-label', targetLabel);
targetPicker.setAttribute('aria-label', targetLabel);
for (const id of fishSlots) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.agent = id;
  button.append(agents[id].name, document.createElement('small'));
  button.addEventListener('click', () => selectAgent(id));
  choices.append(button);
  targetPicker.add(new Option(agents[id].name, id));
}
targetPicker.addEventListener('change', () => selectAgent(targetPicker.value));
function selectAgent(id) {
  targetId = id;
  refreshChoices();
}
const tabs = document.getElementById('collections');
tabs.parentElement.setAttribute('aria-label', tr('Fish collections', '鱼种分组'));
for (const [page, label] of tr(
  ['Silver', 'Shallows', 'Deep pool'],
  ['银光', '浅滩', '深潭'],
).entries()) {
  const link = document.createElement('a');
  link.dataset.page = page;
  link.textContent = label;
  if (page === guidePage) link.setAttribute('aria-current', 'page');
  tabs.append(link);
}
const apply = document.getElementById('apply');
apply.href = zifeiyuLink(false, visibleFish);
apply.textContent = tr('Use this set ↗', '应用整组 ↗');
document.querySelector('h1 small').textContent = tr(
  'Zifeiyu · 21 species',
  'Zifeiyu · 21 种',
);
wide.textContent = tr('All schools ↗', '进入水族箱 ↗');
document.getElementById('title').textContent = tr('Field guide', '鱼种图鉴');
document.title = 'Zifeiyu · ' + document.getElementById('title').textContent;
const specimens = catalog.map((id, i) => {
  const species = agents[id],
    a = document.createElement('button'),
    slot = document.createElement('figure'),
    name = document.createElement('strong'),
    habitat = document.createElement('small'),
    fish = document.createElement('span'),
    latin = document.createElement('i');
  a.type = 'button';
  a.dataset.fish = species.code;
  a.addEventListener('click', () => {
    assignments[fishSlots.indexOf(targetId)] = species.code;
    refreshChoices();
  });
  name.textContent = commonName(species);
  habitat.textContent = tr(species.water, species.region);
  name.append(habitat);
  latin.textContent = species.latin;
  a.append(slot, name, fish, latin);
  guide.append(a);
  return { id, slot, button: a, state: fish, seed: 2.41 * i, active: 0.4, span: 1, bend: 0 };
});
function refreshChoices(save = true) {
  const mix = assignments.join('');
  const target = agents[targetId].name;
  const current = assignments[fishSlots.indexOf(targetId)];
  targetPicker.value = targetId;
  fishSlots.forEach((id, i) => {
    const item = choices.children[i];
    const label = commonName(fishBook[assignments[i]]);
    item.setAttribute('aria-pressed', id === targetId);
    item.querySelector('small').textContent = label;
    item.title = targetPicker.options[i].textContent = agents[id].name + ' · ' + label;
  });
  for (const b of specimens) {
    const species = agents[b.id],
      active = species.code === current;
    b.button.setAttribute('aria-pressed', active);
    b.button.title = tr(
      'Choose ' + commonName(species) + ' for ' + target,
      '为 ' + target + ' 选择' + species.cn,
    );
    b.state.textContent = active ? tr('Selected', '已选') : tr('Choose', '选用');
  }
  statusLine.textContent = tr(
    'Choose any of the 21 fish for ' + target + ' · Currently ' + commonName(fishBook[current]),
    '为 ' + target + ' 选择任意一种鱼 · 当前为' + fishBook[current].cn,
  );
  wide.href = zifeiyuLink(false, mix);
  followLink.href = zifeiyuLink(false, mix, undefined, targetId);
  followLink.hidden = !sources.includes(targetId);
  followLink.textContent = tr('Follow ', '跟随 ') + target + ' ↗';
  for (const link of tabs.children)
    link.href = zifeiyuLink(true, mix, link.dataset.page, targetId);
  if (save) history.replaceState(null, '', '#' + targetId + '-' + mix);
}
refreshChoices(false);
let aspect;
function layout() {
  const r = guide.getBoundingClientRect();
  const scale = min(2, devicePixelRatio || 1, 3000 / max(r.width, r.height));
  surface.width = Math.round(r.width * scale);
  surface.height = Math.round(r.height * scale);
  pen.setTransform(surface.width / WIDTH, 0, 0, surface.height / HEIGHT, 0, 0);
  aspect = (surface.width * HEIGHT) / (surface.height * WIDTH);
  for (const b of specimens) {
    const rect = b.slot.getBoundingClientRect(),
      profile = fishAnatomy.byId[b.id];
    const extent =
      (max(profile.bottom, ...profile.fins.map((f) => f[3])) -
        min(profile.top, ...profile.fins.map((f) => f[3]))) /
      (profile.tail - profile.nose);
    b.length = (min(rect.width * 0.91, (rect.height * 0.79) / extent) * WIDTH) / r.width;
    b.screenX = ((rect.left - r.left + rect.width * 0.5) * WIDTH) / r.width - 0.03 * b.length;
    b.centre = ((rect.top - r.top + rect.height * 0.5) * HEIGHT) / r.height;
  }
  draw();
}
function draw() {
  pen.clearRect(0, 0, WIDTH, HEIGHT);
  macro.begin();
  for (const b of specimens) {
    const t = clock + b.seed,
      swim = agents[b.id].swim;
    b.phase = clock * 4.1 * swim[2] + b.seed;
    b.breath = t * 4.3;
    b.stroke = clock * 3.64 * swim[3] + b.seed;
    b.screenY = b.centre + 0.012 * b.length * aspect * sin(0.78 * t);
    b.uz = 0.16 * sin(0.64 * t) - 0.09;
    b.uy = 0.027 * cos(0.78 * t);
    b.ux = -sqrt(1 - b.uy * b.uy - b.uz * b.uz);
    b.bank = 0.069 * sin(t * 0.91);
    macro.draw(b, b.length, aspect, 0.081 * swim[4], 0.16, 0.99);
  }
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame = 0;
function animate(now) {
  if (!document.hidden && !still.matches && now - lastFrame >= 1000 / 30) {
    clock += min(0.065, (now - lastFrame) / 1000);
    lastFrame = now;
    draw();
  }
  requestAnimationFrame(animate);
}
macro.ready().then(() => {
  layout();
  new ResizeObserver(layout).observe(guide);
  requestAnimationFrame(animate);
});
