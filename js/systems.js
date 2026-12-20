/* Senpai Study Lounge — bond, level-ups, yen & shop, wardrobe & scene, streak calendar, events. */
'use strict';

// ---------------------------------------------------------------- HUD
function renderHud() {
  const b = bond(), t = tierOf(b), T = BOND_TIERS[t], N = BOND_TIERS[t + 1];
  document.documentElement.style.setProperty('--tc', T.color);
  $('bcLevel').textContent = t; $('bcName').textContent = T.name;
  $('bcFill').style.width = N ? Math.round(100 * (b - T.at) / (N.at - T.at)) + '%' : '100%';
  $('bcSub').textContent = N ? `${b - T.at} / ${N.at - T.at} to ${N.name}` : `${b} bond · max level`;
  $('yenCount').textContent = fmtYen(S.yen).slice(1); // the gold coin already shows ¥
  const sn = streakNow(); $('streakCount').textContent = sn; $('streakCount').nextElementSibling.textContent = sn === 1 ? 'day' : 'days';
  try { renderMissionDot(); } catch (e) {} // features.js; the first HUD draw at boot runs before that file loads
}

// ---------------------------------------------------------------- rewards
function addYen(n) {
  if (!n) return; S.yen = Math.max(0, S.yen + n); save.yen(); renderHud();
  if (n > 0) { floatText(`+${fmtYen(n)}`, $('yenChip')); bumpChip('yenChip'); sfx('coin'); if (typeof SESS !== 'undefined') SESS.yen += n; }
}
function addXp(n) { S.xp += n; store('xp', S.xp); }
function addBond(n, announce = true) {
  const before = tierOf(); S.bond[S.tutor] = Math.max(0, bond() + n); save.bond();
  const after = tierOf(); renderHud();
  if (n > 0) { SESS.bond += n; if (announce) floatText(`+${n} bond`, $('bondCard')); if (n >= 3) { heartsUp(Math.min(8, 2 + Math.round(n / 3))); sfx('heart'); } }
  for (let t = before + 1; t <= after; t++) pendingTiers.push(t);
  if (after > before && typeof CRY !== 'undefined') CRY.bondCheck(); // bond level-up shards (extras.js)
}

function playLevelUp(then) {
  const t = pendingTiers.shift(); if (t == null) return then();
  stopSpeech(); hideChoices();
  const T = BOND_TIERS[t];
  const el = $('levelUp'); el.style.setProperty('--tc', T.color);
  $('luLevel').textContent = t; $('luTitle').textContent = T.name; $('luBlurb').textContent = T.blurb;
  $('luUnlocks').innerHTML = (TIER_UNLOCKS[t] || []).concat(t > 0 ? ['Gacha ticket ×1', 'A new photo from her for your scrapbook'].concat(typeof CRYSTAL !== 'undefined' && CRYSTAL.bond[t] ? [`${CRYSTAL.bond[t]} crystal shard${CRYSTAL.bond[t] > 1 ? 's' : ''}`] : []) : []).map(u => `<li>${esc(u)}</li>`).join('');
  const burst = el.querySelector('.lu-burst'); burst.innerHTML = '';
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = 160 + Math.random() * 320; const h = document.createElement('i'); h.style.setProperty('--dx', Math.cos(a) * d + 'px'); h.style.setProperty('--dy', Math.sin(a) * d + 'px'); h.style.setProperty('--s', (.6 + Math.random() * 1.2).toFixed(2)); h.style.animationDelay = (Math.random() * .3) + 's'; burst.appendChild(h); }
  $('luFrom').textContent = Math.max(0, t - 1);
  el.className = 'intro'; sfx('charge'); squash();
  let skipped = false; const skip = () => { skipped = true; };
  el.addEventListener('click', skip, { once: true });
  (async () => {
    for (let i = 0; i < 13 && !skipped; i++) await sleep(100);
    $('luFrom').textContent = t; el.classList.add('pop'); sfx('levelup'); heartsUp(8);
    for (let i = 0; i < 9 && !skipped; i++) await sleep(100);
    el.classList.add('slam'); sfx('stamp');
    for (let i = 0; i < 9 && !skipped; i++) await sleep(100);
    el.removeEventListener('click', skip); el.classList.add('card');
  })();
  setExpr('blush'); shy();
  $('luGo').onclick = () => {
    if (el.classList.contains('hidden')) return; // double-click would run rewards twice
    el.classList.add('hidden');
    shy();
    const after = () => {
      const o = isAoi() && OUTFITS.find(x => x.tier === t && !S.owned.includes(x.id));
      const sc = isAoi() && STORY_SCENES[t] && !S.scenesSeen.includes(t);
      const next = () => pendingTiers.length ? playLevelUp(then) : then();
      if (sc) return playStoryScene(t, () => o ? outfitHint(o, next) : next());
      if (o) return outfitHint(o, next);
      next();
    };
    showLine(LEVEL_UP_LINES[t] || L('gift'), { expr: 'blush', onNext: () => typeof levelRewards === 'function' ? levelRewards(t, after) : after() });
  };
}

function outfitHint(o, then) {
  if (!S.hintsGiven.includes(o.id)) { S.hintsGiven.push(o.id); store('outfitHints', S.hintsGiven); }
  showLine(o.hint, { expr: 'wink' });
  showChoices([
    { tag: '♡', label: `See it in the shop (${fmtYen(o.price)})`, onClick: () => { hideChoices(); openShop('outfits'); then(); } },
    { tag: '›', label: 'Maybe later', onClick: () => { hideChoices(); showLine("Hmph. It'll be waiting for you~", { expr: 'pout', onNext: then }); } }
  ]);
}

