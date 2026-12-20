/* Senpai Study Lounge — player profiles + weekly leaderboard (Dec 15 patch). Styles in css/patch.css.
   Your profile: a public username, best girl, profile photo, favourite polaroid and a favourite outfit you own.
   Weekly points = PROF.perCorrect for every right answer this week + every bond point gained this week (week starts Monday).
   Top 3 of last week get PROF.prizes the first time they open the game in the new week (in-game rewards only).
   Shared data: the artifact db, one document per player at profiles/<player id> (rules: everyone reads, each writes their own).
   Only ids are stored, never real names. With no db (offline, signed out, or a viewer who can't write) everything works
   locally and the leaderboard says it can't be reached. owner approves: prizes, photo unlocks, the blocked-word list. */
'use strict';

const PROF = {
  perCorrect: 10,
  // DRAFT prizes, owner to approve: shards + a frame + a title on your profile for the next week
  prizes: [
    { shards: 10, frame: 'gold', title: 'Weekly #1' },
    { shards: 6, frame: 'silver', title: 'Weekly #2' },
    { shards: 3, frame: 'bronze', title: 'Weekly #3' }
  ],
  // profile photos: tier = bond level with that girl that unlocks it, ev = an event that unlocks it instead.
  // The base ones use her sprite; the rest are Gemini photos still to make (photos/profile/...), shown as "Coming soon" until they land.
  photos: [
    { id: 'aoi-0', who: 'aoi', tier: 0, src: 'sprites/aoi-smug.webp', crop: true, name: 'Aoi' },
    { id: 'rin-0', who: 'rin', tier: 0, src: 'rin/rin-base.webp', crop: true, name: 'Rin' },
    { id: 'mio-0', who: 'mio', tier: 0, src: 'mio/mio-base.webp', crop: true, name: 'Momo' },
    ...['aoi', 'rin', 'mio'].flatMap(w => [2, 4, 6].map(t => ({ id: `${w}-t${t}`, who: w, tier: t, src: `photos/profile/${w}-t${t}.webp`, name: `${w === 'mio' ? 'Momo' : w[0].toUpperCase() + w.slice(1)} · bond Lv ${t}` }))),
    { id: 'ev-beach', who: 'all', ev: 'beach', src: 'photos/profile/ev-beach.webp', name: 'Beach event' },
    { id: 'ev-valentine', who: 'all', ev: 'valentine', src: 'photos/profile/ev-valentine.webp', name: 'Valentine event' }
  ],
  photoFiles: new Set([]), // add each Gemini photo here when its file lands
  blocked: ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'retard', 'rape', 'nazi', 'hitler', 'porn', 'sex', 'cock', 'dick', 'pussy', 'whore', 'slut', 'kys', 'admin', 'moderator', 'claude', 'anthropic']
};

