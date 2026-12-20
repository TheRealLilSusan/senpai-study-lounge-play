/* Senpai Study Lounge — v7: pull tickets, the scrapbook (3 photos per bond level), the storm sleepover,
   and the nightwear gacha. Loaded last. Art that isn't made yet is detected and shown as "developing". */
'use strict';

// ---------------------------------------------------------------- data
// NIGHTWEAR (Aoi's nightwear list) lives in data.js with the other outfit lists
const NIGHT_PULL = 1500, NIGHT_PULL3 = 3900;

// 3 photos per bond level; files arrive from owner as photos/lv{n}-{k}.webp
// photo files that exist in photos/ today. Everything else shows as "developing" and is never requested (no 404s).
const PHOTO_FILES = new Set(['photos/aoi-lv1.webp', 'photos/rin-lv1.webp', 'photos/mio-lv1.webp', 'photos/all-lv1.webp', 'photos/aoi-lv2.webp', 'photos/rin-lv2.webp', 'photos/mio-lv2.webp', 'photos/all-lv2.webp', 'photos/aoi-lv3.webp', 'photos/rin-lv3.webp', 'photos/mio-lv3.webp', 'photos/all-lv3.webp', 'photos/aoi-lv4.webp', 'photos/rin-lv4.webp', 'photos/mio-lv4.webp', 'photos/all-lv4.webp', 'photos/aoi-lv5.webp', 'photos/rin-lv5.webp', 'photos/mio-lv5.webp', 'photos/all-lv5.webp', 'photos/all-lv6.webp', 'photos/aoi-lv6.webp', 'photos/rin-lv6.webp', 'photos/mio-lv6.webp', 'photos/val/val-p1.webp', 'photos/val/val-p2.webp', 'photos/val/val-p3.webp', 'photos/val/val-p4.webp', 'photos/beach/beach-p1.webp', 'photos/beach/beach-p2.webp', 'photos/beach/beach-p3.webp', 'photos/beach/beach-p4.webp', 'photos/night/night-p1.webp', 'photos/night/night-p2.webp', 'photos/night/night-p3.webp', 'photos/night/night-p4.webp']);
const PHOTOS = [
  [1, 'After class~', "Everyone's gone home… it's just me and the sunset. You should've stayed~", 'classroom'],
  [1, 'Study break~', "I was reading, I promise. I only looked up because you walked in~", 'classroom'],
  [1, 'Selfie after school!', "Don't be late tomorrow~ I saved you the seat next to mine.", 'classroom'],
  [2, 'Café study date', "Two lattes, one table, zero studying. Your fault.", 'cozy'],
  [2, 'Library nap', "Caught me. Don't tell anyone I sleep in the library~", 'cozy'],
  [2, 'Weekend', "Off duty! Do I look less scary without the blouse?", 'weekend'],
  [3, 'Festival night', "Lanterns, takoyaki, and you. Best summer night.", 'yukata'],
  [3, 'Fireworks', "I wasn't watching the fireworks. I was watching you.", 'yukata'],
  [3, 'Tie my obi?', "It came undone… help me fix it? Don't look~", 'yukata'],
  [4, 'First snow', "Snowflake on my glasses. Come warm me up.", 'winter'],
  [4, 'Sharing a scarf', "One scarf, two people. That's the rule now.", 'winter'],
  [4, 'Window seat', "Waiting for you at the café. You're late~ again.", 'winter'],
  [5, 'Storm night', "Wearing your hoodie. You're not getting it back.", 'night'],
  [5, 'Good morning', "Bed hair, no makeup, all yours. Good morning~", 'night'],
  [5, 'Pillow fort', "Our pillow wall lasted about ten minutes.", 'night'],
  [6, 'Beach day', "Sunscreen on my back, please? …No peeking.", 'swim'],
  [6, 'Ocean', "The water's perfect. Come in already~", 'swim'],
  [6, 'Sunset', "My favorite photo of us. Well… of me. You took it.", 'swim']
].map(([tier, title, note, look], i) => ({ id: `lv${tier}-${(i % 3) + 1}`, tier, title, note, look, file: `photos/lv${tier}-${(i % 3) + 1}.webp` }));

S.tickets = Math.max(0, Math.floor(Number(load('tickets', 0))) || 0);
S.nights = load('nights', []); if (!Array.isArray(S.nights)) S.nights = [];
S.stormSeen = load('stormSeen', false);
S.rinStormSeen = load('rinStormSeen', false);
S.mioStormSeen = load('mioStormSeen', false);
S.photosSeen = load('photosSeen', []); if (!Array.isArray(S.photosSeen)) S.photosSeen = [];
const saveTix = () => { store('tickets', S.tickets); renderTixDot(); };

// which art files exist yet (missing ones fall back to placeholders)
const ART = new Set();
function probeImg(src) { return new Promise(r => { const im = new Image(); im.onload = () => { ART.add(src); r(true); }; im.onerror = () => r(false); im.src = src; }); }
// ask the server whether the file exists without downloading it (about 8 MB of outfit and gacha art); the art itself loads when a screen shows it.
// Anything unclear (no fetch, blocked, odd status, not an image) falls back to the old full-image check.
function probe(src) {
  if (typeof fetch !== 'function') return probeImg(src);
  return fetch(src, { method: 'HEAD' }).then(res => {
    if (res.ok && /^image\//.test(res.headers.get('content-type') || '')) { ART.add(src); return true; }
    return res.status === 404 ? false : probeImg(src);
  }, () => probeImg(src));
}
const artReady = new Promise(go => { const run = () => go(Promise.all([...NIGHTWEAR.map(n => n.sprite), ...[...AOI_VAL, ...MIO_VAL].flatMap(x => [x.sprite, x.gacha]).filter(Boolean), ...RIN_WEAR.flatMap(x => [x.sprite, x.gacha]).filter(Boolean), ...MIO_NIGHTWEAR.flatMap(x => [x.sprite, x.gacha]).filter(Boolean), ...RIN_SWIMSUITS.flatMap(x => [x.sprite, x.gacha]).filter(Boolean), ...MIO_SWIMSUITS.map(x => x.gacha).filter(Boolean), 'rin/banners/swim.webp', 'bg/apartment-night.webp', 'bg/apartment-morning.webp'].map(probe))); const idle = () => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 300)); document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); }); // probe after load so it stays off the LCP path
// the shop can open before the art probe finishes (empty banner): redraw it once the probe is in
artReady.then(() => { if (!$('shopModal').classList.contains('hidden')) renderShop(); });

// one-time: players who already have levels get their tickets
if (!load('ticketsV1', false)) { S.tickets += Math.max(0, tierOf()); store('ticketsV1', true); store('tickets', S.tickets); }

// Aoi's owned nightwear tiles for the wardrobe (systems.js renderWardrobe adds them; outfitObj in core.js knows nightwear)
function nightWardrobeTiles() {
  const mine = [...NIGHTWEAR, ...AOI_VAL].filter(n => S.nights.includes(n.id) && ART.has(n.sprite));
  return mine.map(o => `<button type="button" class="tile ${S.outfit === o.id ? 'on' : ''} ${wearLock(o.id) ? 'locked-wear' : ''}" data-wear="${o.id}"><img src="${o.sprite}" alt="" loading="lazy">${esc(o.name)}${wearLock(o.id) ? wearLockBadge(o.id) : ''}</button>`).join('');
}

