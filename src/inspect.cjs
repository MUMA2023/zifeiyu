'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { visibleQuota } = require('./quota.cjs');
// Only fetch a native chat title when its school is actually inspected.
function codexTitle(folder, id) {
  if (typeof id !== 'string' || !id) return '';
  try {
    const rows = fs
      .readFileSync(path.join(folder, '..', 'session_index.jsonl'), 'utf8')
      .split('\n');
    for (let i = rows.length - 1; i >= 0; i--) {
      if (!rows[i].includes(id)) continue;
      try {
        const row = JSON.parse(rows[i]);
        if (row.id === id && row.thread_name) return row.thread_name;
      } catch {}
    }
  } catch {}
  return '';
}
function safeTitle(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(
      /https?:\/\/\S+|(?:sk-|gh[pousr]_|github_pat_)[\w-]{8,}|[\w.-]+@[\w.-]+\.\w+|(?:password|token|secret|api_key|密码)\s*[:=：]\s*\S+/gi,
      '•••',
    )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96);
}
function inspect(actors, clip, titleOf, selected, now = Date.now(), quotaOf = () => undefined) {
  let rows = actors.filter((a) => a.start).sort((a, b) => b.last - a.last);
  if (clip) {
    const a =
      selected || actors.filter((a) => a.replay).sort((x, y) => y.replay.end - x.replay.end)[0];
    if (!a?.replay) return [];
    return [{ title: safeTitle(titleOf(a.thread)), start: a.replay.start, end: a.replay.end }];
  }
  const active = rows.filter((a) => a.active && now - a.last < 1800000);
  rows = active.length ? active : rows.slice(0, 1);
  return rows.slice(0, 3).map((a, i) => ({
    quota: i === 0 ? visibleQuota(quotaOf(a), now) : undefined,
    title: safeTitle(titleOf(a.thread)),
    start: a.start,
    end: a.end || 0,
    last: a.last,
    phase: a.active
      ? active.length
        ? a.pending.size
          ? 'waiting'
          : 'running'
        : 'stale'
      : a.end
        ? 'done'
        : 'stopped',
    tools: a.tools,
    returned: a.returned || 0,
    plan: a.plan || null,
    activity: a.activity || 'start',
    activityAt: a.activityAt || a.start,
  }));
}
module.exports = { inspect, codexTitle, safeTitle };