function playStoryScene(t, then) {
  if (!isAoi()) return then();
  const sc = STORY_SCENES[t]; S.scenesSeen.push(t); store('storyScenes', S.scenesSeen);
  const prev = { location: S.location, mode: S.timeMode }, boardOn = !$('board').classList.contains('hidden');
  loadScene(() => { board.hide(); S.location = 'classroom'; S.timeMode = sc.time; renderScene(true); }, [BACKGROUNDS.classroom[sc.time]]).then(() => {
    toast(`Special scene · ${sc.title}`, 3200);
    const finish = () => {
      addBond(15, false); heartsUp(8);
      loadScene(() => { S.location = prev.location; S.timeMode = prev.mode; renderScene(true); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } }).then(then);
    };
    playScript(sc.lines, () => {
      if (!sc.choice) return finish();
      showChoices(sc.choice.map(c => ({ tag: '♡', label: c.label, onClick: () => { hideChoices(); shy(); heartsUp(6); sfx('heart'); playScript(c.lines, finish); } })));
    });
  });
}

// what happens after a lesson, quiz or flashcard round
function afterReward(then) {
  if (pendingTiers.length) return playLevelUp(() => afterReward(then));
  if (beachEligible()) return offerBeach(then);
  if (typeof stormEligible === 'function' && stormEligible()) return offerStorm(then); // the storm night lives in story.js
  then();
}

// ---------------------------------------------------------------- bond panel
function openBond() {
  const b = bond(), t = tierOf(b), T = BOND_TIERS[t], N = BOND_TIERS[t + 1];
  $('bondTop').style.setProperty('--tc', T.color);
  $('bondTop').innerHTML = `<div class="bt-heart"><svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 29S1 19.6 1 9.6C1 4.8 4.8 1 9.4 1c2.8 0 5.2 1.4 6.6 3.6C17.4 2.4 19.8 1 22.6 1 27.2 1 31 4.8 31 9.6 31 19.6 16 29 16 29z"/></svg><b>${t}</b></div>
    <div><div class="bt-name">${esc(T.name)}</div><div class="bt-blurb">${esc(T.blurb)}</div>
    <div class="bt-bar"><i style="width:${N ? Math.round(100 * (b - T.at) / (N.at - T.at)) : 100}%"></i></div>
    <div class="bt-num"><span>${b} bond</span><span>${N ? `${N.at - b} more to ${esc(N.name)}` : 'Max level reached'}</span></div></div>`;
  $('bondTrack').innerHTML = BOND_TIERS.map((x, i) => `<div class="tier ${i === t ? 'now' : i > t ? 'locked' : ''}" style="--tc:${x.color}">
    <h4><span class="lv">${i}</span>${esc(x.name)}</h4><div class="at">${x.at} bond<span class="state" style="color:${i <= t ? x.color : 'var(--mute)'}">${i < t ? '· Unlocked' : i === t ? '· You are here' : ''}</span></div>
    <ul>${(TIER_UNLOCKS[i] || []).map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>`).join('');
  const acc = S.stats.answered ? Math.round(100 * S.stats.correct / S.stats.answered) : 0;
  const stats = [[S.days.length, `day${S.days.length === 1 ? '' : 's'} together`], [streakNow(), 'day streak'], [S.stats.lessons, 'lessons finished'], [`${acc}%`, `of ${S.stats.answered} answer${S.stats.answered === 1 ? '' : 's'} right`], [S.stats.gifts, 'gifts given'], [S.stats.swimPulls || 0, 'swimsuit pulls'], [S.stats.nightPulls || 0, 'nightwear pulls'], [`${S.swims.length}/10`, 'swimsuits seen'], [`${S.owned.length}/${OUTFITS.length}`, 'outfits owned']];
  $('bondStats').innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
  if (typeof onOpenBond === 'function') onOpenBond(t);
  openModal('bondModal'); aside('bond');
}

// ---------------------------------------------------------------- shop
const GIFT_ICONS = {
  milk: '<path d="M22 14h20l-2 8v30a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V22z"/><path d="M24 30h16"/><circle cx="32" cy="42" r="5"/>',
  bread: '<ellipse cx="32" cy="34" rx="22" ry="14"/><path d="M18 30l8 8M26 26l12 12M36 24l10 10M22 40l20-16"/>',
  pen: '<path d="M18 46l26-26 6 6-26 26-8 2z"/><path d="M40 24l6 6"/>',
  ribbon: '<path d="M32 30c-8-10-20-10-20-2s12 8 20 2zm0 0c8-10 20-10 20-2s-12 8-20 2z"/><path d="M30 32l-8 20M34 32l8 20"/>',
  cat: '<path d="M18 50V26l6-10 6 8h4l6-8 6 10v24z"/><circle cx="26" cy="34" r="2"/><circle cx="38" cy="34" r="2"/><path d="M29 41c2 2 4 2 6 0"/>',
  book: '<path d="M12 18h16a4 4 0 0 1 4 4v28a3 3 0 0 0-3-3H12zM52 18H36a4 4 0 0 0-4 4v28a3 3 0 0 1 3-3h17z"/>',
  flower: '<circle cx="32" cy="30" r="5"/><path d="M32 25c-4-10 4-12 0 0zM37 30c10-4 12 4 0 0zM32 35c4 10-4 12 0 0zM27 30c-10 4-12-4 0 0z"/><path d="M32 35v18"/>',
  letter: '<rect x="12" y="20" width="40" height="28" rx="3"/><path d="M12 22l20 14 20-14"/><path d="M32 44s-6-3-6-6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 3-6 6-6 6z"/>',
  star: '<path d="M32 12l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/>',
  cup: '<path d="M18 22h24v22a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z"/><path d="M42 28h4a6 6 0 0 1 0 12h-4"/><path d="M24 10c0 4 4 4 4 8M32 10c0 4 4 4 4 8"/>',
  choco: '<rect x="12" y="22" width="40" height="28" rx="5"/><path d="M12 32h40M26 22v28M38 22v28"/><path d="M24 22c0-6 16-6 16 0"/>',
  heart: '<path d="M32 50S14 39 14 27a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z"/><path d="M20 12c6 6 18 6 24 0"/>'
};
let shopTab = 'gifts';
function openShop(tab = shopTab) { shopTab = tab; renderShop(); openModal('shopModal'); aside('shop'); }
// the sticker outline (SVG feMorphology on the full-size character) re-rasters every idle frame (6 -> 53 fps headless without it); the shop and pack screens cover the scene, so drop it while either is open
{ let was = false; const els = ['shopModal', 'pack'].map($), b = document.body.classList;
  const sync = () => { const open = els.some(e => !e.classList.contains('hidden'));
    if (open && b.contains('sticker')) { was = true; b.remove('sticker'); } else if (!open && was) { was = false; if (load('stickerOutline', true)) b.add('sticker'); } };
  els.forEach(e => new MutationObserver(sync).observe(e, { attributes: true, attributeFilter: ['class'] })); }
