/* Senpai Study Lounge — Dec 15 patch (loads last). Styles in css/patch.css.
   1. Login stamp card: a small 7-stamp card replaces the big calendar. Every new day you log in adds a stamp;
      the 7th stamp pays CRYSTAL.stampShards crystal shard(s) and the card starts over. Tap the calendar button
      or the streak chip to look at it any time.
   2. Pull screen: the backdrop of the pack opening and the rarity cut-in is the room you're in, tinted purple,
      with purple sparks drifting up (no flat colour behind the sprites any more).
   3. Profiles + weekly leaderboard live in js/profile.js. */
'use strict';

// ---------------------------------------------------------------- 1. login stamp card
const STAMP = (() => {
  const N = 7;
  const get = () => { const c = load('stampCard', null); return c && typeof c === 'object' ? c : { n: 0, last: '', done: 0 }; };
  // systems.js checkIn calls onCheckIn(st) once per new day: add the stamp there
  const baseOnCheckIn = onCheckIn;
  function addToday() {
    const c = get(), today = dateStr(); if (c.last === today) return false;
    if (c.n >= N) c.n = 0; // a full card from last time starts over
    c.n++; c.last = today; c.paidNow = false;
    if (c.n === N) { c.done = (c.done || 0) + 1; c.paidNow = true; if (typeof CRY !== 'undefined') CRY.give(CRYSTAL.stampShards, 'Login card complete'); }
    store('stampCard', c); return true;
  }
  onCheckIn = function (st) { baseOnCheckIn(st); addToday(); };
  // a save that already checked in today before this card existed still gets today's stamp
  if (S.days && S.days.includes(dateStr())) addToday();
  // today's stamp lands with the hanko once, the first time the card is seen today
  const owesInk = () => { const c = get(); return c.last === dateStr() && c.inked !== dateStr(); };
  function slots(c, animate) {
    let h = '';
    for (let i = 1; i <= N; i++) {
      const got = i <= c.n, now = animate && i === c.n && c.last === dateStr();
      h += `<div class="stamp sc-slot ${got ? 'got' : ''} ${got && !now ? 'inked' : ''} ${now ? 'today' : ''} ${i === N ? 'sc-prize' : ''}"><small>${i === N ? '★' : i}</small><i>${got && !now ? hankoSeal() : i === N ? '<em class="sc-gem" aria-hidden="true"></em>' : ''}</i></div>`;
    }
    return h;
  }
  // ci = the check-in result (a new day), or null to only look at the card
  function show(ci) {
    return new Promise(res => {
      const el = $('daily'), c = get(), card = el.querySelector('.r-card');
      el.classList.add('sc-card'); el.classList.toggle('sc-view', !ci);
      $('dayTitle').textContent = 'Login stamp card';
      const ink = owesInk();
      $('dayStamps').innerHTML = slots(c, ink);
      $('dayStreak').textContent = ci ? `${ci.streak}-day streak` : `${streakNow()}-day streak`;
      $('dayReward').textContent = ci ? `+${fmtYen(ci.reward)}` : `${c.n}/${N} stamps`;
      const left = N - c.n;
      $('dayExtra').textContent = c.paidNow && c.last === dateStr()
        ? `Card complete! +${CRYSTAL.stampShards} crystal shard. A fresh card starts tomorrow~`
        : left <= 0 ? 'Card full! A fresh card starts with your next login~'
        : `${left} more login${left > 1 ? 's' : ''} to fill the card and earn a crystal shard`;
      if (ci && ci.milestone) $('dayExtra').textContent += ` · ${ci.milestone.d}-day bonus: +${fmtYen(ci.milestone.yen)}`;
      if (ci && load('loginTixDay', '') === dateStr()) $('dayExtra').textContent += ' · +1 free pull ticket';
      $('dayGo').textContent = ci ? 'Collect' : 'Close';
      el.classList.remove('hidden');
      if (ink) { // the hanko waits until no loading screen covers the card, so it is never stamped out of sight
        const covered = () => { const sl = $('sceneLoad'), ld = $('loading'); return (sl && !sl.classList.contains('hidden')) || (ld && !ld.classList.contains('gone') && !ld.classList.contains('hidden')) || document.hidden; };
        const go = () => { if (el.classList.contains('hidden')) return; if (covered()) return setTimeout(go, 200);
          const c2 = get(); c2.inked = dateStr(); store('stampCard', c2);
          setTimeout(() => { const t = el.querySelector('.stamp.today i'); if (t) hankoOn(t, card, 92); }, 650); };
        go(); }
      const esc = (e) => { if (e.key === 'Escape' && !el.classList.contains('hidden')) $('dayGo').click(); }; // review fix: Esc closes the stamp card
      addEventListener('keydown', esc);
      $('dayGo').onclick = () => { removeEventListener('keydown', esc); sfx(ci ? 'coin' : 'click'); el.classList.add('hidden'); res(); };
    });
  }
  return { show, get, owesInk };
})();
showDaily = (ci) => STAMP.show(ci);
openCalendar = () => { sfx('click'); if (!$('daily').classList.contains('hidden')) return; STAMP.show(null); };
$('streakChip').onclick = openCalendar;
$('btnCalendar').onclick = openCalendar;
setTimeout(function inkLater() {
  if (!STAMP.owesInk()) return;
  const busy = S.mode !== 'idle' || !$('daily').classList.contains('hidden') || document.querySelector('.modal:not(.hidden), .drawer:not(.hidden), #title:not(.hidden), #sceneLoad:not(.hidden)');
  if (busy) return setTimeout(inkLater, 2500);
  STAMP.show(null);
}, 3000);