// ---------------------------------------------------------------- level rewards + scrapbook: per level, one photo of each girl + one of all three
// files: photos/{aoi|rin|mio|all}-lv{t}.webp; add each to PHOTO_FILES when it lands (others show "Coming soon", blocks nothing)
const SCRAP_WHO = ['aoi', 'rin', 'mio', 'all'];
// one caption per photo, matched to what each photo shows (owner to review wording)
const SCRAP_CAPS = {
  aoi: [['After class', "Teacher's desk is off limits. Except for you~"], ['Parfait date', "One spoon, two of us. Open up~"], ['Mirror selfie', "New dress. Tell me honestly… cute?"], ['Festival night', "Candy apple, fireworks, and you. Best summer night."], ['Coming home', "Help me out of this coat? It's freezing out there."], ['Beach day', "Could you help with my back?~\u2661"]],
  rin: [['After hours', "The lab's empty. Don't make it weird. …Stay, though."], ['Aquarium', "The fish are watching. So am I."], ['Valentine', "It's obligation chocolate. …Mostly."], ['Festival stall', "I won the goldfish game. Obviously."], ['Stargazing', "Cold hands, clear sky. Hold the telescope steady."], ['Pier', "Don't stare! It's melting!"]],
  mio: [['Top shelf~', "D-don't look up! …Okay, you can look a little."], ['Arcade win', "I got the bear on the first try! …Third try."], ['Chocolate night', "I ate half of your Valentine's chocolate. Sorry~"], ['Goldfish scoop', "Look, I caught one! His name is You."], ['Snow angel', "Lie down with me! The snow's soft!"], ['Water fight', "Take that!! Water fight!"]],
  all: [['Study group', 'Three tutors, one student. Choose wisely~'], ['Sleepover', 'Who gets the middle seat? …Everyone.'], ['Movie night', 'Nobody watched the movie.'], ['Fireworks', 'Summer festival, all four of us.'], ['Hot spring', 'Steam, snow, and no studying tonight.'], ['Sunset beach', 'Sunscreen duty, one stolen shaved ice.']]
};
function scrapPhoto(t, who) {
  const [title, note] = SCRAP_CAPS[who][t - 1];
  return { id: `${who}-lv${t}`, tier: t, who, title, note, file: `photos/${who}-lv${t}.webp` };
}
const tierFor = (who) => who === 'all' ? Math.min(...['aoi', 'rin', 'mio'].map(tierFor)) : tierOf(S.bond[who] || 0);
const SCRAP_ALL = BOND_TIERS.slice(1).flatMap((_, i) => SCRAP_WHO.map(w => scrapPhoto(i + 1, w)));
const scrapOpen = (p) => tierFor(p.who) >= p.tier;
function photoHtml(p, cls = '') {
  const ready = PHOTO_FILES.has(p.file);
  return `<figure class="polaroid ${cls} ${p.who === 'all' || p.wide ? 'wide' : ''} ${ready ? '' : 'developing'}" data-photo="${p.id}" tabindex="0">
    <span class="tape"></span>
    <span class="ph">${ready ? `<img src="${p.file}" alt="${esc(p.title)}">` : `<span class="ph-dev"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke-width="2"/></svg>Coming soon</span>`}</span>
    <figcaption><b>${esc(p.title)}</b><span>${esc(p.note)}</span></figcaption></figure>`;
}
// max-bond photo: one big photo per girl (photos/bond/<who>-bond.webp, 3x2), one piece per bond level, whole at Lv 6
function bondJigHtml(who, fresh) { // fresh = the level just reached (level-up popup): its piece flies in
  const n = Math.min(6, fresh || tierFor(who)), f = `photos/bond/${who}-bond.webp`, nm = TUTORS[who].name;
  const cells = [0, 1, 2, 3, 4, 5].map(q => `<i class="pj ${q < n ? 'got' : ''} ${fresh && q === n - 1 ? 'new' : ''}" style="${q < n ? `background:url(${f}) ${(q % 3) * 50}% ${q > 2 ? 100 : 0}%/300% 200%` : ''}"></i>`).join('');
  return `<figure class="polaroid pola-jig bond-jig ${n >= 6 ? 'done' : ''}"><span class="tape"></span><span class="ph">${n >= 6 ? `<img src="${f}" alt="${esc(nm)}: max bond">` : `<span class="pj-grid">${cells}</span>`}</span>
    <figcaption><b>${esc(nm)}: Max bond</b><span>${n >= 6 ? 'All 6 pieces. Just for you~' : `${n}/6 pieces · one per bond level`}</span></figcaption></figure>`;
}
function lockedHtml(p) {
  const msg = p.who === 'all' ? `Reach bond Lv ${p.tier} (${BOND_TIERS[p.tier].name}) with all three to unlock this photo` : `Bond Lv ${p.tier} with ${TUTORS[p.who].name} unlocks this`;
  return `<figure class="polaroid locked ${p.who === 'all' ? 'wide' : ''}"><span class="tape"></span><span class="ph"><span class="ph-dev"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke-width="2"/></svg>${esc(msg)}</span></span><figcaption><b>???</b><span>${p.who === 'all' ? 'A photo of everyone…' : `A photo ${TUTORS[p.who].name} hasn't sent yet…`}</span></figcaption></figure>`;
}
async function levelRewards(t, then) {
  if (!t || t < 1) return then();
  S.tickets++; saveTix();
  const ps = [scrapPhoto(t, S.tutor)];
  if (tierFor('all') >= t) ps.push(scrapPhoto(t, 'all'));
  await artReady;
  const el = $('photoDrop');
  $('pdTitle').textContent = `${TUTORS[S.tutor].name} sent you ${ps.length === 1 ? 'a photo' : ps.length + ' photos'} ♡`;
  document.querySelector('#photoDrop .pd-ava').textContent = TUTORS[S.tutor].kanji;
  $('pdNote').textContent = pick(["I took this for you. Don't show anyone~", "A photo… for your eyes only.", "Since we're closer now… here. Keep it somewhere safe."]);
  $('pdPhotos').innerHTML = ps.map((p, i) => photoHtml(p, 'drop d' + i)).join('') + (t <= 6 ? bondJigHtml(S.tutor, t).replace('class="polaroid', `class="polaroid drop d${ps.length}`) : '');
  el.classList.remove('hidden'); sfx('select');
  ps.forEach((_, i) => { setTimeout(() => sfx('shutter'), 500 + i * 380); setTimeout(() => sfx('land'), 1150 + i * 380); }); // land = end of the .72s CSS throw
  heartsUp(4);
  $('pdGo').onclick = () => {
    if (el.classList.contains('hidden')) return; // double-click would run then() twice
    el.classList.add('hidden'); sfx('click');
    renderTixDot();
    then();
  };
}

// ---------------------------------------------------------------- banner polaroids (upgrade phase 5, Dec 14; data.js FRAG, BANNER_POLAROIDS)
// state ssl_polaroids: { [kind]: { have: [0..3], since: pulls without a piece } }
const POLA = { st: load('polaroids', {}) }; if (!POLA.st || typeof POLA.st !== 'object') POLA.st = {};
const polaSave = () => store('polaroids', POLA.st);
const polaOf = (kind) => { const o = POLA.st[kind] = POLA.st[kind] && typeof POLA.st[kind] === 'object' ? POLA.st[kind] : {}; if (!Array.isArray(o.have)) o.have = []; return o; }; // old saves: extra keys (since/extra/revealed) are ignored
const polaFiles = (b) => b.files || [b.file];
const polaNeed = (kind) => 4 * polaFiles(BANNER_POLAROIDS[kind]).length; // piece p belongs to photo floor(p/4), quarter p%4
const polaOpen = (kind) => polaFiles(BANNER_POLAROIDS[kind]).filter((_, i) => [0, 1, 2, 3].every(q => polaOf(kind).have.includes(4 * i + q))).length;
// one guaranteed piece per pull action (x1, x3 and x10 alike), at random across all the banner's photos; null once every piece is in
function fragGrant(kind) {
  if (typeof BANNER_POLAROIDS === 'undefined' || !BANNER_POLAROIDS[kind]) return null;
  const st = polaOf(kind), miss = Array.from({ length: polaNeed(kind) }, (_, p) => p).filter(p => !st.have.includes(p));
  if (!miss.length) return null;
  const p = miss[Math.floor(Math.random() * miss.length)]; // owner Dec 16: any missing piece of any photo, equal odds
  st.have.push(p); polaSave(); return p; // saved with the pull, before the pack plays
}
const polaPhoto = (kind, i = 0) => { const b = BANNER_POLAROIDS[kind]; return { id: 'banner-' + kind + (i ? '-' + i : ''), tier: 0, who: 'aoi', wide: !!b.wide, title: b.title, note: b.notes ? b.notes[i] : b.note, file: polaFiles(b)[i] }; }; // wide: landscape art (e.g. 1600x900 group shots)
// after the pack: the new piece alone, its quarter of the photo heavily blurred; the 4th quarter plays "photo developed" (payoff.js)
function polaPiece(kind, p, n) {
  const b = BANNER_POLAROIDS[kind], f = polaFiles(b)[p >> 2], q = p & 3, ready = typeof PHOTO_FILES !== 'undefined' && PHOTO_FILES.has(f);
  const el = document.createElement('div'); el.id = 'pieceMoment'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo piece');
  el.innerHTML = `<div class="pm-title">Photo piece ${n}/4</div><div class="pm-frame"><i style="background-image:${ready ? `url(${f})` : 'linear-gradient(135deg,#ffd6e7,#c9e8ff)'};background-position:${q % 2 ? '100%' : '0'} ${q > 1 ? '100%' : '0'}"></i></div>
    <p>“${esc(b.title)}”: ${n >= 4 ? 'all four pieces are here!' : 'find all four to develop it.'}</p><button type="button" class="btn-primary big pm-go">${n >= 4 ? 'Develop it!' : 'Next'}</button>`;
  document.body.appendChild(el);
  const go = el.querySelector('.pm-go'); go.focus();
  return new Promise(r => { go.onclick = () => { sfx('click'); el.remove(); r(); }; });
}
async function fragAfter(kind, p) {
  const st = polaOf(kind), i = p >> 2, n = [0, 1, 2, 3].filter(q => st.have.includes(4 * i + q)).length; renderTixDot(); sfx('snap');
  await polaPiece(kind, p, n);
  if (n >= 4 && typeof polaDeveloped === 'function') await polaDeveloped(kind, i);
}
// banner card chip, e.g. "Love notes 2/4" (empty for banners without a photo)
const polaChip = (kind) => { const b = typeof BANNER_POLAROIDS !== 'undefined' && BANNER_POLAROIDS[kind]; if (!b) return ''; const n = polaOf(kind).have.length, N = polaNeed(kind);
  return `<span class="gb-pola${n >= N ? ' done' : ''}" title="Pull on this banner to find polaroid pieces. each pull gives one piece; 4 pieces develop a photo in your scrapbook.">${esc(b.title)} ${n}/${N}</span>`; };
