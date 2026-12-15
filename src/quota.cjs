'use strict';
const fs = require('node:fs');
const windows = [300, 10080];

// Match windows by length. Some plans report a week as the primary limit.
function codexQuota(limits, at) {
  if (!limits || (limits.limit_id && limits.limit_id !== 'codex')) return;
  const entries = [limits.primary, limits.secondary].flatMap((w) => {
    if (!Number.isFinite(w?.used_percent)) return [];
    return [
      {
        minutes: w.window_minutes,
        remaining: 100 - w.used_percent,
        reset: Number.isFinite(w.resets_at) ? w.resets_at * 1000 : undefined,
      },
    ];
  });
  return { at, entries };
}

// Optional provider export, never an authentication file or a token estimate.
function hermesQuota(file) {
  if (!file) return;
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 4096) return;
    const { at, entries } = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { at, entries };
  } catch {
    return;
  }
}

function visibleQuota(sample, now = Date.now()) {
  if (
    !Number.isSafeInteger(sample?.at) ||
    sample.at > now ||
    now - sample.at >= 1800000 ||
    !Array.isArray(sample.entries)
  )
    return;
  const entries = [];
  for (const minutes of windows) {
    const w = sample.entries.find((v) => v?.minutes === minutes);
    if (!Number.isFinite(w?.remaining) || w.remaining < 0 || w.remaining > 100) continue;
    if (
      w.reset != null &&
      (!Number.isSafeInteger(w.reset) ||
        w.reset <= now ||
        w.reset > sample.at + minutes * 60000 + 60000)
    )
      continue;
    entries.push({ minutes, remaining: Number(w.remaining.toFixed(2)), reset: w.reset ?? null });
  }
  if (entries.length) return { at: sample.at, entries };
}
module.exports = { codexQuota, hermesQuota, visibleQuota };