const PROFILE = (() => {
  const GIRLS = { aoi: 'Aoi', rin: 'Rin', mio: 'Momo' };
  const me = () => Object.assign({ u: '', best: 'aoi', photo: 'aoi-0', pola: '', outfit: '' }, load('profile', {}) || {});
  const saveMe = (p) => store('profile', p);
  // ---------------------------------------------------------------- weekly points
  const wkKey = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const prevWk = () => { const d = new Date(); d.setDate(d.getDate() - 7); return wkKey(d); };
  const bondSum = () => Object.values(S.bond || {}).reduce((a, b) => a + (+b || 0), 0);
  function week() {
    let w = load('lbWeek', null);
    if (!w || w.wk !== wkKey()) {
      const last = w ? { pw: w.wk, pp: pts(w) } : {};
      w = { wk: wkKey(), c0: S.stats.correct || 0, b0: bondSum(), ...last }; store('lbWeek', w);
    }
    return w;
  }
  function pts(w = week()) { return Math.max(0, ((S.stats.correct || 0) - w.c0) * PROF.perCorrect + (bondSum() - w.b0)); }
  // ---------------------------------------------------------------- unlocks
  function photoOpen(p) {
    if (p.ev === 'beach') return !!S.beachSeen;
    if (p.ev === 'valentine') return (S.nights || []).some(id => /-val-/.test(id)) || (S.rinOwned || []).some(id => /-val-/.test(id)) || (S.mioOwned || []).some(id => /-val-/.test(id));
    return tierOf((S.bond || {})[p.who] || 0) >= p.tier;
  }
  const photoReady = (p) => p.crop || PROF.photoFiles.has(p.src);
  const photoById = (id) => PROF.photos.find(p => p.id === id) || PROF.photos[0];
  function myPolas() { return typeof SCRAP_ALL === 'undefined' ? [] : SCRAP_ALL.filter(p => scrapOpen(p) && PHOTO_FILES.has(p.file)); }
  function allOutfits() {
    const cats = [OUTFITS, SWIMSUITS, RIN_SWIMSUITS, MIO_SWIMSUITS, NIGHTWEAR, RIN_NIGHTWEAR, MIO_NIGHTWEAR, AOI_VAL, RIN_VAL, MIO_VAL].filter(Array.isArray).flat();
    return cats.filter(o => o && o.id && o.sprite);
  }
  function myOutfits() {
    const own = new Set([...(S.owned || []), ...(S.swims || []), ...(S.nights || []), ...(S.rinOwned || []), ...(S.rinNights || []), ...(S.mioOwned || [])]);
    return allOutfits().filter(o => own.has(o.id));
  }
  const outfitById = (id) => allOutfits().find(o => o.id === id);
  const polaById = (id) => typeof SCRAP_ALL === 'undefined' ? null : SCRAP_ALL.find(p => p.id === id);
  // ---------------------------------------------------------------- username check
  function nameProblem(u, taken) {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(u)) return 'Use 3 to 16 letters, numbers or _';
    const low = u.toLowerCase().replace(/_/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't');
    if (PROF.blocked.some(b => low.includes(b))) return "That name isn't allowed. Try another~";
    if (taken && taken.has(u.toLowerCase())) return 'Someone already has that name';
    return '';
  }
  // ---------------------------------------------------------------- shared data
  let db = null, uid = null, ready = null, lastPush = '', board = [], boardAt = 0, boardErr = '';
  function connect() {
    if (ready) return ready;
    ready = (async () => {
      try {
        if (!window.claude || typeof window.claude.use !== 'function') return false;
        const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!d || !u) return false;
        const id = await u.id(); if (!id) return false;
        db = d; uid = id; return true;
      } catch (e) { return false; }
    })();
    return ready;
  }
  function doc() {
    const p = me(), w = week(), o = outfitById(p.outfit), pol = polaById(p.pola);
    return { u: p.u, best: p.best, photo: p.photo, pola: pol ? p.pola : '', outfit: o ? p.outfit : '', wk: w.wk, wp: pts(w), pw: w.pw || '', pp: w.pp || 0, title: load('lbTitle', null) || null, v: 1 };
  }
  let pushing = false, pushTimer = 0;
  async function push() {
    if (pushing || !me().u || !(await connect())) return;
    const d = doc(), key = JSON.stringify(d); if (key === lastPush) return;
    pushing = true;
    try { await db.doc('profiles/' + uid).set(d); lastPush = key; } catch (e) { if (e && e.code === 'invalid_argument') boardErr = 'readonly'; }
    pushing = false;
  }
  const soon = () => { clearTimeout(pushTimer); pushTimer = setTimeout(push, 20000); }; // coalesce: one write per quiet spell
  addEventListener('ssl:store', soon);
  async function fetchAll() {
    if (!(await connect())) { boardErr = 'offline'; return []; }
    try {
      const timer = new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), 10000));
      const snap = await Promise.race([db.collection('profiles').limit(1000).get(), timer]);
      board = snap.docs.filter(s => s.exists).map(s => ({ id: s.id, ...s.data() })).filter(r => typeof r.u === 'string' && r.u);
      boardAt = Date.now(); if (boardErr !== 'readonly') boardErr = ''; return board;
    } catch (e) { boardErr = 'offline'; return board; }
  }
  const rank = (rows, wk) => rows.map(r => ({ ...r, score: r.wk === wk ? (+r.wp || 0) : r.pw === wk ? (+r.pp || 0) : 0 })).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
  // last week's top 3: pay out once, the first time you open the game in the new week
  async function claimPrize() {
    const pw = prevWk(); if (load('lbPaid', '') === pw) return;
    const rows = await fetchAll(); if (!rows.length || boardErr === 'offline') return;
    store('lbPaid', pw);
    const i = rank(rows, pw).findIndex(r => r.id === uid); if (i < 0 || i > 2) return;
    const pz = PROF.prizes[i]; store('lbTitle', { t: pz.title, f: pz.frame, wk: wkKey() });
    if (typeof CRY !== 'undefined') CRY.give(pz.shards, `Leaderboard ${pz.title}`);
    setTimeout(() => toast(`You placed #${i + 1} on last week's leaderboard! +${pz.shards} crystal shards and the ${pz.frame} frame~`, 6000), 2500);
    push();
  }
  // ---------------------------------------------------------------- UI
  function ensureModal() {
    if ($('profModal')) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="profModal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="profTitle">
  <div class="sheet wide">
    <div class="sheet-head"><h2 id="profTitle">Profile</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="tabs" role="tablist"><button role="tab" type="button" data-ptab="me" class="on">My profile</button><button role="tab" type="button" data-ptab="lb">Weekly leaderboard</button></div>
    <div id="profBody"></div>
  </div>
</div>`);
    $('profModal').querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => { sfx('click'); tab(b.dataset.ptab); });
  }
  function tab(t) {
    $('profModal').querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === t));
    t === 'lb' ? renderBoard() : renderMe();
  }
  function photoStyle(p) { return `background-image:url('${esc(p.src)}')${p.crop ? '' : ';background-size:cover;background-position:center'}`; }
  function cardHtml(r, mine) {
    const p = photoById(r.photo), o = outfitById(r.outfit), pol = polaById(r.pola), t = r.title && r.title.wk === wkKey() ? r.title : null;
    return `<div class="pf-card ${t ? 'fr-' + esc(t.f) : ''}">
      <div class="pf-photo ${p.crop ? 'crop' : ''}" style="${photoStyle(p)}" role="img" aria-label="Profile photo"></div>
      <div class="pf-id"><b class="pf-name">${esc(r.u || (mine && S.name) || 'New player')}</b>${t ? `<span class="pf-title">${esc(t.t)}</span>` : ''}
        <span class="pf-best">Best girl: <b>${esc(GIRLS[r.best] || 'Aoi')}</b></span>
        <span class="pf-pts">${mine ? `This week: <b>${pts()}</b> pts` : `This week: <b>${r.wk === wkKey() ? (+r.wp || 0) : 0}</b> pts`}</span></div>
      <div class="pf-favs">
        <figure>${pol ? `<img src="${esc(pol.file)}" alt="" loading="lazy">` : '<span class="pf-empty">No polaroid yet</span>'}<figcaption>Favourite polaroid${pol ? `: ${esc(pol.title)}` : ''}</figcaption></figure>
        <figure>${o ? `<img class="pf-outfit" src="${esc(o.sprite)}" alt="" loading="lazy">` : '<span class="pf-empty">No outfit picked</span>'}<figcaption>Favourite outfit${o ? `: ${esc(o.name)}` : ''}</figcaption></figure>
      </div>
    </div>`;
  }
  function pickRow(label, items, cur, key) {
    return `<div class="pf-pick"><h3>${label}</h3><div class="pf-row">${items.map(it => `<button type="button" class="pf-opt ${it.id === cur ? 'on' : ''} ${it.lock ? 'locked' : ''}" data-k="${key}" data-v="${esc(it.id)}" ${it.lock ? 'disabled' : ''} title="${esc(it.tip || it.name)}">${it.html}<small>${esc(it.name)}</small></button>`).join('') || '<p class="muted small">Nothing here yet. Keep playing to earn some~</p>'}</div></div>`;
  }
  async function renderMe() {
    const p = me(), body = $('profBody');
    const photos = PROF.photos.map(ph => { const open = photoOpen(ph), rdy = photoReady(ph); return { id: ph.id, name: ph.name, lock: !open || !rdy, tip: !rdy ? 'Coming soon' : open ? ph.name : ph.ev ? `Unlocks in the ${ph.ev} event` : `Unlocks at bond Lv ${ph.tier}`, html: `<span class="pf-mini ${ph.crop ? 'crop' : ''}" style="${rdy ? photoStyle(ph) : ''}">${!rdy ? '<em>Soon</em>' : !open ? '<em>🔒</em>' : ''}</span>` }; });
    const polas = myPolas().map(x => ({ id: x.id, name: x.title, html: `<img src="${esc(x.file)}" alt="" loading="lazy">` }));
    const outs = myOutfits().map(o => ({ id: o.id, name: o.name, html: `<img class="pf-outfit" src="${esc(o.sprite)}" alt="" loading="lazy">` }));
    body.innerHTML = `${cardHtml({ ...doc(), u: p.u }, true)}
      <form class="pf-uform" id="pfForm"><label for="pfName">Public username</label><div class="row-form"><input id="pfName" maxlength="16" autocomplete="off" spellcheck="false" placeholder="e.g. StudyKing_99" value="${esc(p.u)}"><button type="submit" class="btn-primary">Save</button></div><p class="muted small" id="pfMsg">${p.u ? 'Everyone on the leaderboard sees this name.' : 'Pick a name to show up on the leaderboard.'}</p></form>
      ${pickRow('Best girl', Object.entries(GIRLS).map(([id, name]) => ({ id, name, html: `<span class="pf-mini crop" style="${photoStyle(photoById(id + '-0'))}"></span>` })), p.best, 'best')}
      ${pickRow('Profile photo', photos, p.photo, 'photo')}
      ${pickRow('Favourite polaroid', polas, p.pola, 'pola')}
      ${pickRow('Favourite outfit', outs, p.outfit, 'outfit')}`;
    body.querySelectorAll('.pf-opt:not([disabled])').forEach(b => b.onclick = () => { sfx('click'); const q = me(); q[b.dataset.k] = b.dataset.v; saveMe(q); push(); renderMe(); });
    $('pfForm').onsubmit = async (e) => {
      e.preventDefault(); const u = $('pfName').value.trim(), msg = $('pfMsg');
      let prob = nameProblem(u, null); if (prob) { msg.textContent = prob; msg.className = 'small bad'; return; }
      msg.textContent = 'Checking…'; msg.className = 'muted small';
      const rows = await fetchAll(); const taken = new Set(rows.filter(r => r.id !== uid).map(r => r.u.toLowerCase()));
      prob = nameProblem(u, taken); if (prob) { msg.textContent = prob; msg.className = 'small bad'; return; }
      const q = me(); q.u = u; saveMe(q); lastPush = ''; await push(); sfx('coin');
      msg.textContent = boardErr ? 'Saved on this device. The leaderboard can’t be reached right now.' : 'Saved! Everyone on the leaderboard sees this name.'; msg.className = 'small good';
      const c = $('profBody').querySelector('.pf-name'); if (c) c.textContent = u;
    };
  }
  async function renderBoard() {
    const body = $('profBody'), wk = wkKey();
    body.innerHTML = `<p class="muted small">Points this week: ${PROF.perCorrect} for each right answer, plus every bond point you gain. Resets Monday. Top 3 win prizes.</p>
      <ol class="lb-prizes">${PROF.prizes.map((z, i) => `<li class="fr-${z.frame}"><b>#${i + 1}</b> ${z.shards} crystal shards + ${z.frame} frame</li>`).join('')}</ol>
      <div id="lbList" class="lb-list"><p class="muted">Loading the leaderboard…</p></div>`;
    await push(); const rows = await fetchAll();
    const list = $('lbList'); if (!list) return;
    if (boardErr === 'offline' && !rows.length) { list.innerHTML = '<p class="muted">The leaderboard can’t be reached right now. Your points still count on this device.</p>'; return; }
    const r = rank(rows, wk).slice(0, 50);
    if (!r.length) { list.innerHTML = '<p class="muted">Nobody has points yet this week. Answer a question to be first~</p>'; return; }
    list.innerHTML = r.map((x, i) => { const ph = photoById(x.photo); return `<button type="button" class="lb-row ${x.id === uid ? 'me' : ''} ${i < 3 ? 'top' + (i + 1) : ''}" data-id="${esc(x.id)}"><span class="lb-n">${i + 1}</span><span class="pf-mini ${ph.crop ? 'crop' : ''}" style="${photoReady(ph) ? photoStyle(ph) : ''}"></span><b class="lb-u"></b><span class="lb-best">${esc(GIRLS[x.best] || '')}</span><span class="lb-s">${x.score}</span></button>`; }).join('')
      + (boardErr === 'readonly' ? '<p class="muted small">You can see the board, but this copy of the game can’t save your score.</p>' : '');
    list.querySelectorAll('.lb-row').forEach((b, i) => { b.querySelector('.lb-u').textContent = r[i].u; b.onclick = () => { sfx('click'); viewOther(r[i]); }; });
  }
  function viewOther(r) {
    const body = $('profBody');
    body.innerHTML = `<button type="button" class="pf-back">‹ Back to the leaderboard</button>${cardHtml(r, r.id === uid)}`;
    body.querySelector('.pf-back').onclick = () => { sfx('click'); renderBoard(); };
  }
  function open(t = 'me') { ensureModal(); openModal('profModal'); tab(t); }
  // HUD button, before the calendar button
  (() => {
    const cal = $('btnCalendar'); if (!cal || $('btnProfile')) return;
    cal.insertAdjacentHTML('beforebegin', '<button class="rbtn" id="btnProfile" type="button" aria-label="Profile and leaderboard"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke-width="2.2"/><path d="M4 21c1.2-4.2 4.4-6 8-6s6.8 1.8 8 6" fill="none" stroke-width="2.2" stroke-linecap="round"/></svg></button>');
    $('btnProfile').onclick = () => { sfx('click'); open('me'); };
  })();
  week();
  setTimeout(() => { connect().then(ok => { if (ok) { claimPrize(); push(); } }); }, 3000);
  return { open, pts, week, me, nameProblem, rank, wkKey };
})();