const polaTotal = () => Object.keys(BANNER_POLAROIDS).reduce((a, k) => a + polaOpen(k), 0);
const polaAll = () => Object.keys(BANNER_POLAROIDS).reduce((a, k) => a + polaFiles(BANNER_POLAROIDS[k]).length, 0);
const polaNew = (k) => k ? polaOf(k).have.length > (+load('polaSeen_' + k, 0) || 0) : Object.keys(BANNER_POLAROIDS).some(polaNew); // pieces, so a new shard lights the tab too
function bannerPhotosHtml(only) {
  return [only].map(kind => {
    const b = BANNER_POLAROIDS[kind], st = polaOf(kind), n = st.have.length, open = polaOpen(kind), N = polaFiles(b).length;
    const done = Array.from({ length: open }, (_, i) => photoHtml(polaPhoto(kind, i))).join('');
    if (open >= N) return done;
    return done + `<figure class="polaroid pola-jig ${b.wide ? 'wide' : ''}"><span class="tape"></span><span class="ph"><span class="pj-grid">${[0, 1, 2, 3].map(q => `<i class="pj ${st.have.includes(4 * open + q) ? 'got' : ''}"></i>`).join('')}</span></span>
      <figcaption><b>${esc(b.title)}</b><span>${n}/${polaNeed(kind)} pieces · ${esc((bannerMonth()[kind] || {}).title || b.label || 'Banner')}</span></figcaption></figure>`;
  }).join('');
}