const YEN = (n) => `<span class="price"><span class="coin sm" aria-hidden="true">¥</span>${Math.round(n).toLocaleString('en-US')}</span>`;
function renderShop() {
  const vOpen = typeof nightPool !== 'function' || nightPool('valentine').length > 0; // Valentine tab disappears when the banner has ended
  document.querySelector('[data-shop="val"]').style.display = vOpen ? '' : 'none'; if (!vOpen && shopTab === 'val') shopTab = 'gifts';
  // the nightwear tab and the ticket buttons come from story.js, which loads later
  if ((shopTab === 'night' || shopTab === 'val') && typeof renderNightShop === 'function') renderNightShop(shopTab === 'val' ? 'valentine' : undefined);
  else renderMainShop();
  if (typeof addTicketButtons === 'function') addTicketButtons();
}
function renderMainShop() {
  $('shopYen').textContent = fmtYen(S.yen);
  document.querySelectorAll('[data-shop]').forEach(b => b.classList.toggle('on', b.dataset.shop === shopTab));
  const t = tierOf(); let html = '';
  if (shopTab === 'gifts') {
    const R = giftRates(t), N = BOND_TIERS[t + 1];
    const feat = GIFTS.filter(g => g.rar === 'SSR').map(g => `<i class="gb-gift ${g.tier > t ? 'off' : ''}"><svg viewBox="0 0 64 64">${giftIcon(g)}</svg></i>`).join('');
    html = `<div class="gacha-banner gift art" style="background-image:url(banners/gift.webp)"><div class="gb-art gifts">${feat}</div>
      <div class="gb-bar" title="${esc(`Lv ${t} rates: SSR ${R.SSR}% · SR ${R.SR}% · R ${100 - R.SSR - R.SR}%. ${N ? `Rates rise at Lv ${t + 1}.` : 'Best rates unlocked.'} 10-pull guarantees an SR or better.`)}"><b>Gift Gacha</b>
      <div class="gb-btns"><button type="button" class="btn-primary" data-gpull="1" ${S.yen < GIFT_PULL ? 'disabled' : ''}>×1 ${YEN(GIFT_PULL)}</button>
      <button type="button" class="btn-primary" data-gpull="10" ${S.yen < GIFT_PULL10 ? 'disabled' : ''}>×10 ${YEN(GIFT_PULL10)}</button></div></div></div>`;
    const inv = GIFTS.filter(g => S.giftInv[g.id] > 0);
    html += `<h3 class="grid-h">Your gifts <span>${inv.length ? 'Tap Give to hand one to her' : 'Empty. Pull the gacha to win some gifts'}</span></h3>`;
    html += inv.map(g => `<div class="item rare r-${g.rar}"><div class="art"><svg viewBox="0 0 64 64">${giftIcon(g)}</svg><span class="rar-chip r-${g.rar}">${g.rar}</span><span class="badge">×${S.giftInv[g.id]}</span></div>
      <b>${esc(g.name)}</b><span class="meta">+${giftBond(g)} bond</span><button type="button" class="btn-primary sm" data-give="${g.id}">Give</button></div>`).join('');
    html += `<h3 class="grid-h">Collection <span>${GIFTS.filter(g => giftSeen(g.id)).length} / ${GIFTS.length}</span></h3>`;
    html += GIFTS.map(g => {
      const seen = giftSeen(g.id), locked = g.tier > t, n = S.giftsBy[g.id] || 0;
      return `<div class="item rare r-${g.rar} ${locked ? 'locked' : ''}"><div class="art ${seen ? '' : 'unseen'}"><svg viewBox="0 0 64 64">${giftIcon(g)}</svg><span class="rar-chip r-${g.rar}">${g.rar}</span></div>
        <b>${seen ? esc(g.name) : '???'}</b><span class="meta ${locked ? 'lock' : ''}">${locked ? `In the pool at Lv ${g.tier} · ${esc(BOND_TIERS[g.tier].name)}` : n ? `Given ×${n}` : seen ? 'Not given yet' : 'In the pool'}</span></div>`;
    }).join('');
  } else if (shopTab === 'outfits') {
    html = OUTFITS.filter(o => o.tier > 0).map(o => {
      const own = S.owned.includes(o.id), locked = o.tier > t;
      return `<div class="item ${locked ? 'locked' : ''}"><div class="art tall"><img src="${o.sprite}" alt="" loading="lazy" decoding="async" style="${locked ? 'filter:brightness(0) opacity(.35)' : ''}"></div>
        <b>${esc(o.name)}</b>${locked ? `<span class="meta lock">Lv ${o.tier} · ${esc(BOND_TIERS[o.tier].name)}</span>` : own ? `<button type="button" class="btn sm" data-wear="${o.id}">${S.outfit === o.id ? 'Wearing' : 'Wear'}</button>` : `<button type="button" class="btn-primary sm" data-buy-outfit="${o.id}" ${S.yen < o.price ? 'disabled' : ''}>${YEN(o.price)}</button>`}</div>`;
    }).join('');
  } else {
    const kind = 'beach';
    {
      // Rin's banner: only items with art are listed; her collection uses her own owned list and equipped look
      // the grid below lists only the current girl's items; the banner pulls from all three
      const rin = !isAoi(), B = bannerMonth(), sw = B[kind], pool = swimPool(kind);
      const all = catalogOf(kind), cat = pool.filter(x => ownerOf(x.id) === S.tutor);
      const owned = ownedOf(kind), worn = isMio() ? S.mioOutfit : rin ? S.rinOutfit : S.outfit, rarOf = (id) => sw.pool[id];
      const feat = sw.feature.filter(id => all.some(x => x.id === id));
      const bg = `background-image:url(${sw.img})`;
      // an empty pool is a locked "Coming soon" card; the seasonal banner has no pull wiring yet, so it always shows locked
      html = (pool.length
        ? `<div class="gacha-banner art" style="${bg}"><div class="gb-art">${feat.map(id => `<img src="${all.find(x => x.id === id).sprite}" alt="" loading="lazy" decoding="async">`).join('')}</div>
        <span class="gb-timer fixed">${bannerEndsIn(sw)}</span><div class="gb-bar" title="UR 2% · SSR 8% · SR 30% · R 60%. The 3-pull guarantees an SR or better. Duplicates refund ${fmtYen(DUPE_REFUND)}."><b>${esc(sw.title)}</b><small class="pity">UR pity ${S.pity[kind]}</small>${typeof polaChip === 'function' ? polaChip(kind) : ''}
        <div class="gb-btns"><button type="button" class="btn-primary" data-gacha="1" ${S.yen < GACHA_PRICE ? 'disabled' : ''}>×1 ${YEN(GACHA_PRICE)}</button>
        <button type="button" class="btn-primary" data-gacha="3" ${S.yen < SWIM_PULL3 ? 'disabled' : ''}>×3 ${YEN(SWIM_PULL3)}</button></div></div></div>`
        : `<div class="gacha-banner locked"><b>${esc(sw.title)}</b><p>Not open this month.</p></div>`)
        + cat.map(x => {
          const own = owned.includes(x.id), rar = rarOf(x.id), lk = own && wearLock(x.id);
          return `<div class="item rare r-${rar} ${lk ? 'locked-wear' : ''}"><div class="art tall"><img src="${x.sprite}" alt="" loading="lazy" decoding="async" style="${own ? '' : 'filter:brightness(0) opacity(.35)'}"><span class="rar-chip r-${rar}">${rar}</span></div><b>${own ? esc(x.name) : '???'}</b>
          ${lk ? wearLockBadge(x.id) : own ? `<button type="button" class="btn sm" data-wear="${x.id}">${worn === x.id ? 'Wearing' : (!rin && S.location !== 'beach') ? 'Beach only' : 'Wear'}</button>` : '<span class="meta">Not pulled yet</span>'}</div>`;
        }).join('');
    }
  }
  if (!isAoi() && shopTab === 'outfits') html = `<div class="gacha-banner locked"><b>Shop outfits are Aoi's</b><p>Rin's looks are in the wardrobe. Gifts and her swimsuit and nightwear gachas work for all three.</p><button type="button" class="btn sm" data-go-wardrobe>Open Rin's wardrobe</button></div>`;
  if (isMio() && shopTab === 'outfits') html = `<div class="gacha-banner locked"><b>Shop outfits are Aoi's</b><p>Momo's looks come from the Beach and Nightwear gachas.</p><button type="button" class="btn sm" data-go-wardrobe>Open Momo's wardrobe</button></div>`;
  $('shopGrid').innerHTML = html;
  bannerTimers();
  const go = $('shopGrid').querySelector('[data-go-wardrobe]'); if (go) go.onclick = () => document.querySelector('[data-act=wardrobe]').click();
}
// giving the same gift again is still sweet, just less so
function giftBond(g) { return Math.max(Math.ceil(g.bond * .4), Math.round(g.bond * (1 - .12 * (S.giftsBy[g.id] || 0)))); }
function giveGift(id) {
  const g = GIFTS.find(x => x.id === id); if (!g || !(S.giftInv[id] > 0)) return;
  const amt = giftBond(g);
  S.giftInv[id]--; if (!S.giftInv[id]) delete S.giftInv[id]; store('giftInv', S.giftInv);
  const first = !S.giftsBy[id]; S.giftsBy[id] = (S.giftsBy[id] || 0) + 1; store('giftsBy', S.giftsBy);
  S.stats.gifts++; save.stats();
  closeModals(); stopSpeech();
  const resume = onNextFn;
  emote('heart'); shy(); addBond(amt);
  if (g.rar === 'SSR') heartsUp(8);
  showLine(first && isAoi() ? g.line : L('gift'), { expr: 'blush', onNext: resume || null });
}
function buyOutfit(id) {
  const o = OUTFITS.find(x => x.id === id); if (!o || S.yen < o.price || S.owned.includes(id)) return;
  addYen(-o.price); S.owned.push(id); save.owned();
  closeModals(); wearOutfit(id, o.reveal);
  addBond(12);
}

