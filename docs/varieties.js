'use strict';
// Stable URL order. Each letter represents a species in the guide, independent of its agent.
const fishSlots = ['codex', 'hermes', 'claude', 'opencode', 'cursor', 'gemini', 'copilot'];
const collections = [
  {
    codex: {
      fish: 'Grass carp',
      cn: '草鱼',
      latin: 'Ctenopharyngodon idella',
      water: 'Lake Maoli',
      region: '毛里湖',
      color: '#bbcf99',
      swim: [0.93, 0.9, 0.89, 0.98, 0.91],
      tone: 0.58,
    },
    hermes: {
      fish: 'Pike cyprinid',
      cn: '鯮',
      flexible: true,
      latin: 'Luciobrama macrocephalus',
      water: 'Lake Maoli',
      region: '毛里湖',
      color: '#c4c7ac',
      swim: [1, 0.88, 0.78, 0.82, 0.93],
      tone: 0.31,
    },
    claude: {
      fish: 'Redfin culter',
      cn: '红鳍原鲌',
      latin: 'Chanodichthys erythropterus',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#d4b0a2',
      swim: [0.85, 0.94, 1.06, 1, 0.87],
      tone: 0.53,
    },
    opencode: {
      fish: 'Silver bleak',
      cn: '银飘鱼',
      flexible: true,
      latin: 'Pseudolaubuca sinensis',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#dbcba9',
      swim: [0.78, 0.84, 0.95, 0.94, 0.99],
      tone: 0.59,
    },
    cursor: {
      fish: 'Ochetobius',
      cn: '鳤',
      latin: 'Ochetobius elongatus',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#95bfc9',
      swim: [0.99, 0.89, 0.87, 0.91, 0.85],
      tone: 0.22,
    },
    gemini: {
      fish: 'Lake gudgeon',
      cn: '华鳈',
      latin: 'Sarcocheilichthys sinensis',
      water: 'Lake Maoli',
      region: '毛里湖',
      color: '#c7ac8e',
      swim: [0.8, 0.78, 0.98, 0.95, 0.8],
      tone: 0.73,
    },
    copilot: {
      fish: 'Smallscale yellowfin',
      cn: '细鳞斜颌鲴',
      latin: 'Plagiognathops microlepis',
      water: 'Lake Maoli',
      region: '毛里湖',
      color: '#dabe88',
      swim: [0.91, 0.88, 0.86, 0.85, 0.87],
      tone: 0.65,
    },
  },
  {
    codex: {
      fish: 'Black carp',
      cn: '青鱼',
      latin: 'Mylopharyngodon piceus',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#91a8b6',
      swim: [0.95, 0.83, 0.79, 0.86, 0.84],
      tone: 0.19,
    },
    hermes: {
      fish: 'Longsnout catfish',
      cn: '长吻鮠',
      flexible: true,
      latin: 'Leiocassis longirostris',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#bbb6cc',
      swim: [0.99, 0.85, 0.81, 0.89, 1.08],
      tone: 0.34,
    },
    claude: {
      fish: 'Blacktail culter',
      cn: '黑尾近红鲌',
      latin: 'Ancherythroculter nigrocauda',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#92b9c0',
      swim: [0.88, 0.9, 1, 0.88, 0.83],
      tone: 0.18,
    },
    opencode: {
      fish: 'Yangtze icefish',
      cn: '长江银鱼',
      flexible: true,
      translucent: true,
      latin: 'Hemisalanx brachyrostralis',
      water: 'Lake Maoli',
      region: '毛里湖',
      color: '#c6dfe5',
      swim: [0.79, 0.78, 0.85, 0.83, 1.04],
      tone: 0.05,
    },
    cursor: {
      fish: 'Mongolian culter',
      cn: '蒙古鲌',
      latin: 'Culter mongolicus',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#cda985',
      swim: [0.98, 0.96, 0.89, 0.94, 0.82],
      tone: 0.58,
    },
    gemini: {
      fish: 'Longnose gudgeon',
      cn: '吻鮈',
      latin: 'Rhinogobio typus',
      water: 'Middle Yangtze',
      region: '长江中游',
      color: '#c8b08e',
      swim: [0.83, 0.82, 0.97, 0.95, 0.82],
      tone: 0.74,
    },
    copilot: {
      fish: 'Sichuan taimen',
      cn: '川陕哲罗鲑',
      latin: 'Hucho bleekeri',
      water: 'Upper Yangtze',
      region: '长江上游',
      color: '#b9bd9d',
      swim: [0.98, 0.9, 0.82, 0.86, 0.88],
      tone: 0.61,
    },
  },
];
const fishCodes = 'abcdefghijklmnopqrstu';
const presets = [0, 7, 14].map((start) => fishCodes.slice(start, start + 7));
// Snapshot all specimens before assigning any school, so swaps and repeats are independent.
const fishBook = Object.fromEntries(
  [...fishCodes].map((code, index) => {
    const row = fishSlots[index % 7],
      collection = Math.floor(index / 7);
    const record = collection ? collections[collection - 1][row] : agents[row];
    const { name, key, ...appearance } = record;
    return [
      code,
      {
        ...appearance,
        row,
        collection,
        code,
        flexible: !!appearance.flexible,
        translucent: !!appearance.translucent,
        warm: !!appearance.warm,
      },
    ];
  }),
);
function decodeFish(value) {
  if (/^[a-u]{7}$/.test(value)) return value;
  // RC.7 links used the collection number in each agent's own row.
  if (/^[012]{7}$/.test(value)) return [...value].map((page, i) => presets[page][i]).join('');
  return presets[0];
}
const fishParams = new URLSearchParams(location.search);
const inGuide = document.documentElement.dataset.page === 'guide';
// A fragment can be updated on file:// as well as http:// without reloading the guide.
const [focusSlot, pendingFish] = inGuide ? location.hash.slice(1).split('-') : [];
const chosenFish = decodeFish(pendingFish || fishParams.get('fish'));
const guidePage = /^[012]$/.test(fishParams.get('view'))
  ? Number(fishParams.get('view'))
  : fishBook[chosenFish[Math.max(0, fishSlots.indexOf(focusSlot))]].collection;
const visibleFish = inGuide ? presets[guidePage] : chosenFish;
for (const [i, id] of fishSlots.entries()) {
  const { name, key } = agents[id];
  agents[id] = { name, key, ...fishBook[visibleFish[i]] };
}

function zifeiyuLink(guide, fish, view, focus) {
  const path = guide ? 'species.html' : demo ? 'index.html' : './';
  const url = new URL(path, location.href);
  url.searchParams.set('lang', zh ? 'zh' : 'en');
  if (demo && selection.length) url.searchParams.set('agents', selection.join(','));
  if (fish !== presets[0]) url.searchParams.set('fish', fish);
  if (guide && view !== undefined) url.searchParams.set('view', view);
  if (focus && fishSlots.includes(focus)) url.hash = focus;
  return url.href;
}