// ---------------------------------------------------------------- 2. pull screen: the room you're in, tinted purple, with sparks
(() => {
  const pack = $('pack'), cut = $('pkCut'); if (!pack) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sparks(host, n) {
    if (RM || host.querySelector(':scope > .px-sparks')) return;
    const w = document.createElement('div'); w.className = 'px-sparks'; w.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;--d:${(4 + Math.random() * 5).toFixed(2)}s;--t:${(-Math.random() * 9).toFixed(2)}s;--x:${(Math.random() * 60 - 30).toFixed(0)}px;--s:${(2 + Math.random() * 4).toFixed(1)}px`;
      if (i % 3 === 0) s.className = 'sq'; // a few square "pixels" among the round sparks
      w.appendChild(s);
    }
    host.insertBefore(w, host.firstChild);
  }
  function paint() {
    const src = typeof bgShown !== 'undefined' && bgShown ? bgShown : '';
    pack.style.setProperty('--locbg', src ? `url("${new URL(src, location.href).href}")` : 'none'); // absolute: a var() url resolves against the stylesheet
    pack.classList.toggle('loc-bg', !!src);
  }
  sparks(pack, 36); if (cut) sparks(cut, 28);
  new MutationObserver(() => { if (!pack.classList.contains('hidden')) paint(); }).observe(pack, { attributes: true, attributeFilter: ['class'] });
})();

// ---------------------------------------------------------------- 4. tap a currency: how to get more (owner, Dec 15)
const EARN = (() => {
  const WAYS = {
    yen: { title: 'Yen', lines: () => [
      'Answer questions right in lessons, quizzes and study paths (more for fast answers)',
      'Finish a lesson or quiz for the first time (¥150 to ¥250)',
      `Log in each day (¥100 to ¥300, more as your streak grows)`,
      'Claim daily missions and weekly quests',
      `Pull a duplicate outfit (¥${DUPE_REFUND} back each)`
    ], acts: [{ label: 'Open the shop', go: () => openShop('gifts') }] },
    crystal: { title: 'Crystals and shards', lines: () => [
      `${CRYSTAL.perCrystal} shards make 1 crystal, and 1 crystal is a free 3-pull on any banner`,
      'Clear a study path with 100% right answers (1 shard per path)',
      `Ace a lesson's final quiz at 100% (1 shard each, up to ${CRYSTAL.aceCap})`,
      'Level up your bond with each girl (10 shards per girl in all)',
      `Fill the 7-stamp login card (${CRYSTAL.stampShards} shard)`,
      `Trade yen: ${fmtYen(CRYSTAL.yenPerShard)} a shard, ${CRYSTAL.exCap} a week`
    ], head: () => `You have ${CRY.gems} crystal${CRY.gems === 1 ? '' : 's'} and ${CRY.count}/${CRYSTAL.perCrystal} shards`,
      acts: [{ label: 'Use or trade', go: () => CRY.menu() }] },
    tix: { title: 'Pull tickets', lines: () => [
      'Reach a new bond level with a girl',
      `Keep your login streak going (a ticket every ${LOGIN_TICKET_EVERY}th day)`,
      'Finish weekly quests (and the weekly bonus)',
      `Collect ${SHARDS_PER_TICKET} duplicate shards from repeat outfits`,
      'Story moments give one now and then'
    ], head: () => `You have ${S.tickets || 0} ticket${S.tickets === 1 ? '' : 's'}. Each is one free pull` }
  };
  let pop = null;
  function close() { if (pop) { pop.remove(); pop = null; document.removeEventListener('pointerdown', outside, true); } }
  function outside(e) { if (pop && !pop.contains(e.target)) close(); }
  function show(kind, anchor) {
    close(); const w = WAYS[kind]; sfx('click');
    pop = document.createElement('div'); pop.className = 'earn-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `How to get ${w.title}`);
    pop.innerHTML = `<b class="ep-t">How to get ${esc(w.title.toLowerCase())}</b>${w.head ? `<p class="ep-h">${esc(w.head())}</p>` : ''}<ul>${w.lines().map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="ep-a">${(w.acts || []).map((a, i) => `<button type="button" class="btn-primary" data-i="${i}">${esc(a.label)}</button>`).join('')}<button type="button" class="ep-x">Close</button></div>`;
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth;
    pop.style.top = `${Math.round(r.bottom + 8)}px`; pop.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)))}px`;
    pop.querySelector('.ep-x').onclick = close;
    pop.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const a = w.acts[+b.dataset.i]; close(); a.go(); });
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  }
  $('yenChip').onclick = (e) => show('yen', e.currentTarget);
  const hook = () => { const c = $('crystalChip'); if (c && !c.dataset.earn) { c.dataset.earn = 1; c.onclick = (e) => show('crystal', e.currentTarget); } };
  hook(); setTimeout(hook, 50); addEventListener('ssl:store', hook);
  const tix = $('shopTix'); if (tix) { tix.style.cursor = 'pointer'; tix.setAttribute('role', 'button'); tix.tabIndex = 0; tix.onclick = (e) => show('tix', e.currentTarget); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { show, close };
})();