// ---------------------------------------------------------------- outfit & scene
const isSwim = (id) => /^swim-/.test(id || '');
function landOutfit() { const o = load('landOutfit', OUTFITS[0].id); return isSwim(o) ? OUTFITS[0].id : o; }
function wearRin(id, line) {
  if (S.rinOutfit === id || (id !== 'rin-base' && !S.rinOwned.includes(id) && !S.rinNights.includes(id))) return;
  const resume = onNextFn, from = S.rinOutfit;
  S.rinOutfit = id; store('rinOutfit', id); renderWardrobe();
  changingRoom(from, () => { shy(); heartsUp(3); setExpr('blush'); showLine(line || (typeof outfitReaction === 'function' && outfitReaction(id)) || L('outfit'), { expr: 'blush', onNext: resume || null }); });
}
function wearOutfit(id, line) {
  const lk = wearLock(id); if (lk) return refuseWear(lk);
  if (isMio()) { if (S.mioOutfit === id || (id !== 'mio-base' && !S.mioOwned.includes(id))) return; const from = S.mioOutfit, resume = onNextFn; S.mioOutfit = id; store('mioOutfit', id); renderWardrobe(); return changingRoom(from, () => { shy(); heartsUp(3); setExpr('blush'); showLine(line || (typeof outfitReaction === 'function' && outfitReaction(id)) || L('outfit'), { expr: 'blush', onNext: resume || null }); }); }
  if (!isAoi()) return wearRin(id, line);
  if (S.outfit === id) return;
  // swimsuits are beach-only
  if (isSwim(id) && S.location !== 'beach') {
    closeModals(); setExpr('pout'); shy();
    if (line) { store('pendingSwim', id); return showLine(SWIM_SAVE, { expr: 'wink', onNext: onNextFn || null }); }
    return showLine(pick(SWIM_DENY), { expr: 'pout', onNext: onNextFn || null });
  }
  if (!isSwim(id)) store('landOutfit', id);
  const resume = onNextFn;
  const from = S.outfit;
  S.outfit = id; save.outfit(); renderWardrobe();
  changingRoom(from, () => { shy(); heartsUp(3); setExpr('blush'); showLine(line || (typeof outfitReaction === 'function' && outfitReaction(id)) || L('outfit'), { expr: 'blush', onNext: resume || null }); });
}
function renderWardrobe() {
  if (!isAoi()) {
    const mine = isMio() ? [{ id: 'mio-base', name: 'Library look', sprite: TUTORS.mio.sprite }, ...[...MIO_SWIMSUITS, ...MIO_NIGHTWEAR, ...MIO_VAL, ...MIO_MAJOR].filter(x => S.mioOwned.includes(x.id))] : [{ id: 'rin-base', name: 'Lab look', sprite: TUTORS.rin.sprite }, ...[...RIN_WEAR, ...RIN_MAJOR].filter(x => S.rinOwned.includes(x.id) || S.rinNights.includes(x.id))];
    $('wardrobeList').innerHTML = mine.map(o => `<button type="button" class="tile ${(isMio() ? S.mioOutfit : S.rinOutfit) === o.id ? 'on' : ''} ${wearLock(o.id) ? 'locked-wear' : ''}" data-wear="${o.id}"><img src="${o.sprite}" alt="" loading="lazy">${esc(o.name)}${wearLock(o.id) ? wearLockBadge(o.id) : ''}</button>`).join('');
    $('locationList').innerHTML = LOCATIONS.map(l => `<button type="button" class="${S.location === l.id ? 'on' : ''}" data-loc="${l.id}" ${(l.needsEvent && !placeSeen(l.id)) || l.soon ? 'disabled' : ''}><span>${esc(l.name)}</span><small>${l.soon ? 'Not open yet' : l.needsEvent && !placeSeen(l.id) ? (l.id === 'beach' ? 'Unlocks with the beach episode' : 'Unlocks with the storm night') : ''}</small></button>`).join('');
    $('timeList').innerHTML = [['auto', 'Real time'], ['morning', 'Morning'], ['sunset', 'Sunset'], ['night', 'Night']].map(([k, n]) => `<button type="button" class="${S.timeMode === k ? 'on' : ''}" data-time="${k}">${n}</button>`).join('');
    return;
  }
  const items = OUTFITS.filter(o => S.owned.includes(o.id)).concat(MAJOR_OUTFITS.filter(o => S.owned.includes(o.id)), SWIMSUITS.filter(s => S.swims.includes(s.id)));
  const lockedOut = OUTFITS.filter(o => !S.owned.includes(o.id));
  $('wardrobeList').innerHTML = items.map(o => `<button type="button" class="tile ${S.outfit === o.id ? 'on' : ''} ${wearLock(o.id) ? 'locked-wear' : ''}" data-wear="${o.id}"><img src="${o.sprite || EXPRESSIONS.smug}" alt="" loading="lazy">${esc(o.name)}${wearLock(o.id) ? wearLockBadge(o.id) : isSwim(o.id) && S.location !== 'beach' ? '<span class="lock">Beach only</span>' : ''}</button>`).join('')
    + lockedOut.map(o => `<button type="button" class="tile locked" data-shop-tab="outfits"><img src="${o.sprite}" alt="" loading="lazy" style="filter:brightness(0) opacity(.5)">${esc(o.name)}<span class="lock">${o.tier > tierOf() ? `Lv ${o.tier}` : 'In the shop'}</span></button>`).join('')
    + (typeof nightWardrobeTiles === 'function' ? nightWardrobeTiles() : ''); // story.js (loads later)
  $('locationList').innerHTML = LOCATIONS.map(l => {
    const locked = l.needsEvent && !placeSeen(l.id), off = l.soon || locked;
    return `<button type="button" class="${S.location === l.id ? 'on' : ''}" data-loc="${l.id}" ${off ? 'disabled' : ''}><span>${esc(l.name)}</span><small>${l.soon ? 'Not open yet' : locked ? (l.id === 'beach' ? 'Unlocks with the beach episode' : 'Unlocks with the storm night') : S.location === l.id ? 'Here now' : ''}</small></button>`;
  }).join('');
  $('timeList').innerHTML = [['auto', 'Real time'], ['morning', 'Morning'], ['sunset', 'Sunset'], ['night', 'Night']].map(([k, n]) => `<button type="button" class="${S.timeMode === k ? 'on' : ''}" data-time="${k}">${n}</button>`).join('');
}
function openScene(focus) { renderWardrobe(); closeModals(); $('sceneDrawer').classList.remove('hidden'); aside(focus === 'wardrobe' ? 'wardrobe' : 'scene'); }
function setLocation(id) {
  if (S.location === id) return; closeModals();
  const offBeach = id !== 'beach' && isSwim(S.outfit);
  loadScene(() => { S.location = id; store('location', id); if (offBeach) { S.outfit = landOutfit(); save.outfit(); renderSprite(); } renderScene(); renderWardrobe(); }, [(BACKGROUNDS[id] || {})[sceneTime()]]).then(() => {
    if (offBeach) return showLine(SWIM_OFF, { expr: 'wink' });
    const pend = load('pendingSwim', null);
    if (id === 'beach' && pend && S.swims.includes(pend)) { store('pendingSwim', null); const sw = SWIMSUITS.find(x => x.id === pend); setTimeout(() => wearOutfit(pend, sw && sw.reveal), 300); }
  });
}
// a swimsuit saved from an earlier visit never shows up off the beach
if (isSwim(S.outfit) && S.location !== 'beach') { S.outfit = landOutfit(); }
function setTimeMode(k) { S.timeMode = k; store('timeMode', k); renderScene(); renderWardrobe(); }