// ---------------------------------------------------------------- scrapbook: a real book (owner Dec 16). CSS 3D leaves + Web Audio page sound.
// pages: cover, contents, Lv 1-6, 12 banner photos, 3 max-bond photos, end. Leaf j = pages[2j] (front, right side) + pages[2j+1] (back, left side).
// spread s (1..last) shows pages[2s-1] | pages[2s]; s = 0 is the closed book.
let scrapPage = 1; // kept for old callers: a tier number or a banner kind
const BK = { s: 0, busy: false, el: null, leaves: [], pages: [] };
function bkPages() {
  const P = [{ k: 'cover' }, { k: 'toc' }];
  BOND_TIERS.slice(1).forEach((_, i) => P.push({ k: 'lv', t: i + 1 }));
  Object.keys(BANNER_POLAROIDS).forEach(kind => polaFiles(BANNER_POLAROIDS[kind]).forEach((_, i) => P.push({ k: 'ban', kind, i })));
  ['aoi', 'rin', 'mio'].forEach(who => P.push({ k: 'bond', who }));
  P.push({ k: 'end' }); if (P.length % 2) P.push({ k: 'blank' });
  return P;
}
const bkLast = () => BK.leaves.length - 1; // last open spread
const bkSpreadOf = (p) => Math.max(1, Math.min(bkLast(), Math.ceil(p / 2)));
const bkTitle = (pg) => pg.k === 'lv' ? `Lv ${pg.t} · ${BOND_TIERS[pg.t].name}` : pg.k === 'ban' ? `${BANNER_POLAROIDS[pg.kind].label} · ${pg.i + 1}` : pg.k === 'bond' ? `${TUTORS[pg.who].name}: max bond` : '';
// a photo cut into cols x rows pieces: real slices taped where they belong, gaps for the missing ones, the whole photo once all are in
function bkJig(file, cols, rows, has, ar, ready) {
  const n = cols * rows, all = has.length >= n && ready;
  if (all) return `<span class="bk-photo" style="aspect-ratio:${ar}"><img data-src="${file}" alt=""></span>`;
  const cells = Array.from({ length: n }, (_, q) => {
    const x = cols > 1 ? (q % cols) * 100 / (cols - 1) : 0, y = rows > 1 ? Math.floor(q / cols) * 100 / (rows - 1) : 0;
    return has.includes(q) && ready ? `<i class="got" style="--r:${((q * 37) % 7) - 3}deg" data-bg="${file}" data-pos="${x}% ${y}%" data-size="${cols * 100}% ${rows * 100}%"><b class="tp a"></b><b class="tp b"></b></i>` : '<i class="gap"></i>';
  }).join('');
  return `<span class="bk-jig" style="aspect-ratio:${ar};grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${cells}</span>`;
}
function bkPageHtml(pg, num) {
  const foot = num > 1 ? `<span class="bk-num">${num - 1}</span>` : '';
  if (pg.k === 'cover') return `<div class="bk-cover"><span class="bk-tape"></span><b>Our Scrapbook</b><small>Aoi · Rin · Momo</small><span class="bk-heart">♡</span><em>Drag the corner or press → to open</em></div>`;
  if (pg.k === 'blank' || pg.k === 'end') return `<div class="bk-pg bk-end">${pg.k === 'end' ? '<b>To be continued~</b><span>More pages fill in as you get closer.</span>' : ''}</div>`;
  if (pg.k === 'toc') return `<div class="bk-pg"><h3>Contents</h3><ol class="bk-toc-list">${BK.pages.map((q, i) => bkTitle(q) ? `<li><button type="button" data-goto="${i}"><span>${esc(bkTitle(q))}</span><i></i><em>${i - 1}</em></button></li>` : '').join('')}</ol>${foot}</div>`;
  if (pg.k === 'lv') {
    const T = BOND_TIERS[pg.t], ps = SCRAP_WHO.map(w => scrapPhoto(pg.t, w));
    return `<div class="bk-pg bk-lv"><h3>${esc(T.name)} <small>Lv ${pg.t} · ${ps.filter(scrapOpen).length}/4</small></h3><div class="bk-grid">${ps.map(p => scrapOpen(p) ? photoHtml(p) : lockedHtml(p)).join('').replace(/<img src=/g, '<img data-src=')}</div>${foot}</div>`;
  }
  if (pg.k === 'ban') {
    const b = BANNER_POLAROIDS[pg.kind], f = polaFiles(b)[pg.i], have = polaOf(pg.kind).have.filter(p => (p >> 2) === pg.i).map(p => p & 3), ready = PHOTO_FILES.has(f);
    const done = have.length >= 4, note = b.notes ? b.notes[pg.i] : b.note;
    return `<div class="bk-pg bk-big"><h3>${esc(b.title)} <small>${esc(b.label)} · photo ${pg.i + 1}</small></h3><figure class="bk-frame ${done ? 'done' : ''}" ${done ? `data-photo="banner-${pg.kind}${pg.i ? '-' + pg.i : ''}"` : ''}><span class="tape"></span>${bkJig(f, 2, 2, have, '16/9', ready)}
      <figcaption>${done ? esc(note || '') : `${have.length}/4 pieces · pull on the ${esc(b.label)} to find the rest`}</figcaption></figure>${foot}</div>`;
  }
  if (pg.k === 'bond') {
    const n = Math.min(6, tierFor(pg.who)), f = `photos/bond/${pg.who}-bond.webp`, nm = TUTORS[pg.who].name;
    return `<div class="bk-pg bk-big"><h3>${esc(nm)} <small>max bond photo</small></h3><figure class="bk-frame bond ${n >= 6 ? 'done' : ''}"><span class="tape"></span>${bkJig(f, 3, 2, Array.from({ length: n }, (_, q) => q), '3/2', true)}
      <figcaption>${n >= 6 ? 'All 6 pieces. Just for you~' : `${n}/6 pieces · one for every bond level with ${esc(nm)}`}</figcaption></figure>${foot}</div>`;
  }
  return '';
}
function bkBuild() {
  BK.pages = bkPages();
  const L = BK.pages.length / 2;
  BK.el.innerHTML = Array.from({ length: L }, (_, j) => `<div class="leaf" data-j="${j}"><div class="bk-face front ${j === 0 ? 'cover' : ''}">${bkPageHtml(BK.pages[2 * j], 2 * j)}</div><div class="bk-face back">${bkPageHtml(BK.pages[2 * j + 1], 2 * j + 1)}</div></div>`).join('') + '<div class="bk-cast"></div>';
  BK.leaves = [...BK.el.querySelectorAll('.leaf')];
  bkPose();
}
// fill images for the spreads around s, and resolve once the target spread's images are decoded (no half-loaded pages mid-flip)
function bkLoad(s) {
  const jobs = [];
  BK.leaves.forEach((lf, j) => {
    if (j < s - 3 || j > s + 2) return;
    lf.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); if (j >= s - 1 && j <= s) jobs.push(im.decode ? im.decode().catch(() => {}) : null); });
    lf.querySelectorAll('[data-bg]').forEach(i => { const f = i.dataset.bg; i.style.backgroundImage = `url(${f})`; i.style.backgroundPosition = i.dataset.pos; i.style.backgroundSize = i.dataset.size; i.removeAttribute('data-bg'); if (j >= s - 1 && j <= s) { const im = new Image(); im.src = f; jobs.push(im.decode ? im.decode().catch(() => {}) : null); } });
  });
  return Promise.all(jobs);
}
function bkPose(skip) { // z-order + resting angle of every leaf for spread BK.s
  const L = BK.leaves.length;
  BK.leaves.forEach((lf, j) => { if (lf === skip) return; const up = j < BK.s; lf.style.zIndex = up ? j + 1 : L - j; bkAngle(lf, up ? 180 : 0); });
  BK.el.classList.toggle('closed', BK.s === 0);
  $('bkPrev').disabled = BK.s <= 1; $('bkNext').disabled = BK.s >= bkLast();
  document.querySelectorAll('#scrapTabs [data-spage]').forEach(b => b.classList.toggle('on', bkSpreadOf(+b.dataset.p) === BK.s));
}
function bkAngle(lf, a) { // a: 0 = lying right, 180 = turned to the left
  const r = Math.sin(a * Math.PI / 180);
  lf.style.transform = `rotateY(${-a}deg)`;
  lf.style.setProperty('--f', (Math.min(a, 90) / 90 * .55).toFixed(3)); // front darkens as it lifts away from the light
  lf.style.setProperty('--b', ((180 - Math.max(a, 90)) / 90 * .55).toFixed(3)); // back is dark until it lies flat
  lf.style.setProperty('--g', (r * .9).toFixed(3)); // glossy fold highlight strongest mid-turn
}
const bkEase = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function bkTurn(lf, from, to, ms) {
  return new Promise(res => {
    lf.style.zIndex = 500; lf.classList.add('turning'); const t0 = performance.now(), cast = BK.el.querySelector('.bk-cast');
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms), a = from + (to - from) * bkEase(t);
      bkAngle(lf, a); cast.style.opacity = (Math.sin(a * Math.PI / 180) * .5).toFixed(3); cast.classList.toggle('left', a > 90);
      if (t < 1) requestAnimationFrame(step); else { lf.classList.remove('turning'); cast.style.opacity = 0; res(); }
    };
    requestAnimationFrame(step);
  });
}
async function bkGo(target, fast) {
  target = Math.max(BK.s === 0 && target === 0 ? 0 : (target === 0 ? 0 : 1), Math.min(bkLast(), target));
  if (BK.busy || target === BK.s) return; BK.busy = true;
  await bkLoad(target);
  const dir = target > BK.s ? 1 : -1, list = [];
  for (let j = BK.s; j !== target; j += dir) list.push(dir > 0 ? j : j - 1);
  const ms = fast || list.length > 1 ? 380 : 760, gap = list.length > 1 ? Math.min(90, 900 / list.length) : 0;
  const from = BK.s; BK.s = target;
  BK.el.classList.toggle('closed', target === 0);
  await Promise.all(list.map((j, k) => new Promise(r => setTimeout(() => { if (k % 2 === 0 || k === list.length - 1) sfx('page'); bkTurn(BK.leaves[j], dir > 0 ? 0 : 180, dir > 0 ? 180 : 0, ms).then(r); }, k * gap))));
  bkPose(); bkLoad(target); BK.busy = false;
  if (from === 0 && target > 0) BK.el.classList.add('opened');
}
// drag a page corner: the leaf follows the pointer; past the middle it completes, else it falls back
function bkDrag(e) {
  if (BK.busy || e.button) return;
  const r = BK.el.getBoundingClientRect(), mid = r.left + r.width / 2, half = r.width / 2, fwd = e.clientX > mid;
  if (fwd ? BK.s >= bkLast() : BK.s <= 1) return;
  if (e.target.closest('button,[data-goto],.polaroid,.bk-frame.done')) return;
  const lf = BK.leaves[fwd ? BK.s : BK.s - 1]; let a = fwd ? 0 : 180, moved = false;
  BK.busy = true; bkLoad(BK.s + (fwd ? 1 : -1)); lf.style.zIndex = 500; lf.classList.add('turning');
  const cast = BK.el.querySelector('.bk-cast');
  const mv = (ev) => { const x = Math.max(-1, Math.min(1, (ev.clientX - mid) / half)); a = Math.acos(x) * 180 / Math.PI; if (Math.abs(ev.clientX - e.clientX) > 4) moved = true; bkAngle(lf, a); cast.style.opacity = (Math.sin(a * Math.PI / 180) * .5).toFixed(3); cast.classList.toggle('left', a > 90); };
  const up = async () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
    const done = moved ? (fwd ? a > 90 : a < 90) : true; // a click on the page turns it
    if (done) sfx('page');
    await bkTurn(lf, a, done === fwd ? 180 : 0, moved ? 320 : 700);
    if (done) BK.s += fwd ? 1 : -1;
    BK.busy = false; bkPose(); bkLoad(BK.s);
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); e.preventDefault();
}
function renderScrap() {
  BK.el = $('book');
  BK.pages = bkPages();
  $('scrapTabs').innerHTML = BK.pages.map((pg, i) => pg.k === 'lv' || (pg.k === 'ban' && pg.i === 0) || (pg.k === 'bond' && pg.who === 'aoi') ? `<button type="button" data-spage="${i}" data-p="${i}">${pg.k === 'lv' ? `Lv ${pg.t}` : pg.k === 'ban' ? esc(BANNER_POLAROIDS[pg.kind].label) + (polaNew(pg.kind) ? '<i class="tab-dot"></i>' : '') : 'Max bond'}</button>` : '').join('');
  bkBuild();
  const got = SCRAP_ALL.filter(scrapOpen);
  $('scrapCount').textContent = `${got.length + polaTotal()}/${SCRAP_ALL.length + polaAll()} photos`;
}
function openScrap(page) {
  scrapPage = page || Math.max(1, tierOf());
  BK.s = 0; renderScrap(); openModal('scrapModal');
  const target = typeof scrapPage === 'string' ? BK.pages.findIndex(p => p.kind === scrapPage) : BK.pages.findIndex(p => p.k === 'lv' && p.t === scrapPage);
  const m = $('scrapModal'); m.classList.remove('bk-out'); m.classList.add('bk-in');
  bkLoad(1).then(() => setTimeout(async () => { await bkGo(1); if (target > 2) bkGo(bkSpreadOf(target), true); }, 420));
  const got = SCRAP_ALL.filter(scrapOpen); S.photosSeen = got.map(p => p.id); store('photosSeen', S.photosSeen); Object.keys(BANNER_POLAROIDS).forEach(k => store('polaSeen_' + k, polaOf(k).have.length)); renderTixDot();
  aside(pick(["You're looking through our photos again? …Which one's your favorite?", "Ah, the scrapbook. Some of those were taken just for you~", "Careful with those. They're precious."]));
}
async function closeScrap() {
  const m = $('scrapModal'); if (m.classList.contains('hidden') || m.dataset.closing) return;
  m.dataset.closing = '1'; BK.busy = false;
  if (BK.s > 0) { // shut the book: every turned leaf falls back together, cover last
    const turned = BK.leaves.slice(0, BK.s).reverse(); BK.s = 0; BK.busy = true; sfx('page');
    // only the cover swings shut; inner leaves hide so the page under it never peeks out
    const cover = BK.leaves[0]; turned.forEach(lf => { if (lf !== cover) lf.style.visibility = 'hidden'; });
    cover.style.zIndex = 99; await bkTurn(cover, 180, 0, 520); BK.el.classList.add('closed');
    BK.leaves.forEach(lf => { lf.style.visibility = ''; lf.style.zIndex = ''; });
    BK.busy = false; bkPose();
  }
  m.classList.add('bk-out'); await new Promise(r => setTimeout(r, 300));
  m.classList.remove('bk-in', 'bk-out'); delete m.dataset.closing; closeModals();
}
$('scrapTabs').onclick = (e) => { const b = e.target.closest('[data-spage]'); if (!b) return; sfx('click'); bkGo(bkSpreadOf(+b.dataset.p), true); };
$('bkPrev').onclick = () => bkGo(BK.s - 1); $('bkNext').onclick = () => bkGo(BK.s + 1);
$('book').addEventListener('pointerdown', bkDrag);
// close with the book shutting: catch the close button, the backdrop and Escape before the generic handlers do
$('scrapModal').addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === e.currentTarget) { e.stopPropagation(); closeScrap(); } }, true);
addEventListener('keydown', (e) => {
  if ($('scrapModal').classList.contains('hidden') || !$('lightbox').classList.contains('hidden')) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); closeScrap(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); bkGo(BK.s + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); bkGo(BK.s - 1); }
}, true);
$('scrapModal').addEventListener('click', (e) => {
  const g = e.target.closest('[data-goto]'); if (g) { sfx('click'); bkGo(bkSpreadOf(+g.dataset.goto), true); return; }
  const f = e.target.closest('.polaroid:not(.developing):not(.locked), .bk-frame.done'); if (!f) return;
  const id = f.dataset.photo, p = id ? SCRAP_ALL.find(x => x.id === id) || (/^banner-/.test(id) && polaPhoto(...id.slice(7).split('-').map((x, j) => j ? +x : x))) : null;
  const src = p ? p.file : f.querySelector('img')?.src; if (!src) return;
  $('lightImg').src = src; $('lightImg').alt = p ? p.title : ''; $('lightbox').classList.remove('hidden');
});
$('btnScrap').onclick = () => openScrap();
function renderTixDot() {
  const fresh = SCRAP_ALL.some(p => scrapOpen(p) && !S.photosSeen.includes(p.id)) || polaNew();
  $('scrapDot').classList.toggle('hidden', !fresh);
}

