/* Lumi – pozadí: nastavuje blokovací pravidla, počítá čas soustředění a hvězdy. */
if (typeof importScripts === 'function' && typeof loadAll === 'undefined') importScripts('shared.js');

const RULE_ID = 1;
let lastKey = '';

async function applyRules() {
  const state = await loadAll();
  const block = computeBlock(state);
  const blockedPage = api.runtime.getURL('blocked.html');
  const rules = [];
  if (block.active && !block.paused) {
    const base = { id: RULE_ID, priority: 1, action: { type: 'redirect', redirect: { regexSubstitution: blockedPage + '#\\1' } } };
    if (block.allowMode) {
      rules.push({ ...base, condition: { regexFilter: '^(https?://.*)$', excludedRequestDomains: block.allowList.length ? block.allowList : ['localhost'], resourceTypes: ['main_frame'] } });
    } else if (block.domains.length) {
      rules.push({ ...base, condition: { regexFilter: '^(https?://.*)$', requestDomains: block.domains, resourceTypes: ['main_frame'] } });
    }
  }
  const key = JSON.stringify(rules);
  if (key !== lastKey) {
    const existing = await api.declarativeNetRequest.getDynamicRules();
    await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existing.map((r) => r.id), addRules: rules });
    lastKey = key;
    if (rules.length) await sweepOpenTabs(block, blockedPage);
  }
  await updateBadge(state, block);
  return block;
}

// Zablokuje i stránky, které už byly otevřené před začátkem soustředění.
async function sweepOpenTabs(block, blockedPage) {
  const tabs = await api.tabs.query({});
  for (const t of tabs) {
    if (t.url && isUrlBlocked(t.url, block)) {
      try { await api.tabs.update(t.id, { url: blockedPage + '#' + t.url }); } catch { /* karta mezitím zmizela */ }
    }
  }
}

async function updateBadge(state, block) {
  const action = api.action || api.browserAction;
  let text = '';
  if (block.active && block.paused) text = '||';
  else if (state.session && Date.now() < state.session.end) text = String(Math.ceil((state.session.end - Date.now()) / 60000));
  else if (block.active) text = '•';
  await action.setBadgeText({ text });
  await action.setBadgeBackgroundColor({ color: block.paused ? '#888' : '#7c67e8' });
}

async function tick() {
  const state = await loadAll();
  const now = Date.now();
  const block = computeBlock(state, now);

  if (block.active && !block.paused) {
    const t = today(state.stats);
    t.focus += 1;
    state.stats.stars += block.deep ? 2 : 1;
  }

  if (state.session && now >= state.session.end) await finishSession(state);
  else await saveStats(state.stats);

  await applyRules();
}

async function finishSession(state) {
  const s = state.session;
  const minutes = Math.round((s.end - s.start) / 60000);
  const bonus = Math.round(minutes / 5) * (s.deep ? 2 : 1);
  state.stats.stars += bonus;
  state.stats.sessionsDone += 1;
  state.stats.longest = Math.max(state.stats.longest || 0, minutes);
  today(state.stats).sessions += 1;
  await api.storage.local.set({ stats: state.stats, session: null, breakUntil: 0 });
  try {
    await api.notifications.create('lumi-done-' + Date.now(), {
      type: 'basic',
      iconUrl: api.runtime.getURL('icons/icon128.png'),
      title: 'Hotovo! Lumi je na tebe pyšná 🦉',
      message: `${fmtMin(minutes)} soustředění. Bonus +${bonus} ⭐`,
    });
  } catch { /* notifikace nejsou povinné */ }
}

async function scheduleSessionAlarm() {
  const { session, breakUntil } = await loadAll();
  await api.alarms.clear('session-end');
  await api.alarms.clear('break-end');
  if (session && session.end > Date.now()) api.alarms.create('session-end', { when: session.end });
  if (breakUntil > Date.now()) api.alarms.create('break-end', { when: breakUntil });
}

function ensureTick() {
  api.alarms.get('tick').then((a) => { if (!a) api.alarms.create('tick', { periodInMinutes: 1 }); });
}

api.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'tick') return tick();
  if (alarm.name === 'session-end') {
    const state = await loadAll();
    if (state.session && Date.now() >= state.session.end - 1000) await finishSession(state);
    return applyRules();
  }
  if (alarm.name === 'break-end') return applyRules();
});

api.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local') return;
  if (changes.session || changes.breakUntil) await scheduleSessionAlarm();
  if (changes.session || changes.breakUntil || changes.config) await applyRules();
});

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'blocked-hit') {
    loadAll().then(async (state) => {
      today(state.stats).blocked += 1;
      await saveStats(state.stats);
      sendResponse({ ok: true });
    });
    return true;
  }
  return false;
});

api.runtime.onInstalled.addListener(async (details) => {
  ensureTick();
  await applyRules();
  if (details.reason === 'install') api.tabs.create({ url: api.runtime.getURL('dashboard.html#vitej') });
});
api.runtime.onStartup.addListener(() => { ensureTick(); applyRules(); });
ensureTick();
applyRules();