// ---------------------------------------------------------------- daily streak & calendar
function dateStr(d = new Date()) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: nowParts().zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p;
  } catch (e) {}
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
function streakNow() {
  if (!S.days.length) return 0;
  const today = dayNum(dateStr()), set = new Set(S.days.map(dayNum));
  let d = set.has(today) ? today : today - 1, n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}
const MILESTONES = [{ d: 3, yen: 300, bond: 10 }, { d: 7, yen: 800, bond: 25 }, { d: 14, yen: 1500, bond: 40 }, { d: 30, yen: 3000, bond: 80 }];
function runStart() { const s = streakNow(); return s ? dayNum(dateStr()) - s + 1 : 0; }
function checkIn() {
  const today = dateStr();
  if (S.days.includes(today)) return null;
  const last = S.days.length ? S.days[S.days.length - 1] : null;
  const gap = last ? dayNum(today) - dayNum(last) : 0;
  S.days.push(today); S.days.sort(); store('checkinDays', S.days);
  if (!S.stats.firstDay) { S.stats.firstDay = today; save.stats(); }
  const st = streakNow(); if (st > S.bestStreak) { S.bestStreak = st; store('bestStreak', st); }
  const reward = 100 + 20 * Math.min(st, 10);
  addYen(reward); addBond(2, false);
  let ms = null;
  const m = MILESTONES.find(x => x.d === st);
  if (m) { const key = `${runStart()}:${m.d}`; if (!S.milestones.includes(key)) { S.milestones.push(key); store('streakMilestones', S.milestones); addYen(m.yen); addBond(m.bond, false); ms = m; } }
  if (typeof onCheckIn === 'function') onCheckIn(st);
  renderHud();
  return { first: !last, gap, streak: st, reward, milestone: ms };
}
let calOffset = 0;
function openCalendar() {
  calOffset = 0; renderCalendar(); openModal('calModal'); aside('calendar');
  const today = dateStr();
  if (S.days.includes(today) && load('calStamped', '') !== today) {
    store('calStamped', today);
    setTimeout(() => { const cell = $('calGrid').querySelector('.day.today'); if (cell) hankoOn(cell, $('calModal').querySelector('.sheet')).then(() => aside(pick(["There. Another day with me, officially stamped~", "Stamped! Don't you dare leave a gap in my calendar~"]))); }, 450);
  }
}
function renderCalendar() {
  const now = new Date(); const base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const y = base.getFullYear(), m = base.getMonth(), first = base.getDay(), dim = new Date(y, m + 1, 0).getDate();
  $('calMonth').textContent = base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const set = new Set(S.days), today = dateStr();
  let html = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < first; i++) html += '<div class="day blank"></div>';
  for (let d = 1; d <= dim; d++) {
    const s = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const fresh = s === today && load('calStamped', '') !== today;
    html += `<div class="day ${set.has(s) ? 'done' : ''} ${set.has(s) && !fresh ? 'inked' : ''} ${s === today ? 'today' : ''}" ${set.has(s) ? `title="Studied with ${TUTORS[S.tutor].name}"` : ''}><span>${d}</span>${set.has(s) && !fresh ? hankoSeal() : ''}</div>`;
  }
  $('calGrid').innerHTML = html;
  const st = streakNow();
  $('calStats').innerHTML = `<div class="stat"><b>${st}</b><span>day streak</span></div><div class="stat"><b>${S.bestStreak}</b><span>best streak</span></div><div class="stat"><b>${S.days.length}</b><span>days together</span></div>`;
  const rs = runStart();
  $('calRewards').innerHTML = MILESTONES.map(x => `<div class="ms ${S.milestones.includes(`${rs}:${x.d}`) ? 'got' : ''}"><b>${x.d}-day streak</b><br>+${fmtYen(x.yen)} · +${x.bond} bond</div>`).join('')
    + `<p class="muted small" style="width:100%;margin:6px 0 0">Come back tomorrow for +${fmtYen(100 + 20 * Math.min(st + 1, 10))} if you keep the streak.</p>`;
}