// ---------------------------------------------------------------- tickets in the shop + nightwear tab
let NIGHT_FORCE = null; // dev: force a rarity for the next pull
function rollNight(pool) {
  const who = pick([...new Set(pool.map(n => ownerOf(n.id)))]); pool = pool.filter(n => ownerOf(n.id) === who); // equal odds per girl
  const ORDER = ['UR', 'SSR', 'SR', 'R'];
  let r = Math.random() * 100, rar = 'R';
  if (NIGHT_FORCE) rar = NIGHT_FORCE;
  else for (const k of ORDER) { if (r < RARITY[k].w) { rar = k; break; } r -= RARITY[k].w; }
  for (const k of ORDER.slice(ORDER.indexOf(rar))) { const p = pool.filter(n => n.rar === k); if (p.length) return p[Math.floor(Math.random() * p.length)]; }
  return pool[0];
}
// one combined nightwear banner for every tutor (banners-data.js 'nightall'); items go to their owner's closet
const nightKind = () => 'nightall';
const nightOwned = (kind = nightKind()) => kind === 'rinnight' ? S.rinNights : kind === 'night' ? S.nights : [...S.nights, ...S.rinNights, ...S.mioOwned];
const nightPool = (kind = nightKind()) => Object.entries((bannerMonth()[kind] || { pool: {} }).pool).map(([id, rar]) => ({ ...[...NIGHTWEAR, ...RIN_NIGHTWEAR, ...MIO_NIGHTWEAR, ...AOI_VAL, ...RIN_VAL, ...MIO_VAL].find(n => n.id === id), rar })).filter(n => ART.has(n.sprite));
async function nightPull(n = 1, free = false, title, kind = nightKind()) { // kind 'valentine' = the Valentine banner (same pack code)
  const val = kind === 'valentine', lbl = val ? 'Valentine' : 'Nightwear';
  const pool = nightPool(kind); if (!pool.length) return toast(`The ${lbl.toLowerCase()} banner is still being made~`);
  const cost = n === 3 ? NIGHT_PULL3 : NIGHT_PULL;
  if (!free && S.yen < cost) return toast(`You need ${fmtYen(cost - S.yen)} more for that~`);
  if (!free) addYen(-cost);
  closeModals(true); stopSpeech(); hideChoices();
  const got = Array.from({ length: n }, () => rollNight(pool)); NIGHT_FORCE = null;
  if (n >= 3 && got.every(g => g.rar === 'R')) { const sr = pool.filter(x => x.rar !== 'R'); if (sr.length) got[n - 1] = sr[Math.floor(Math.random() * sr.length)]; }
  if (typeof applyPity === 'function') { const urs = pool.filter(x => x.rar === 'UR'); applyPity(kind, got.map(g => g.rar), (i) => { if (!urs.length) return false; got[i] = urs[Math.floor(Math.random() * urs.length)]; return true; }); } // real UR pity (extras.js)
  const seen = new Set(nightOwned(kind));
  const res = got.map(g => { const isNew = !seen.has(g.id); seen.add(g.id); return { item: g, isNew }; });
  const say = { SR: ["Ooh, cute pick~", "You have opinions about my pajamas? Noted."], SSR: ["This one? You have very specific taste~", "Oh my. Planning a sleepover, are we~?"], UR: ["…You actually pulled the full set. I'm blushing, okay? Don't look at me like that~", "The one I was hiding. Guess it's yours now~"] };
  const ncost = n === 3 ? NIGHT_PULL3 : NIGHT_PULL, nref = res.filter(r => !r.isNew).length * DUPE_REFUND;
  res.forEach(r => { if (r.isNew) (({ rin: S.rinNights, mio: S.mioOwned })[ownerOf(r.item.id)] || S.nights).push(r.item.id); }); store('nights', S.nights); store('rinNights', S.rinNights); store('mioOwned', S.mioOwned); // saved before the pack so a reload mid-pack keeps the paid pull
  const frag = fragGrant(kind); // banner photo piece: one per pull action
  const choice = await openPack({ title: title || (n === 3 ? `${lbl} Gacha ×3` : `${lbl} Gacha`), sub: val ? 'Valentine Pack' : 'Sleepover Pack', theme: 'night', pityStart: S.pity[kind] || 0, goLabel: n === 3 ? 'See them on her!' : 'Put it on her!',
    again: n === 10 ? null : { label: n === 3 ? 'Pull again ×3' : 'Pull again', price: fmtYen(ncost), ok: () => S.yen + nref >= ncost }, // crystal ten-pull: no paid repeat
    items: res.map((r, fi) => ({ rar: r.item.rar, name: r.item.name, img: r.item.gacha && ART.has(r.item.gacha) ? r.item.gacha : r.item.sprite, tag: r.isNew ? 'NEW!' : `+${fmtYen(DUPE_REFUND)}`, cut: r.item.rar !== 'R', owner: ownerOf(r.item.id), sub: `${TUTORS[ownerOf(r.item.id)].name} · ${lbl}`, say: ownerOf(r.item.id) === 'aoi' && isAoi() && say[r.item.rar] ? pick(say[r.item.rar]) : undefined })) });
  if (frag != null) await fragAfter(kind, frag);
  countBannerPulls(kind, res.map(r => r.item.rar));
  const dupes = res.filter(r => !r.isNew).length; if (dupes) addYen(dupes * DUPE_REFUND);
  const others = res.filter(r => r.isNew && ownerOf(r.item.id) !== S.tutor).length;
  if (others) toast(`${others} new ${lbl.toLowerCase()} item${others > 1 ? 's' : ''} went to the other girls' closets~`);
  const fresh = res.filter(r => r.isNew && ownerOf(r.item.id) === S.tutor).sort((a, b) => RANK[b.item.rar] - RANK[a.item.rar]);
  fresh.forEach(r => addBond(r.item.rar === 'UR' ? 20 : r.item.rar === 'SSR' ? 15 : r.item.rar === 'SR' ? 10 : 6, false));
  if (choice === 'again') return nightPull(n, false, undefined, kind);
  const resume = onNextFn;
  if (fresh.length) wearFresh(fresh[0].item.id, fresh[0].item.reveal, resume);
  else if (others) showLine(pick(["Those are for the other girls~ Don't tell them I looked.", "A set for someone else. Lucky them~"]), { expr: 'smug', onNext: resume || null });
  else showLine("Repeats~ Here's some yen back. Now stop picking my pajamas so seriously.", { expr: 'wink', onNext: resume || null });
}
// storm night: one free pull from the nightwear pool decides what she changes into (like the beach swimsuit pull)
async function stormPull() {
  const pool = nightPool('night'); if (!pool.length) return null;
  stopSpeech(); hideChoices();
  const item = rollNight(pool); NIGHT_FORCE = null;
  const isNew = !S.nights.includes(item.id);
  const say = { SR: ["Ooh, that one? Cute pick~", "Of everything in there, you chose that. Noted."], SSR: ["…That one? You have very specific taste~", "Oh my. You picked that for tonight~?"], UR: ["…Of all things, you pulled THAT. I'm blushing, okay? Don't turn around yet~", "The one I was hiding at the bottom of the bag… fine. It's yours now~"] };
  await openPack({ title: 'What will she change into?', sub: 'Overnight Bag', theme: 'night', goLabel: 'Put it on her!',
    items: [{ rar: item.rar, name: item.name, img: item.sprite, tag: isNew ? 'NEW!' : `+${fmtYen(DUPE_REFUND)}`, cut: item.rar !== 'R', sub: 'Aoi · Nightwear', say: say[item.rar] && pick(say[item.rar]) }] });
  if (isNew) { S.nights.push(item.id); store('nights', S.nights); addBond(item.rar === 'UR' ? 20 : item.rar === 'SSR' ? 15 : item.rar === 'SR' ? 10 : 6, false); }
  else addYen(DUPE_REFUND);
  return { item, isNew };
}
// the nightwear tab of the shop (systems.js renderShop calls it when shopTab is 'night')
function renderNightShop(kind = nightKind()) {
  $('shopYen').textContent = fmtYen(S.yen);
  document.querySelectorAll('[data-shop]').forEach(b => b.classList.toggle('on', b.dataset.shop === (kind === 'valentine' ? 'val' : 'night')));
  const owned = nightOwned(kind), val = kind === 'valentine';
  const pool = nightPool(kind), open = pool.length, B = bannerMonth()[kind] || {};
  let html = `<div class="gacha-banner night ${open ? 'art' : 'locked'}" style="${open ? `background-image:url(${B.img})` : ''}">`;
  if (open) {
    html += `<div class="gb-art">${(val ? pool.filter(n => n.rar === 'UR') : pool.slice(0, 3)).map(n => `<img src="${n.sprite}" alt="" loading="lazy" decoding="async">`).join('')}</div>
        <span class="gb-timer fixed">${bannerEndsIn(B)}</span><div class="gb-bar" title="UR 2% · SSR 10% · SR 30% · R 58%. The 3-pull guarantees an SR or better. Duplicates refund ${fmtYen(DUPE_REFUND)}."><b>${esc(B.title)}</b><small class="pity">UR pity ${S.pity[kind] || 0}</small>${polaChip(kind)}
        <div class="gb-btns"><button type="button" class="btn-primary" data-npull="1" data-nk="${kind}" ${S.yen < NIGHT_PULL ? 'disabled' : ''}>×1 ${YEN(NIGHT_PULL)}</button><button type="button" class="btn-primary" data-npull="3" data-nk="${kind}" ${S.yen < NIGHT_PULL3 ? 'disabled' : ''}>×3 ${YEN(NIGHT_PULL3)}</button></div></div>`;
  } else html += `<b>${val ? 'Valentine' : 'Nightwear'} Gacha</b><p>The ${val ? 'Valentine' : 'nightwear'} banner is still being made. Check back soon.</p>`;
  html += '</div>';
  // the grid lists only the current girl's nightwear; the banner pulls from all three
  const cat = (val ? [...AOI_VAL, ...RIN_VAL, ...MIO_VAL] : [...NIGHTWEAR, ...RIN_NIGHTWEAR, ...MIO_NIGHTWEAR]).filter(n => ownerOf(n.id) === S.tutor && (isAoi() || ART.has(n.sprite)));
  html += `<h3 class="grid-h">Collection <span>${cat.filter(n => owned.includes(n.id)).length} / ${cat.length}</span></h3>`;
  html += cat.map(n => { const own = owned.includes(n.id), art = ART.has(n.sprite), lk = own && wearLock(n.id);
    return `<div class="item rare r-${n.rar} ${own ? '' : 'locked'} ${lk ? 'locked-wear' : ''}"><div class="art tall">${art ? `<img src="${n.sprite}" alt="" loading="lazy" decoding="async" style="${own ? '' : 'filter:brightness(0) opacity(.35)'}">` : '<span class="soon">Art in progress</span>'}<span class="rar-chip r-${n.rar}">${n.rar}</span></div><b>${own || art ? esc(n.name) : '???'}</b>${lk ? wearLockBadge(n.id) : own && art ? `<button type="button" class="btn sm" data-wear="${n.id}">Wear</button>` : `<span class="meta">${own ? 'Owned' : 'Not pulled yet'}</span>`}</div>`; }).join('');
  $('shopGrid').innerHTML = html; bannerTimers();
}
// a free pull for each ticket (systems.js renderShop calls it after every tab)
function addTicketButtons() {
  const tix = S.tickets;
  $('shopTix').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 0 0-4V4H3z" fill="#ffc23d" stroke="#e09a00" stroke-width="1.5" stroke-linejoin="round" transform="translate(0 2)"/></svg>${tix}`;
  if (tix > 0) [['[data-gpull="1"]', 'gift'], ['[data-gacha="1"]', 'swim'], ['[data-npull="1"]', shopTab === 'val' ? 'val' : 'night']].forEach(([sel, kind]) => {
    const b = $('shopGrid').querySelector(sel); if (!b) return;
    b.insertAdjacentHTML('beforebegin', `<button type="button" class="btn-primary tix" data-ticket="${kind}">Use ticket ×1</button>`);
  });
}
$('shopGrid').addEventListener('click', (e) => {
  const tk = e.target.closest('[data-ticket]'), np = e.target.closest('[data-npull]');
  if (tk) { e.stopPropagation(); if (S.tickets < 1) return; S.tickets--; saveTix(); const k = tk.dataset.ticket; return k === 'gift' ? giftPull(1, true) : k === 'swim' ? shopPull(1, true) : k === 'val' ? nightPull(1, true, undefined, 'valentine') : nightPull(1, true); }
  if (np) { e.stopPropagation(); return nightPull(+np.dataset.npull, false, undefined, np.dataset.nk || undefined); }
}, true);

