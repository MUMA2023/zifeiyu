'use strict';
// The public page contains synthetic data only. The local server explicitly
// opts into the event stream when it serves its own copy of index.html.
const demo = document.documentElement.dataset.source !== 'live';
const catalog = Object.keys(agents);
const selected = demo
  ? new URLSearchParams(location.search).get('agents')
  : document.documentElement.dataset.agents;
const selection = [...new Set((selected || '').split(',').filter((id) => catalog.includes(id)))];
const sources = selection.length ? selection : catalog;
const labels = Object.fromEntries(catalog.map((id) => [id, agents[id].name]));
const language = new URLSearchParams(location.search).get('lang') || navigator.language;
const zh = language.toLowerCase().startsWith('zh');
const tr = (en, cn) => (zh ? cn : en);
document.documentElement.lang = tr('en', 'zh-CN');
const names = zh
  ? ['空闲', '工作', '并行任务', '等待确认', '任务完成']
  : ['Idle', 'Working', 'Parallel', 'Waiting', 'Complete'];
function sampleQuota(short, weekly, hours, days) {
  const at = Date.now();
  return {
    at,
    entries: [
      { minutes: 300, remaining: short, reset: at + hours * 3600000 },
      { minutes: 10080, remaining: weekly, reset: at + days * 86400000 },
    ],
  };
}
const example = {
  codex: {
    title: tr('Add keyboard controls', '添加键盘控制'),
    offset: 0,
    quota: sampleQuota(74, 51, 2.5, 4),
  },
  hermes: {
    title: tr('Review release notes', '审阅发布说明'),
    offset: 41,
    quota: sampleQuota(38, 82, 1.25, 6),
  },
  claude: { title: tr('Review the API changes', '审查接口变更'), offset: 22 },
  opencode: { title: tr('Fix a failing unit test', '修复单元测试'), offset: 62 },
  cursor: { title: tr('Refine the mobile layout', '调整手机端布局'), offset: 9 },
  gemini: { title: tr('Summarize a design doc', '整理设计文档'), offset: 75 },
  copilot: { title: tr('Add a regression test', '补充回归测试'), offset: 87 },
};
const demoCycle = 94;
let manual = -1;
function demoData(id) {
  const item = example[id],
    t = (clock + item.offset) % demoCycle;
  const state = manual < 0 ? (t < 19 ? 1 : t < 44 ? 2 : t < 64 ? 3 : t < 85 ? 4 : 0) : manual;
  const done = state === 4 || state === 0,
    elapsed = manual === -1 ? min(t, 64) : [64, 12, 36, 53, 64][state];
  const tools = floor(elapsed / 5);
  const now = Date.now(),
    start = now - elapsed * 1000;
  return {
    state: {
      mode: state,
      tools,
      active: state === 2 ? 3 : done ? 0 : 1,
      matched: true,
      available: true,
      replay: false,
      last: now,
    },
    row: {
      title: item.title,
      quota: item.quota,
      start,
      last: now,
      end: done ? now : 0,
      phase: done ? 'done' : state === 3 ? 'waiting' : 'running',
      activity: 'edit',
      activityAt: start + tools * 5000,
      tools,
      returned: tools,
      plan: id === 'codex' ? { done: done ? 5 : 1 + floor(elapsed / 17), total: 5 } : null,
    },
  };
}
let lastDemo = -1;
function demoStep(force = false) {
  if (!force && clock - lastDemo < 0.25) return;
  lastDemo = clock;
  const old = feed;
  feed = Object.fromEntries(sources.map((id) => [id, demoData(id).state]));
  online = true;
  lastData = Date.now();
  follow(old);
  syncControls();
}
function selectDemo(i) {
  manual = i;
  document
    .querySelectorAll('[data-mode]')
    .forEach((el) => el.setAttribute('aria-pressed', Number(el.dataset.mode) === i));
  demoStep(true);
}
function setupDemo() {
  const buttons = document.getElementById('modes');
  buttons.hidden = false;
  for (const [i, text] of [tr('Auto', '自动'), ...names].entries()) {
    const button = document.createElement('button');
    button.dataset.mode = i - 1;
    button.textContent = (i || 'A') + '  ' + text;
    button.addEventListener('click', () => selectDemo(i - 1));
    buttons.appendChild(button);
  }
  for (const id of sources) byId(id + 'Btn').hidden = true;
  selectDemo(-1);
  const hint = byId('hint');
  hint.textContent = tr(
    'Demo  ·  Hover to inspect  ·  Scroll or pinch to zoom  ·  H for controls',
    '演示  ·  悬停查看任务  ·  滚轮或双指缩放  ·  H 控制',
  );
  hint.classList.add('intro');
  setTimeout(() => hint.classList.remove('intro'), 6500);
}
