/* Senpai Study Lounge — retention: streak flame on the HUD, the next-7-days reward strip on the daily login card
   (with a free ticket every LOGIN_TICKET_EVERY days), weekly quests and a trophy page in the missions sheet,
   and a fanfare banner when a trophy unlocks. Data in data.js (LOGIN_TICKET_EVERY, WEEKLY_QUESTS, WEEKLY_BONUS, ACHIEVEMENTS).
   Hooks: systems.js checkIn → onCheckIn, extras.js showDaily → dailyExtra, features.js renderMissionDot → retentionDot. */
'use strict';

const RETAIN = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dayReward = (st) => 100 + 20 * Math.min(st, 10); // same formula as systems.js checkIn

  // ---------------------------------------------------------------- login: ticket every 7th day + reward strip
  function onCheckIn(st) {
    if (st > 0 && st % LOGIN_TICKET_EVERY === 0) {
      S.tickets = (S.tickets || 0) + 1; if (typeof saveTix === 'function') saveTix(); else store('tickets', S.tickets);
      store('loginTixDay', dateStr());
    }
  }
  function dailyExtra(ci, el) {
    let strip = el.querySelector('.rt-strip');
    if (!strip) { strip = document.createElement('div'); strip.className = 'rt-strip'; el.querySelector('.day-reward').before(strip); }
    const st = ci.streak, from = st, cells = [];
    for (let d = from; d < from + 7; d++) {
      const tix = d % LOGIN_TICKET_EVERY === 0;
      cells.push(`<div class="rt-day ${d === st ? 'now' : ''} ${tix ? 'tix' : ''}"><small>Day ${d}</small><b>${fmtYen(dayReward(d))}</b>${tix ? '<i title="Free pull ticket">+1 🎟</i>' : ''}</div>`);
    }
    strip.innerHTML = `<p class="rt-cap">Keep the streak going</p><div class="rt-days">${cells.join('')}</div>`;
    if (load('loginTixDay', '') === dateStr()) {
      const x = $('dayExtra'); if (x) x.textContent = `Day ${st} bonus: +1 free pull ticket! ` + x.textContent;
    }
  }

  // ---------------------------------------------------------------- streak flame on the HUD chip
  function studiedToday() {
    try { const d = mDay(); return (S.stats.correct || 0) > (d.base.correct || 0) || (S.stats.lessons || 0) > (d.base.lessons || 0) || (S.stats.focusSessions || 0) > (d.base.focusSessions || 0); } catch (e) { return true; }
  }
  function renderFlame() {
    const chip = $('streakChip'); if (!chip) return;
    const st = streakNow(), lv = st >= 30 ? 5 : st >= 14 ? 4 : st >= 7 ? 3 : st >= 3 ? 2 : st >= 1 ? 1 : 0;
    for (let i = 0; i <= 5; i++) chip.classList.toggle('rt-f' + i, i === lv);
    const cold = !studiedToday();
    chip.classList.toggle('rt-cold', cold);
    chip.title = cold ? 'Answer a question today to light your study flame' : `Study flame: ${st}-day streak`;
  }

  // ---------------------------------------------------------------- weekly quests
  const weekKey = () => { const d = new Date(); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function wk() {
    let w = load('weekly', null);
    if (!w || w.week !== weekKey()) { w = { week: weekKey(), base: Object.fromEntries(WEEKLY_QUESTS.filter(q => q.stat !== 'days').map(q => [q.stat, S.stats[q.stat] || 0])), claimed: [], bonus: false }; store('weekly', w); }
    return w;
  }
  function wProgress(q, w = wk()) {
    if (q.stat === 'days') return Math.min(q.goal, S.days.filter(d => d >= w.week).length);
    return Math.min(q.goal, Math.max(0, (S.stats[q.stat] || 0) - (w.base[q.stat] || 0)));
  }
  const wReady = (w = wk()) => WEEKLY_QUESTS.filter(q => !w.claimed.includes(q.id) && wProgress(q, w) >= q.goal).length + (!w.bonus && w.claimed.length === WEEKLY_QUESTS.length ? 1 : 0);
  function daysLeft() { const d = new Date(), k = (d.getDay() + 6) % 7; return 7 - k; }
  function weeklyHtml() {
    const w = wk();
    const rows = WEEKLY_QUESTS.map(q => {
      const p = wProgress(q, w), done = p >= q.goal, got = w.claimed.includes(q.id);
      return `<li class="${got ? 'got' : done ? 'ready' : ''}"><div class="ms-main"><b>${esc(q.label)}</b><div class="ms-bar"><i style="width:${Math.round(100 * p / q.goal)}%"></i></div><small>${p} / ${q.goal}</small></div>
        <div class="ms-side">${YEN(q.yen)}${q.tix ? ' <span class="rt-tix">+' + q.tix + ' 🎟</span>' : ''}${got ? '<span class="ms-done">Claimed</span>' : `<button type="button" class="btn-primary sm" data-wclaim="${q.id}" ${done ? '' : 'disabled'}>Claim</button>`}</div></li>`;
    }).join('');
    const all = w.claimed.length === WEEKLY_QUESTS.length;
    return `<ul class="ms-list">${rows}</ul><div class="ms-bonus"><div><b>Clear every weekly quest</b><small>Bonus +${WEEKLY_BONUS.tix} free pull tickets and +${WEEKLY_BONUS.bond} bond</small></div>${w.bonus ? '<span class="ms-done">Claimed</span>' : `<button type="button" class="btn-primary sm" data-wclaim="bonus" ${all ? '' : 'disabled'}>Claim</button>`}</div>`;
  }
  function claimWeekly(id) {
    const w = wk();
    if (id === 'bonus') {
      if (w.bonus || w.claimed.length !== WEEKLY_QUESTS.length) return;
      w.bonus = true; store('weekly', w); addTix(WEEKLY_BONUS.tix); addBond(WEEKLY_BONUS.bond); heartsUp(6); sfx('chime');
    } else {
      const q = WEEKLY_QUESTS.find(x => x.id === id); if (!q || w.claimed.includes(id) || wProgress(q, w) < q.goal) return;
      w.claimed.push(id); store('weekly', w); addYen(q.yen); if (q.tix) addTix(q.tix);
    }
    render();
  }
  function addTix(n) { S.tickets = (S.tickets || 0) + n; if (typeof saveTix === 'function') saveTix(); else store('tickets', S.tickets); toast(`+${n} free pull ticket${n > 1 ? 's' : ''}!`); }

  // ---------------------------------------------------------------- trophies
  const got = () => { const g = load('trophies', null); return g && typeof g === 'object' ? g : null; };
  function value(kind) {
    switch (kind) {
      case 'streak': return Math.max(S.bestStreak || 0, streakNow());
      case 'combo': return load('bestCombo', 0) || 0;
      case 'tier': return Math.max(0, ...Object.keys(TUTORS).map(k => tierOf(S.bond[k] || 0)));
      case 'dates': { const d = load('datesDone', {}); return d && typeof d === 'object' ? Object.keys(d).length : 0; }
      case 'cards': return [...new Set([...S.owned.filter(id => id !== 'teacher'), ...(S.swims || []), ...(S.nights || []), ...S.rinOwned, ...S.rinNights, ...S.mioOwned].filter(id => !/major-/.test(id)))].length;
      case 'girls': { const w = load('dtLastWith', {}); const set = new Set([S.tutor, ...Object.keys(w || {})]); Object.keys(S.bond).forEach(k => { if (S.bond[k] > 0) set.add(k); }); return [...set].filter(k => TUTORS[k]).length; }
      case 'boss': { const b = load('bossWins', {}); return b && typeof b === 'object' ? Object.keys(b).length : 0; }
      case 'pulls': return (S.stats.pulls || 0) + (S.stats.swimPulls || 0) + (S.stats.nightPulls || 0);
      default: return S.stats[kind] || 0;
    }
  }
  const queue = [];
  let showing = false;
  function check() {
    let g = got();
    const first = !g; if (first) g = {};
    const fresh = ACHIEVEMENTS.filter(a => !g[a.id] && value(a.kind) >= a.n);
    if (!fresh.length) { if (first) store('trophies', g); return; }
    const now = Date.now();
    fresh.forEach(a => { g[a.id] = now; });
    store('trophies', g);
    const yen = fresh.reduce((s, a) => s + a.yen, 0);
    if (first && fresh.length > 1) queue.push({ name: `${fresh.length} trophies already earned`, desc: 'See them all in Missions → Trophies', yen });
    else fresh.forEach(a => queue.push(a));
    addYen(yen);
    pump();
  }
  function busy() {
    const vis = (id) => { const e = $(id); return e && !e.classList.contains('hidden'); };
    return document.body.classList.contains('on-title') || vis('pack') || vis('levelUp') || vis('daily') || vis('results') || vis('sceneLoad');
  }
  function pump() {
    if (showing || !queue.length) return;
    if (busy()) { setTimeout(pump, 1500); return; }
    showing = true; fanfare(queue.shift()).then(() => { showing = false; setTimeout(pump, 300); });
  }
  function fanfare(a) {
    return new Promise(done => {
      const el = document.createElement('div'); el.className = 'rt-fan'; el.setAttribute('role', 'status');
      el.innerHTML = `<span class="rt-cup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4"/><path d="M10 13h4l1 4H9z"/><rect x="7" y="17" width="10" height="3" rx="1"/></svg></span>
        <span class="rt-txt"><small>Trophy unlocked</small><b>${esc(a.name)}</b><em>${esc(a.desc)}</em></span><span class="rt-rew">+${fmtYen(a.yen)}</span>`;
      document.body.appendChild(el);
      sfx('levelup'); setTimeout(() => sfx('coin'), 500);
      requestAnimationFrame(() => el.classList.add('in'));
      if (!RM && typeof juiceBurst === 'function') setTimeout(() => { const r = el.getBoundingClientRect(); juiceBurst(r.left + 30, r.top + r.height / 2, { n: 22, cols: ['#ffe07a', '#ffb52e', '#fff', '#ff7eb6'], dist: 140, size: 8 }); }, 350);
      const close = () => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.remove(); done(); }, 420); };
      el.onclick = close; setTimeout(close, 3600);
    });
  }
  function trophiesHtml() {
    const g = got() || {};
    const n = ACHIEVEMENTS.filter(a => g[a.id]).length;
    return `<p class="rt-sum"><b>${n}</b> of ${ACHIEVEMENTS.length} trophies</p><div class="rt-grid">${ACHIEVEMENTS.map(a => {
      const on = !!g[a.id], v = Math.min(a.n, value(a.kind));
      return `<div class="rt-tro ${on ? 'on' : ''}"><span class="rt-cup sm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3a5 5 0 0 1-10 0z"/><path d="M10 13h4l1 4H9z"/><rect x="7" y="17" width="10" height="3" rx="1"/></svg></span>
        <div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>${on ? `<em>Unlocked ${new Date(g[a.id]).toLocaleDateString()} · +${fmtYen(a.yen)}</em>` : `<div class="ms-bar"><i style="width:${Math.round(100 * v / a.n)}%"></i></div><em>${v} / ${a.n} · ${fmtYen(a.yen)}</em>`}</div></div>`;
    }).join('')}</div>`;
  }

  // ---------------------------------------------------------------- missions sheet tabs: Daily | Weekly | Trophies
  let tab = 'daily';
  function ensureTabs() {
    const m = $('missionModal'); if (!m || m.querySelector('.rt-tabs')) return;
    const head = m.querySelector('.sheet-head');
    head.insertAdjacentHTML('afterend', `<div class="tabs rt-tabs" role="tablist"><button role="tab" type="button" data-rtab="daily" class="on">Daily</button><button role="tab" type="button" data-rtab="weekly">Weekly<i class="rt-dot hidden"></i></button><button role="tab" type="button" data-rtab="trophies">Trophies</button></div>`);
    $('missionBonus').insertAdjacentHTML('afterend', '<div id="rtPanel" class="hidden"></div>');
    m.addEventListener('click', (e) => {
      const t = e.target.closest('[data-rtab]'); if (t) { tab = t.dataset.rtab; sfx('select'); render(); return; }
      const c = e.target.closest('[data-wclaim]'); if (c && !c.disabled) claimWeekly(c.dataset.wclaim);
    });
    new MutationObserver(() => { if (m.classList.contains('hidden')) tab = 'daily'; else render(); }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }
  function render() {
    ensureTabs();
    const m = $('missionModal'); if (!m) return;
    m.querySelectorAll('[data-rtab]').forEach(b => b.classList.toggle('on', b.dataset.rtab === tab));
    const daily = tab === 'daily';
    $('missionList').classList.toggle('hidden', !daily); $('missionBonus').classList.toggle('hidden', !daily);
    $('rtPanel').classList.toggle('hidden', daily);
    $('msTitle').textContent = daily ? 'Daily missions' : tab === 'weekly' ? 'Weekly quests' : 'Trophies';
    $('msReset').textContent = daily ? 'Resets at midnight' : tab === 'weekly' ? `Resets in ${daysLeft()} day${daysLeft() === 1 ? '' : 's'}` : '';
    $('msReset').classList.toggle('hidden', tab === 'trophies');
    if (tab === 'weekly') $('rtPanel').innerHTML = weeklyHtml();
    if (tab === 'trophies') $('rtPanel').innerHTML = trophiesHtml();
    const dot = m.querySelector('.rt-dot'); if (dot) dot.classList.toggle('hidden', !wReady());
    try { renderMissionDot(); } catch (e) {}
  }

  ensureTabs();
  renderFlame();
  new MutationObserver(renderFlame).observe($('streakCount'), { childList: true, characterData: true, subtree: true });
  // event hook instead of a 3 s poll: stats/trophy state only changes through store(); coming back to the tab also re-checks (day rollover)
  let ft = 0;
  const kick = () => { if (!ft) ft = setTimeout(() => { ft = 0; renderFlame(); check(); }, 400); };
  addEventListener('ssl:store', kick); document.addEventListener('visibilitychange', kick);
  setTimeout(check, 1500);

  return { onCheckIn, dailyExtra, wReady, render, check, value, renderFlame, claimWeekly, wk };
})();

function onCheckIn(st) { RETAIN.onCheckIn(st); }
function dailyExtra(ci, el) { RETAIN.dailyExtra(ci, el); }
function retentionDot() { try { return RETAIN.wReady(); } catch (e) { return 0; } }