// ---------------------------------------------------------------- storm sleepover (bond Lv 4+)
function storm(on, heavy = true) {
  const el = $('storm'); el.classList.toggle('hidden', !on); el.classList.toggle('heavy', heavy);
  // indoors you hear the rain and see lightning through the window, but it doesn't rain in the room
  el.classList.toggle('indoor', !['beach', 'street'].includes(S.location));
  document.body.classList.toggle('storming', on);
  AUDIO.rain(on);
  clearInterval(storm.t);
  if (on) storm.t = setInterval(() => { if (Math.random() < .35) bolt(false); }, 7000);
}
function bolt(big = true) {
  const f = $('stormFlash'); f.classList.remove('on', 'big'); void f.offsetWidth; f.classList.add('on'); if (big) f.classList.add('big');
  setTimeout(() => sfx('thunder'), big ? 120 : 900);
}
function stormEligible() {
  if (tierOf() < 4) return false;
  if (!(isAoi() ? S.stormSeen : isMio() ? S.mioStormSeen : S.rinStormSeen)) return true;
  return sceneTime() === 'night' && Math.random() < .18;
}
async function offerStorm(then) {
  if (isMio()) return momoStorm(then);
  if (!isAoi()) return offerRinStorm(then);
  const first = !S.stormSeen;
  // outside only exists inside this scene: caught in the storm, soaked, she asks where to go
  const pre = { location: S.location, timeMode: S.timeMode }; S._preStorm = pre;
  const outBg = ART.has('bg/street-rain.webp') ? 'bg/street-rain.webp' : 'bg/street-night.webp';
  BACKGROUNDS.outside = { morning: outBg, sunset: outBg, night: ART.has('bg/street-night.webp') ? 'bg/street-night.webp' : outBg };
  const back = () => loadScene(() => { spriteOverride = null; S.location = pre.location; S.timeMode = pre.timeMode; S._preStorm = null; renderScene(true); renderSprite(); });
  await loadScene(() => { board.hide(); S.location = 'outside'; spriteOverride = 'sprites/aoi-rain.webp'; renderScene(true); renderSprite(); storm(true, true); }, [outBg]);
  bolt(false);
  showLine(first ? `Kyaa—! The trains just stopped, and I'm completely soaked… ${nm()}, where should we go?` : `Ugh, caught in the rain again… ${nm()}? Where should we go~?`, { expr: 'thinking' });
  showChoices([
    { tag: '⌂', label: first ? 'My place is close. Come on' : 'My place. Come on', onClick: () => { hideChoices(); stormNight(then); } },
    { tag: '☂', label: first ? "I'll walk you home in the rain" : 'Not tonight', onClick: () => { hideChoices();
      if (first) { bolt(); emote('sweat'); shy(); showLine("In THIS? We'd be swept away~ …Your place it is, then. Don't make it weird.", { expr: 'blush', onNext: () => stormNight(then) }); }
      else showLine("Fine~ I'll sit in the train station alone and think about what you did.", { expr: 'sad', onNext: async () => { storm(false); await back(); then(); } }); } }
  ]);
}
async function stormNight(then) {
  if (!isAoi()) return rinStormNight(then);
  const first = !S.stormSeen, prev = { location: (S._preStorm || S).location, timeMode: (S._preStorm || S).timeMode, outfit: S.outfit }, boardOn = !$('board').classList.contains('hidden'); S._preStorm = null;
  S.mode = 'event'; sessReset();
  await artReady;
  const room = ART.has('bg/apartment-night.webp');
  await loadScene(() => {
    board.hide(); S.timeMode = 'night';
    if (room) { BACKGROUNDS.apartment = { morning: ART.has('bg/apartment-morning.webp') ? 'bg/apartment-morning.webp' : 'bg/apartment-night.webp', sunset: 'bg/apartment-night.webp', night: 'bg/apartment-night.webp' }; S.location = 'apartment'; }
    spriteOverride = 'sprites/aoi-rain.webp'; // she comes in soaked
    renderScene(true); storm(true, true);
  }, room ? ['bg/apartment-night.webp'] : []);
  const hoodie = NIGHTWEAR[0], hoodieArt = ART.has(hoodie.sprite);
  const say = (lines) => new Promise(r => playScript(lines, r));
  await say([
    { expr: 'smug', text: "So this is where you live~ It's cleaner than I expected. Did you know I was coming?" },
    { expr: 'pout', text: "Ugh, I'm completely soaked. The rain went right through everything…" },
    { expr: 'thinking', text: "…Hm? Why are you so quiet all of a sudden? What are you staring at—" }
  ]);
  // inside now, still dripping: the wet off-shoulder look
  spriteOverride = 'sprites/aoi-house-wet.webp'; renderSprite();
  await sleep(900);
  // she realises her blouse went see-through
  spriteOverride = 'sprites/aoi-rain-cover.webp'; renderSprite(); nod(6);
  shy(); emote('sweat');
  await say([
    { expr: 'blush', text: "Eek—! D-DON'T LOOK!!!" },
    { expr: 'blush', text: "Gosh, this is SO embarrassing… Turn around! Eyes on the wall, right now!" },
    { expr: 'pout', text: "…You saw, didn't you. Don't answer that. Don't you dare answer that." },
    { expr: 'blush', text: "Just… give me something to wear. Reach into my overnight bag and grab whatever. And stay turned around until I say so!" }
  ]);
  const got = await stormPull();
  spriteOverride = null;
  let wear = got && got.item, wornLine;
  if (wear) {
    await new Promise(r => { const from = S.outfit; S.outfit = wear.id; changingRoom(from, r); });
    if (got.isNew) setTimeout(() => toast(`New nightwear: ${wear.name} (${S.nights.length}/${NIGHTWEAR.length})`, 3200), 400);
    const pre = wear.rar === 'UR' ? "A UR… of all the things in that bag. " : wear.rar === 'SSR' ? "You would pull this one~ " : '';
    wornLine = wear.id === hoodie.id ? "It's huge on me… and it smells like you. Don't say anything." : pre + wear.reveal;
  } else {
    // no nightwear art yet: fall back to the borrowed hoodie
    if (!S.nights.includes(hoodie.id)) { S.nights.push(hoodie.id); store('nights', S.nights); }
    if (hoodieArt) { await new Promise(r => { const from = S.outfit; S.outfit = hoodie.id; changingRoom(from, r); }); }
    else { sfx('rustle'); await sleep(1200); renderSprite(); }
    wornLine = hoodieArt ? "It's huge on me… and it smells like you. Don't say anything." : "Okay, I'm wearing your hoodie now. It's huge on me… and it smells like you. Don't say anything.";
  }
  bolt(true); await sleep(250); shy(); emote('sweat');
  await say([
    { expr: 'blush', text: wornLine },
    { expr: 'pout', text: "Kyaa—! …I wasn't scared. The thunder just surprised me. That's all. Stop smiling." },
    { expr: 'blush', text: "…Can I hold your arm for a bit? Just until it calms down." }
  ]);
  addBond(8);
  const pickOne = (items) => new Promise(r => showChoices(items.map(([tag, label, lines]) => ({ tag, label, onClick: () => { hideChoices(); heartsUp(4); sfx('heart'); playScript(lines, r); } }))));
  showLine("So… what do we do now, host~?", { expr: 'smug' });
  await pickOne([
    ['☕', 'Make her hot cocoa', [{ expr: 'laughing', text: "Hot cocoa? With marshmallows? Okay, you're officially my favorite person." }, { expr: 'blush', text: "…Don't look at me like that. I have a whipped-cream mustache, don't I." }]],
    ['▶', 'Put on a movie', [{ expr: 'smug', text: "A movie night~ Horror? Fine. But if I grab you, that's your fault." }, { expr: 'blush', text: "…I grabbed you. Twice. We're never speaking of this." }]],
    ['♡', "I'll keep you safe", [{ expr: 'blush', text: "Y-you'll keep me safe? From the thunder?" }, { expr: 'blush', text: "…That's so cheesy. Say it again." }]]
  ]);
  bolt(false);
  showLine("It's getting late… so. Sleeping arrangements.", { expr: 'thinking' });
  await pickOne([
    ['☾', "You take the bed, I'll take the couch", [{ expr: 'impressed', text: "Such a gentleman~ I'll allow it." }, { expr: 'blush', text: "…If the thunder gets loud, though, I'm coming to the couch. Fair warning." }]],
    ['▥', 'Share the futon, pillow wall in the middle', [{ expr: 'laughing', text: "A pillow wall? How very honorable of you~" }, { expr: 'wink', text: "I give it ten minutes before I knock it down. Goodnight, %n~" }]]
  ]);
  // night passes
  await new Promise(r => transition(() => { storm(false); S.timeMode = 'morning'; renderScene(true); r(); }));
  await sleep(500); sfx('chime');
  await say([
    { expr: 'smug', text: "Good morning, sleepyhead~ The storm's gone." },
    { expr: 'wink', text: "You talk in your sleep, by the way. You said my name. Twice." },
    { expr: 'blush', text: `Thank you for letting me stay, ${nm()}. Next time I'll bring my own pajamas… or maybe I'll just keep wearing yours~` }
  ]);
  addBond(20);
  S.tickets++; saveTix();
  if (first) { S.stormSeen = true; store('stormSeen', true); }
  await showResults({ kicker: 'Storm night', title: 'She stayed over', grade: 'S', rows: [['Bond', `+${SESS.bond}`], ['Gacha ticket', '+1'], ['Nightwear', first ? 'Gacha unlocked' : `${S.nights.length} / ${NIGHTWEAR.length}`]] });
  await loadScene(() => { S.location = prev.location; S.timeMode = prev.timeMode; S.outfit = prev.outfit; renderScene(true); renderSprite(); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
  if (first) toast('The Nightwear Gacha is unlocked in the shop.', 3600);
  S.mode = 'idle';
  then();
}
// Rin's storm night: same beats and sprite order as Aoi's, her own (kuudere) lines. Her nightwear comes from the rinnight pool.
async function offerRinStorm(then) {
  const first = !S.rinStormSeen;
  // same outside step as Aoi's: caught in the storm, soaked, then where to go
  const pre = { location: S.location, timeMode: S.timeMode }; S._preStorm = pre;
  const outBg = ART.has('bg/street-rain.webp') ? 'bg/street-rain.webp' : 'bg/street-night.webp';
  BACKGROUNDS.outside = { morning: outBg, sunset: outBg, night: outBg };
  const back = () => loadScene(() => { spriteOverride = null; S.location = pre.location; S.timeMode = pre.timeMode; S._preStorm = null; renderScene(true); renderSprite(); });
  await loadScene(() => { board.hide(); S.location = 'outside'; spriteOverride = 'rin/rin-rain.webp'; renderScene(true); renderSprite(); storm(true, true); }, [outBg, 'rin/rin-rain.webp']);
  bolt(false);
  showLine(first ? `${nm()}. The trains just stopped. All lines. …I don't have an umbrella that still works. Where do we go?` : `Another storm. ${nm()}, is your offer from last time still valid?`);
  showChoices([
    { tag: '⌂', label: first ? 'My place is close. Come on' : 'Of course. Come over', onClick: () => { hideChoices(); rinStormNight(then); } },
    { tag: '☂', label: first ? "I'll walk you home in the rain" : 'Not tonight', onClick: () => { hideChoices();
      if (first) { bolt(); emote('sweat'); showLine("In this? We'd both be soaked in under a minute. …Your place. Purely logistics.", { onNext: () => rinStormNight(then) }); }
      else showLine("Understood. I'll wait out the storm in the lab. It has coffee and no expectations.", { onNext: async () => { storm(false); await back(); then(); } }); } }
  ]);
}
async function rinStormNight(then) {
  const first = !S.rinStormSeen, prev = { location: (S._preStorm || S).location, timeMode: (S._preStorm || S).timeMode, rinOutfit: S.rinOutfit }, boardOn = !$('board').classList.contains('hidden'); S._preStorm = null;
  S.mode = 'event'; sessReset();
  await artReady;
  const room = ART.has('bg/apartment-night.webp');
  await loadScene(() => {
    board.hide(); S.timeMode = 'night';
    if (room) { BACKGROUNDS.apartment = { morning: ART.has('bg/apartment-morning.webp') ? 'bg/apartment-morning.webp' : 'bg/apartment-night.webp', sunset: 'bg/apartment-night.webp', night: 'bg/apartment-night.webp' }; S.location = 'apartment'; }
    spriteOverride = 'rin/rin-rain.webp';
    renderScene(true); storm(true, true);
  }, room ? ['bg/apartment-night.webp', 'rin/rin-rain.webp', 'rin/rin-house-wet.webp', 'rin/rin-rain-cover.webp'] : ['rin/rin-rain.webp', 'rin/rin-house-wet.webp', 'rin/rin-rain-cover.webp']);
  const say = (lines) => new Promise(r => playScript(lines, r));
  await say([
    "The forecast said 20%. Statistically I was unlucky.",
    "This umbrella lasted four seconds. I'm filing a complaint with the manufacturer.",
    "Your place is tidier than your notes. Interesting."
  ]);
  spriteOverride = 'rin/rin-house-wet.webp'; renderSprite();
  await say(["Give me a moment. My coat took most of it, but not all of it.", "…Why have you gone quiet? You're staring at—"]);
  spriteOverride = 'rin/rin-rain-cover.webp'; renderSprite(); nod(6);
  shy(); rinSticker(['explode', 'dont']);
  await say([
    "...Don't look. That's an instruction.",
    "I said DON'T LOOK! Turn around. Face the wall. Now!",
    "…You saw. Don't confirm it. I'm choosing not to have that data.",
    "My bag. Side pocket. Hand me whatever is in there and keep your eyes on the wall until I say so."
  ]);
  // one free pull from Rin's nightwear pool (same idea as Aoi's stormPull, Rin's own owned list and store key)
  const pool = nightPool('rinnight');
  let wear = null, isNew = false;
  if (pool.length) {
    stopSpeech(); hideChoices();
    wear = rollNight(pool); NIGHT_FORCE = null; isNew = !S.rinNights.includes(wear.id);
    await openPack({ title: 'What will she change into?', sub: 'Overnight Bag', theme: 'night', goLabel: 'Hand it to her',
      items: [{ rar: wear.rar, name: wear.name, img: wear.gacha && ART.has(wear.gacha) ? wear.gacha : wear.sprite, tag: isNew ? 'NEW!' : `+${fmtYen(DUPE_REFUND)}`, cut: wear.rar !== 'R', sub: 'Rin · Nightwear' }] });
    countBannerPulls('rinnight', [wear.rar]);
    if (isNew) { S.rinNights.push(wear.id); store('rinNights', S.rinNights); addBond(wear.rar === 'UR' ? 20 : wear.rar === 'SSR' ? 15 : wear.rar === 'SR' ? 10 : 6, false); }
    else addYen(DUPE_REFUND);
  }
  spriteOverride = null;
  if (wear) {
    await new Promise(r => { S.rinOutfit = wear.id; changingRoom(null, r); });
    if (isNew) setTimeout(() => toast(`New nightwear: ${wear.name} (${S.rinNights.length}/${RIN_NIGHTWEAR.length})`, 3200), 400);
  } else { sfx('rustle'); await sleep(1200); renderSprite(); }
  bolt(true); await sleep(250); emote('sweat');
  await say([
    wear && (wear.rar === 'UR' || wear.rar === 'SSR') ? "Of everything in that bag, you picked this. I'll be reviewing your judgment later." : "Acceptable. It's dry, which is the only metric that matters tonight.",
    "—! …That was close. The interval between flash and sound was under a second. I wasn't startled. I was calculating.",
    "…Sit closer. For thermal efficiency. Don't make it weird."
  ]);
  addBond(8);
  const pickOne = (items) => new Promise(r => showChoices(items.map(([tag, label, lines]) => ({ tag, label, onClick: () => { hideChoices(); heartsUp(4); sfx('heart'); playScript(lines, r); } }))));
  showLine("So. What's the plan, host?");
  await pickOne([
    ['☕', 'Make her hot cocoa', ["Cocoa. Not coffee. …A reasonable choice at this hour.", "…It's good. Don't look so pleased with yourself."]],
    ['▶', 'Put on a movie', ["A documentary, ideally. Fine, your pick. I'll fact-check it out loud.", "…I fell asleep on your shoulder for a minute. That never happened."]],
    ['♡', "I'll keep you safe", ["From weather? That's not how— …", "…Fine. Noted. Say it again, quieter."]]
  ]);
  bolt(false);
  showLine("It's late. We need to discuss sleeping arrangements like adults.");
  await pickOne([
    ['☾', "You take the bed, I'll take the couch", ["Efficient and polite. I accept.", "…If the thunder gets loud I may relocate. That's a weather contingency, not a request."]],
    ['▥', 'Share the futon, pillow wall in the middle', ["A pillow wall. A physical barrier with no structural integrity.", "…It'll be gone by midnight. Goodnight, %n."]]
  ]);
  await new Promise(r => transition(() => { storm(false); S.timeMode = 'morning'; renderScene(true); r(); }));
  await sleep(500); sfx('chime');
  await say([
    "Morning. The storm cleared at 4:12. I checked.",
    "You talk in your sleep. You said my name. I've decided not to analyze that.",
    `…Thank you for letting me stay, ${nm()}. I'll return the favor. Possibly.`
  ]);
  addBond(20);
  S.tickets++; saveTix();
  if (first) { S.rinStormSeen = true; store('rinStormSeen', true); }
  await showResults({ kicker: 'Storm night', title: 'She stayed over', grade: 'S', rows: [['Bond', `+${SESS.bond}`], ['Gacha ticket', '+1'], ['Nightwear', `${S.rinNights.length} / ${RIN_NIGHTWEAR.length}`]] });
  await loadScene(() => { S.location = prev.location; S.timeMode = prev.timeMode; S.rinOutfit = prev.rinOutfit; renderScene(true); renderSprite(); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
  S.mode = 'idle';
  then();
}
// Momo's storm: soaked outside and doesn't notice her blouse went see-through, then notices at your place
async function momoStorm(then) {
  const first = !S.mioStormSeen, boardOn = !$('board').classList.contains('hidden');
  const prev = { location: S.location, timeMode: S.timeMode };
  const outBg = ART.has('bg/street-rain.webp') ? 'bg/street-rain.webp' : 'bg/street-night.webp';
  BACKGROUNDS.outside = { morning: outBg, sunset: outBg, night: outBg };
  const say = (lines) => new Promise(r => playScript(lines, r));
  const restore = () => loadScene(() => { spriteOverride = null; storm(false); S.location = prev.location; S.timeMode = prev.timeMode; renderScene(true); renderSprite(); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
  S.mode = 'event'; sessReset();
  await loadScene(() => { board.hide(); S.location = 'outside'; spriteOverride = 'mio/mio-rain.webp'; renderScene(true); renderSprite(); storm(true, true); }, [outBg, 'mio/mio-rain.webp', 'mio/mio-rain-cover.webp']);
  bolt(false);
  await say([{ expr: 'laughing', text: `Ahaha! ${nm()}, look at us! We're sooo soaked! The trains stopped and everything!` }, { expr: 'laughing', text: "It's kind of fun though, right? Like a scene from a romance novel~!" }]);
  const go = await new Promise(r => { showLine("Soooo… where should we go?", { expr: 'thinking' }); showChoices([
    { tag: '⌂', label: 'My place is close. Come on', onClick: () => { hideChoices(); r(true); } },
    { tag: '☂', label: first ? "Let's wait it out at the station" : 'Not tonight', onClick: () => { hideChoices(); r(false); } }]); });
  if (!go && !first) { await say([{ expr: 'sad', text: "Okaaay… I'll go read at the station café. Text me!" }]); await restore(); S.mode = 'idle'; return then(); }
  if (!go) await say([{ expr: 'laughing', text: "The station's a ten minute run… your place is closer, isn't it? Hehe, race you!" }]);
  const room = ART.has('bg/apartment-night.webp');
  await loadScene(() => { S.timeMode = 'night'; if (room) S.location = 'apartment'; renderScene(true); }, room ? ['bg/apartment-night.webp', 'mio/mio-house-wet.webp'] : ['mio/mio-house-wet.webp']);
  await say([{ expr: 'laughing', text: "Wow, so this is your place! It's cute! You have so many books—" }, { expr: 'thinking', text: "…Hm? Why are you looking away all of a sudden? Is something on my—" }]);
  spriteOverride = 'mio/mio-house-wet.webp'; renderSprite();
  await sleep(900);
  spriteOverride = 'mio/mio-rain-cover.webp'; renderSprite(); shy(); nod(6); heartsUp(4);
  await say([{ expr: 'blush', text: "Kyaaaa?! M-my blouse! It's completely see-through!!" }, { expr: 'blush', text: "D-don't look! Was it like this the WHOLE way here?! Why didn't you tell me?!" }, { expr: 'blush', text: "…Towel. Please. And turn around until I say so. …Okay, you can peek a tiny bit. NO, I'm kidding!!" }]);
  await say([{ expr: 'blush', text: `…Thanks for letting me stay, ${nm()}. Today was embarrassing… but kind of the best.` }]);
  addBond(20); S.tickets++; saveTix();
  if (first) { S.mioStormSeen = true; store('mioStormSeen', true); }
  await showResults({ kicker: 'Storm night', title: 'Caught in the rain with Momo', grade: 'S', rows: [['Bond', `+${SESS.bond}`], ['Gacha ticket', '+1']] });
  await restore(); S.mode = 'idle'; then();
}

// ---------------------------------------------------------------- dev hooks
$('devNightUR').onclick = () => { closeModals(); hideChoices(); NIGHT_FORCE = 'UR'; nightPull(1, true, 'Dev · UR nightwear pull'); };
$('devStorm').onclick = () => { closeModals(); hideChoices(); offerStorm(() => offerStudy()); };
$('devTix').onclick = () => { S.tickets += 3; saveTix(); toast(`Tickets: ${S.tickets}`); };
$('devPhotos').onclick = () => { openScrap(1); };
renderTixDot();