// ---------------------------------------------------------------- beach episode (max bond only)
function beachQs(n) {
  const L2 = S.lecture; if (!L2) return [];
  const Q = [];
  if (L2.quizzes) ['1', '2', '3'].forEach(k => (L2.quizzes[k] || []).forEach(q => Q.push(q)));
  (L2.segments || []).forEach(s => s && s.check && Q.push(s.check));
  // a saved lesson's part quizzes count too (lessons.js); typed answers don't fit the beach buttons
  if (L2.id && lxFind(L2.id)) Object.values(lxContent(L2.id).parts || {}).forEach(p => (p.quiz || []).forEach(q => q.type !== 'type' && Q.push(q)));
  return Q.filter(validQ).sort(() => Math.random() - .5).slice(0, n);
}
// a place you've been to once stays open forever
function placeSeen(id) { return id === 'beach' ? S.beachSeen : id === 'apartment' ? !!(S.stormSeen || S.rinStormSeen || S.mioStormSeen) : true; }
function beachEligible() {
  if (isRin() || isMio()) return tierOf() >= BOND_TIERS.length - 1 && beachQs(1).length && (!S[S.tutor + 'BeachSeen'] || Math.random() < 0.22);
  if (tierOf() < BOND_TIERS.length - 1 || !beachQs(1).length) return false;
  return !S.beachSeen || Math.random() < 0.22;
}
function offerBeach(then) {
  preload(BACKGROUNDS.beach.morning);
  if (!isAoi()) {
    const mio = isMio();
    showLine(mio ? `${nm()}! It's sooo hot in here… beach! Let's do the quiz at the beach! I'll even wear a swimsuit~!` : `${nm()}. The air conditioning here is useless. The beach is cooler. …I'll quiz you there. Bring sunscreen.`, { expr: mio ? 'laughing' : 'thinking' });
    return showChoices([
      { tag: '♡', label: "Let's go!", onClick: () => { hideChoices(); beachEpisode(then); } },
      { tag: '›', label: 'Not today', onClick: () => { hideChoices(); showLine(mio ? "Aww… next time for sure, okay?!" : "Fine. Your loss.", { expr: 'sad', onNext: then }); } }
    ]);
  }
  showLine(S.beachSeen ? `Ugh, it's way too hot in here, ${nm()}. Beach again? I'll bring the review questions~` : `Hey, ${nm()}… it's way too hot to study inside. What if we took this to the beach? I'll quiz you by the water. And yes, I'll be in a swimsuit~`, { expr: 'smug' });
  showChoices([
    { tag: '♡', label: "Let's go!", onClick: () => { hideChoices(); beachEpisode(then); } },
    { tag: '›', label: 'Not today', onClick: () => { hideChoices(); showLine("Not today?! Fine, stay inside with your textbook. The offer won't stay open forever~", { expr: 'pout', onNext: then }); } }
  ]);
}
function beachEpisode(then, opt = {}) {
  if (!isAoi()) return friendBeach(then, opt); // opt.pull (dev menu): Rin/Momo pull her swimsuit like Aoi does
  if (!swimPool().length) return then && then(); // no swim banner this month: skip the beach pull
  const prev = { location: S.location, timeMode: S.timeMode, outfit: S.outfit }, boardOn = !$('board').classList.contains('hidden');
  const firstTime = !S.beachSeen; S.beachSeen = true; store('beachSeen', true);
  S.mode = 'event'; sessReset();
  loadScene(() => { board.hide(); S.location = 'beach'; S.timeMode = 'morning'; renderScene(true); }, [BACKGROUNDS.beach.morning]).then(() => {
    showLine(pick(["Okay, beach time! Now… which swimsuit should I wear? I packed a bunch. You pick~ Reach into my bag. No peeking!", "I brought my whole swimsuit collection. Let fate decide what I wear today~ Go on, pull one."]), { expr: 'smug', onNext: async () => {
      const { suit, rar, isNew } = await gachaPull('Which swimsuit will she wear?');
      if (!isNew) addYen(DUPE_REFUND / 5);
      S.outfit = suit.id; renderSprite(); shy(); heartsUp(rar === 'SSR' || rar === 'UR' ? 8 : 4);
      if (isNew) setTimeout(() => toast(`New swimsuit: ${suit.name} (${S.swims.length}/10)`, 3200), 400);
      const pre = rar === 'UR' ? "A UR?! The rarest one… you really wanted to see me in this, huh~ " : rar === 'SSR' ? "An SSR?! You really wanted to see me in this one, huh~ " : rar === 'SR' ? "Ooh, good pull. " : '';
      playScript([
        { expr: 'blush', text: pre + suit.reveal },
        { expr: 'smug', text: Q.length ? "Okay, beach rules: I ask, you answer. Every right answer gets you a little closer to me~" : "No quiz today. Just sun, sand, and me~" }
      ], ask);
    } });
  });
  const Q = beachQs(3); let i = 0;
  const ask = () => {
    if (i >= Q.length) return sunset();
    const q = Q[i]; const order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    showLine(`Beach round ${i + 1}/${Q.length}: ${q.question}`, { expr: 'smug' });
    showChoices(order.map((k, n) => ({ tag: 'ABCD'[n], label: q.options[k], onClick: (btn) => {
      const all = [...$('choices').children]; all.forEach(c => c.disabled = true);
      const ok = k === +q.answerIdx; btn.classList.add(ok ? 'right' : 'wrong');
      if (!ok) all[order.indexOf(+q.answerIdx)]?.classList.add('right');
      SESS.total++; if (ok) { SESS.right++; addBond(4); addYen(80); emote('sparkle'); hop(); sfx('correct'); } else { emote('sweat'); sfx('wrong'); } if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      setTimeout(() => {
        hideChoices(); i++;
        const say = ok ? pick(["Correct! Smart AND cute in the sun~", "Right! Okay, that deserves a reward. I'll think of something~", "Perfect. You're cute when you focus."]) : pick(["Wrong~ Too busy looking at the ocean? Or at me?", "Nope! Eyes on the question, not the swimsuit.", "Mm, not quite. Let me explain before the tide comes in."]);
        playScript([{ text: say, expr: ok ? 'wink' : 'pout' }].concat(ok ? [] : [{ text: whyOf(q), expr: 'explaining' }]), ask);
      }, 650);
    } })));
  };
  const sunset = () => {
    transition(() => { S.timeMode = 'sunset'; renderScene(true); });
    setTimeout(() => playScript([
      { expr: 'blush', text: "The sun's already setting… today went by way too fast." },
      { expr: 'blush', text: `Thanks for coming with me, ${nm()}. Don't tell anyone how much fun I had, okay? This stays between us~` }
    ], async () => {
      addBond(10);
      await showResults({ kicker: 'Beach episode', title: 'A day at the beach', grade: Q.length ? gradeOf(SESS.right / Q.length) : 'S', rows: [['Beach questions', `${SESS.right} / ${Q.length}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`], ['Swimsuits', `${S.swims.length} / 10`]] });
      await loadScene(() => { S.location = prev.location; S.timeMode = prev.timeMode; S.outfit = prev.outfit; renderScene(true); renderSprite(); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
      if (firstTime) toast('The Beach and the Swimsuit Gacha are now unlocked.', 3600);
      S.mode = 'idle';
      then();
    }), 480);
  };
}
// Rin / Momo beach day: she wears one of her swimsuits (a starter one if she has none), short quiz, sunset
function friendBeach(then, opt = {}) {
  const mio = isMio(), who = S.tutor, key = who + 'Outfit', ownKey = who + 'Owned';
  const suits = (mio ? MIO_SWIMSUITS : RIN_SWIMSUITS).filter(x => ART.has(x.sprite) || mio);
  if (!suits.length) return then && then();
  SWIM_ONLY = who; const pull = !!opt.pull && swimPool('beach').length > 0; SWIM_ONLY = null; // dev: a real pull from her part of the beach banner
  let suit = pick(suits.filter(x => S[ownKey].includes(x.id)));
  if (!suit && !pull) { suit = suits[0]; S[ownKey].push(suit.id); store(ownKey, S[ownKey]); }
  const prev = { location: S.location, timeMode: S.timeMode, outfit: S[key] }, boardOn = !$('board').classList.contains('hidden');
  S[who + 'BeachSeen'] = true; store(who + 'BeachSeen', true); S.beachSeen = true; store('beachSeen', true);
  S.mode = 'event'; sessReset();
  const V = mio
    ? { hi: (s) => `Ta-daa~! ${s.name}! Do I look cute? Say I look cute!!`, rules: "Okay okay, beach quiz! Get it right and I'll… I'll think of a reward!", ok: ["Yesss! You're amazing!", "Correct~! High five!", "Wow, you got it! So cool!"], bad: ["Nooo, so close! It's okay, I'll explain!", "Ehehe, wrong~ Were you looking at the waves? Or… me?"], end: [`The sunset's so pretty… today was the best day ever, ${nm()}!`, "Let's come back again, okay? Promise!"] }
    : { hi: (s) => `${s.name}. …Stop staring. Or don't. I didn't say stop.`, rules: "Rules: I ask, you answer. Get it right and maybe I'll stay in the sun a little longer.", ok: ["Correct. …Good.", "Right. I expected nothing less.", "Correct. Don't let it go to your head."], bad: ["Wrong. Focus on the question, not my swimsuit.", "No. Listen carefully this time."], end: ["The sun's going down. …That was not terrible.", `Thank you for today, ${nm()}. Don't tell anyone I had fun.`] };
  const Q = beachQs(3); let i = 0;
  const sunset = () => {
    transition(() => { S.timeMode = 'sunset'; renderScene(true); });
    setTimeout(() => playScript(V.end.map(t => ({ expr: 'blush', text: t })), async () => {
      addBond(10);
      await showResults({ kicker: 'Beach episode', title: `A day at the beach with ${TUTORS[who].name}`, grade: Q.length ? gradeOf(SESS.right / Q.length) : 'S', rows: [['Beach questions', `${SESS.right} / ${Q.length}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]] });
      await loadScene(() => { S.location = prev.location; S.timeMode = prev.timeMode; S[key] = prev.outfit; renderScene(true); renderSprite(); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
      S.mode = 'idle'; then && then();
    }), 480);
  };
  const ask = () => {
    if (i >= Q.length) return sunset();
    const q = Q[i]; const order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    showLine(`Beach round ${i + 1}/${Q.length}: ${q.question}`, { expr: 'thinking' });
    showChoices(order.map((k, n) => ({ tag: 'ABCD'[n], label: q.options[k], onClick: (btn) => {
      const all = [...$('choices').children]; all.forEach(c => c.disabled = true);
      const ok = k === +q.answerIdx; btn.classList.add(ok ? 'right' : 'wrong');
      if (!ok) all[order.indexOf(+q.answerIdx)]?.classList.add('right');
      SESS.total++; if (ok) { SESS.right++; addBond(4); addYen(80); emote('sparkle'); hop(); sfx('correct'); } else { emote('sweat'); sfx('wrong'); } if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      setTimeout(() => { hideChoices(); i++; playScript([{ text: pick(ok ? V.ok : V.bad), expr: ok ? 'wink' : 'pout' }].concat(ok ? [] : [{ text: whyOf(q), expr: 'explaining' }]), ask); }, 650);
    } })));
  };
  const reveal = () => playScript([{ expr: 'blush', text: suit.reveal || V.hi(suit) }, { expr: 'smug', text: Q.length ? V.rules : "No quiz today. Just the beach~" }], ask);
  loadScene(() => { board.hide(); S.location = 'beach'; S.timeMode = 'morning'; if (!pull) S[key] = suit.id; renderScene(true); renderSprite(); }, [BACKGROUNDS.beach.morning]).then(() => {
    if (!pull) { shy(); heartsUp(5); return reveal(); }
    showLine(mio ? "Beach day~! I packed ALL my swimsuits… you pick! Reach in my bag, no peeking!" : "I brought a few swimsuits. …You choose. Reach into the bag. Don't look.", { expr: 'smug', onNext: async () => {
      SWIM_ONLY = who; const rolling = swimPack(1, 'Which swimsuit will she wear?', 'Put it on her!', null, 'beach'); SWIM_ONLY = null; // the roll happens before swimPack's first await
      const [r] = await rolling; countBannerPulls('beach', [r.rar]); if (!r.isNew) addYen(DUPE_REFUND / 5);
      suit = r.suit; S[key] = suit.id; renderSprite(); shy(); heartsUp(r.rar === 'SSR' || r.rar === 'UR' ? 8 : 4);
      reveal();
    } });
  });
}
window.__beachEpisode = (then) => beachEpisode(then || (() => {}));

// Banner "leaves in" countdown. shortcut: one shared 30-day window from first visit (test value); give each banner its own end date when real rotations exist
function bannerEnd() { if (!load('bannerEnd', 0)) store('bannerEnd', Date.now() + 30 * 864e5); return load('bannerEnd', 0); }
function bannerTimers() {
  document.querySelectorAll('#shopGrid .gacha-banner.art').forEach(b => { if (!b.querySelector('.gb-timer') && !/Ends/.test(b.querySelector('.gb-tag')?.textContent || '')) b.insertAdjacentHTML('beforeend', '<div class="gb-timer"></div>'); });
  const ms = Math.max(0, bannerEnd() - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
  document.querySelectorAll('#shopGrid .gb-timer:not(.fixed)').forEach(t => t.textContent = ms ? (d > 1 ? `Ends in ${d} days` : `Ends in ${h}h ${m}m`) : 'Ends today');
}
setInterval(() => { if (!$('shopModal').classList.contains('hidden')) bannerTimers(); }, 30000);
