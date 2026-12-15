'use strict';
(() => {
  const card = byId('detail'),
    target = byId('target');
  const activity = zh
    ? {
        start: '处理请求',
        command: '执行命令',
        tool: '调用工具',
        result: '工具返回',
        edit: '更新文件',
        image: '查看图片',
        reply: '生成回复',
      }
    : {
        start: 'Processing request',
        command: 'Ran command',
        tool: 'Tool call',
        result: 'Tool returned',
        edit: 'Updated files',
        image: 'Viewed image',
        reply: 'Generated reply',
      };
  const phases = zh
    ? {
        waiting: '等待确认',
        running: '工作中',
        done: '已完成',
        stopped: '已停止',
        stale: '暂无更新',
      }
    : {
        waiting: 'Waiting',
        running: 'Working',
        done: 'Complete',
        stopped: 'Stopped',
        stale: 'No recent updates',
      };
  const calls = (n) => n + tr(n === 1 ? ' tool call' : ' tool calls', ' 次工具调用');
  let mouse = null,
    focus = null,
    pinned = false,
    records = null,
    request = null,
    signature = '',
    loadedAt = 0,
    miss = 0;
  let lastTick = 0,
    prevKey = '',
    suppressed = false;
  const duration = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return (
      (s >= 3600 ? Math.floor(s / 3600) + tr('h ', ' 小时 ') : '') +
      (s >= 60 ? (Math.floor(s / 60) % 60) + tr('m ', ' 分 ') : '') +
      (s % 60) +
      tr('s', ' 秒')
    );
  };
  const stamp = (n) => (n ? new Date(n).toTimeString().slice(0, 8) : '');
  function show(key, value) {
    const el = byId(key);
    if (el.textContent !== value) el.textContent = value;
  }
  function renderQuota(sample) {
    const el = byId('quota');
    const now = Date.now();
    const entries =
      sample && (demo || now - sample.at < 1800000)
        ? sample.entries.filter((w) => !w.reset || w.reset > now)
        : null;
    const key = entries?.length
      ? JSON.stringify([entries, pinned, new Date(now).toDateString()])
      : '';
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.hidden = !key;
    el.replaceChildren();
    if (!key) return;
    const resets = pinned && entries.some((w) => w.reset);
    function column(label, detail) {
      const col = document.createElement('span');
      col.textContent = label;
      if (resets) {
        const sub = document.createElement('small');
        sub.textContent = detail;
        col.append(sub);
      }
      el.append(col);
    }
    column(tr('Quota left', '剩余额度'), tr('Resets', '重置时间'));
    for (const w of entries) {
      const name = w.minutes === 300 ? tr('5h', '5 小时') : tr('Weekly', '每周');
      const date = new Date(w.reset);
      const day =
        date.toDateString() === new Date(now).toDateString()
          ? ''
          : date.getMonth() + 1 + '/' + date.getDate() + ' ';
      column(name + ' ' + w.remaining + '%', w.reset ? day + stamp(w.reset).slice(0, 5) : '—');
    }
  }
  function hide() {
    if (request) request.abort();
    request = null;
    focus = null;
    pinned = false;
    records = null;
    signature = '';
    prevKey = '';
    card.classList.remove('open');
    card.setAttribute('aria-hidden', 'true');
    target.classList.remove('on');
    sea.style.cursor = '';
    show('task', '');
    show('extra', '');
    renderQuota(null);
  }
  function locate(b, r) {
    return {
      x: r.left + (r.width * b.screenX) / WIDTH,
      y: r.top + (r.height * b.screenY) / HEIGHT,
    };
  }
  function nearest(r) {
    if (!mouse || suppressed) return null;
    let best = null,
      d = Infinity;
    for (const b of shoal) {
      const p = locate(b, r);
      const dx = Math.max(0, Math.abs(mouse.x - p.x) - (b.halfWidth * r.width) / WIDTH);
      const dy = Math.max(0, Math.abs(mouse.y - p.y) - ((b.halfHeight || 0) * r.height) / HEIGHT);
      const score = Math.hypot(dx, dy * 1.18);
      if (score === 0 && lens.zoom >= 3 && b === lens.subject) return b;
      if (score < d) {
        d = score;
        best = b;
      }
    }
    // In a moving shoal a cursor will frequently lie in a gap between fins.
    return d < (mouse.touch ? 34 : focus ? 34 : 24) ? best : null;
  }
  function refresh(b, h, now) {
    const key = b.id + (h ? '/replay' : '/live');
    if (key !== signature) {
      request?.abort();
      request = null;
      records = null;
      signature = key;
      loadedAt = 0;
      prevKey = '';
    }
    const f = feed?.[b.id];
    if (demo) {
      records = [demoData(b.id).row];
      return;
    }
    if (!online || !f?.available || request || (h && records)) return;
    if (loadedAt && now - loadedAt < 1100) return;
    loadedAt = now;
    const controller = (request = new AbortController());
    fetch('/inspect/' + key, { headers: { 'X-Zifeiyu': 'inspect' }, signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((rows) => {
        if (request === controller) {
          records = rows;
          prevKey = '';
        }
      })
      .catch(() => {
        if (request === controller) {
          records = [];
          prevKey = '';
        }
      })
      .finally(() => {
        if (request === controller) request = null;
      });
  }
  function populate(b, h) {
    const f = feed?.[b.id],
      connected = online && f?.available;
    const a = connected || h ? records?.[0] : null;
    const live = connected && f.active > 0;
    const replayEnd = h && h.elapsed >= h.duration;
    const elapsed = h
      ? Math.min(h.duration, h.elapsed)
      : a
        ? (a.end || (a.phase === 'stale' || a.phase === 'stopped' ? a.last : Date.now())) - a.start
        : 0;
    const key = [
      b.id,
      online,
      f?.last,
      h?.tools,
      Math.floor(elapsed / 1000),
      pinned,
      schools[b.id].mode,
      !!h,
      Math.floor(Date.now() / 1000),
    ].join('/');
    if (key === prevKey) return;
    prevKey = key;
    const title =
      a?.title ||
      (records === null && connected
        ? tr('Loading…', '正在读取任务…')
        : a
          ? tr('Local session', '本地会话')
          : live
            ? tr('Syncing…', '会话信息同步中')
            : connected
              ? tr('No recent tasks', '暂无任务')
              : tr('Offline', '未连接'));
    card.dataset.source = b.id;
    macro.portrait(byId('portrait'), b.id);
    show('species', tr(agents[b.id].fish, agents[b.id].cn));
    card.style.setProperty('--tint', agents[b.id].color);
    show('identity', labels[b.id]);
    show(
      'phase',
      demo
        ? tr('Demo · ', '演示 · ') + names[f.mode]
        : h
          ? tr('Replay · ', '回看 · ') + (replayEnd ? phases.done : names[schools[b.id].mode])
          : !connected
            ? tr('Offline', '未连接')
            : live && f.active > 1
              ? f.active + tr(' active tasks', ' 个任务进行中')
              : live
                ? names[f.mode]
                : f.mode === 4
                  ? phases.done
                  : a
                    ? tr('Idle · Last task', '空闲 · 上次任务')
                    : names[0],
    );
    show('task', title);
    renderQuota(h ? null : a?.quota);
    let progress = null;
    if (h) {
      progress = Math.min(1, h.elapsed / Math.max(1, h.duration));
      show('work', tr('Replay ', '回看进度 ') + Math.floor(progress * 100) + '%');
      show('elapsed', duration(elapsed));
      show('activity', calls(h.tools));
      show('moment', tr('Total ', '共 ') + duration(h.duration));
    } else if (a) {
      if (a.plan?.total && a.phase !== 'done') {
        progress = a.plan.done / a.plan.total;
        show('work', tr('Plan steps ', '计划步骤 ') + a.plan.done + ' / ' + a.plan.total);
      } else {
        show(
          'work',
          a.phase === 'running' && a.tools
            ? calls(a.tools) +
                tr(' · ' + a.returned + ' returned', ' · 已返回 ' + a.returned + ' 次')
            : (phases[a.phase] || phases.running) + (a.tools ? ' · ' + calls(a.tools) : ''),
        );
      }
      show('elapsed', tr('', live ? '已用 ' : '用时 ') + duration(elapsed));
      show(
        'activity',
        a.phase === 'done'
          ? tr('Finished', '任务结束')
          : a.phase === 'stopped'
            ? phases.stopped
            : a.phase === 'waiting'
              ? tr('Awaiting input', '等待输入')
              : a.tools > a.returned
                ? tr('Running a tool', '正在调用工具')
                : tr('Last · ', '最近活动 · ') + (activity[a.activity] || activity.start),
      );
      show('moment', stamp(a.end || a.activityAt || a.last));
    } else {
      show('work', live ? calls(f.tools) : '');
      show('elapsed', '');
      show(
        'activity',
        connected ? tr('Last activity', '最近活动') : tr('Check local service', '请检查本机服务'),
      );
      show('moment', stamp(f?.last));
    }
    byId('track').hidden = progress === null;
    byId('fill').style.width = (progress || 0) * 100 + '%';
    show(
      'extra',
      records
        ?.slice(1)
        .map(
          (r) =>
            (r.title || tr('Local session', '本地会话')) +
            ' · ' +
            (phases[r.phase] || '') +
            ' · ' +
            calls(r.tools),
        )
        .join('\n') || '',
    );
  }
  function tick(now) {
    if (!ready || now - lastTick < 30 || document.hidden) return;
    lastTick = now;
    const r = sea.getBoundingClientRect();
    if (!pinned) {
      const next = nearest(r);
      if (!next) {
        if (!focus) return;
        if (!miss) miss = now;
        if (now - miss > 200) {
          hide();
          return;
        }
      } else {
        miss = 0;
        focus = next;
      }
    }
    if (!focus) return;
    const b = focus,
      h = historyRun?.id === b.id ? historyRun : null;
    refresh(b, h, now);
    populate(b, h);
    const p = locate(b, r),
      w = card.offsetWidth,
      height = card.offsetHeight;
    const anchor = pinned ? p : mouse || p;
    let x = anchor.x - w * 0.45,
      y = anchor.y - height - 38;
    if ((anchor.y < innerHeight * 0.33 && anchor.y + height + 45 < innerHeight) || y < 10)
      y = anchor.y + 38;
    card.style.left = bound(x, 10, innerWidth - w - 10) + 'px';
    card.style.top = bound(y, 10, innerHeight - height - 10) + 'px';
    target.style.left = p.x + 'px';
    target.style.top = p.y + 'px';
    target.style.borderColor = agents[b.id].color + '99';
    target.classList.toggle('on', lens.zoom < 3);
    card.classList.add('open');
    card.setAttribute('aria-hidden', 'false');
    sea.style.cursor = 'pointer';
  }
  function frame(now) {
    if (mouse || focus) tick(now);
    requestAnimationFrame(frame);
  }
  sea.addEventListener('lenschange', () => {
    if (focus) hide();
    mouse = null;
    suppressed = true;
  });
  sea.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || lens.gesture || lens.zoom >= 3 || lens.moving) return;
    suppressed = false;
    mouse = { x: e.clientX, y: e.clientY };
  });
  sea.addEventListener('pointerleave', () => {
    mouse = null;
    if (!pinned) hide();
  });
  sea.addEventListener('click', (e) => {
    if (e.detail > 1 || !panel.inert) {
      hide();
      suppressed = true;
      return;
    }
    suppressed = false;
    mouse = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    const hit = nearest(sea.getBoundingClientRect());
    if (!hit || (pinned && hit.id === focus?.id)) {
      hide();
      suppressed = true;
      return;
    }
    focus = hit;
    pinned = true;
    miss = 0;
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      hide();
      suppressed = true;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      mouse = null;
      hide();
    }
  });
  requestAnimationFrame(frame);
})();
