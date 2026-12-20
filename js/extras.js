/* Senpai Study Lounge — presentation: scene-change loading, swimsuit gacha, results cards,
   daily login stamp card, floating hearts. */
'use strict';

// ---------------------------------------------------------------- loading screen between scenes
async function loadScene(fn, assets = []) {
  const el = $('sceneLoad'), fill = $('slFill');
  sfx('whoosh');
  el.classList.remove('hidden', 'out'); fill.style.width = '0%'; LD.start(el);
  await sleep(260);
  const t0 = performance.now();
  // the page keeps turning while it loads, even when there is nothing to fetch
  // the bar creeps forward on its own while there is nothing left to fetch, so it never sits still
  const creep = setInterval(() => { const cur = parseFloat(fill.style.width) || 0; fill.style.width = Math.min(92, cur + (92 - cur) * .18) + '%'; }, 120);
  let done = 0; const list = assets.filter(Boolean), total = list.length + 1;
  const bump = () => { done++; fill.style.width = Math.max(parseFloat(fill.style.width) || 0, Math.round(100 * done / total)) + '%'; };
  await Promise.all(list.map(a => preload(a).then(bump)));
  try { fn && fn(); } catch (e) { console.error(e); }
  const wait = 850 - (performance.now() - t0); if (wait > 0) await sleep(wait);
  clearInterval(creep); bump(); fill.style.width = '100%';
  await sleep(320);
  el.classList.add('out'); await sleep(380); el.classList.add('hidden'); LD.stop(el);
}

// ---------------------------------------------------------------- floating hearts
function heartsUp(n = 5) {
  for (let i = 0; i < n; i++) {
    const h = document.createElement('div'); h.className = 'heart-up';
    h.style.left = (Math.random() * 160 - 80) + 'px'; h.style.animationDelay = (i * .09) + 's';
    h.style.setProperty('--s', (.6 + Math.random() * .7).toFixed(2));
    $('emotes').appendChild(h); setTimeout(() => h.remove(), 2200);
  }
}

// ---------------------------------------------------------------- session tally (for results cards)
// the voice the AI writes lesson explanations in, per tutor
const explainVoice = () => S.tutor === 'rin' ? 'a dry, precise voice, no flirting' : S.tutor === 'mio' ? 'a bright, cheerful voice (PG-13)' : 'a flirty-senpai voice (PG-13)';
// the curtain's peeking line, in each girl's voice
const peekLine = () => pick(S.tutor === 'mio' ? MIO_LINES.peek[0] : S.tutor === 'rin' ? ["No peeking.", "Don't. Turn around.", "Eyes off the curtain."] : LINES.peek);

const SESS = { yen: 0, bond: 0, right: 0, total: 0 };
function sessReset() { SESS.yen = 0; SESS.bond = 0; SESS.right = 0; SESS.total = 0; SESS.missed = []; if (typeof onSessReset === 'function') onSessReset(); }
function gradeOf(p) { return p >= .95 ? 'S' : p >= .8 ? 'A' : p >= .6 ? 'B' : 'C'; }
// the celebration line under the grade, by tutor and grade ('none' for ungraded results)
const RES_LINES = {
  aoi: { S: ["Flawless~ I'm so proud I might have to reward you properly.", "Perfect. Don't let it go to your head… okay, let it a little."], A: ["So close! You're really getting it~", "Nice work~ One more round and you'll have me blushing."], B: ["Not bad! Next time we'll aim higher together~", "You passed! I'll be right here for the rematch."], C: ["It's okay~ Mistakes are how we get closer. Let's try again.", "Rough one. We'll go over it together, no pressure."], none: ["Lesson done~ Thanks for spending it with me.", "All covered. Take a breather, you earned it."] },
  rin: { S: ["Full marks. Acceptable. …Better than acceptable.", "Perfect. I won't say it twice."], A: ["Strong. One slip. Find it.", "Close. Not quite. Good."], B: ["Passing. Barely. Review the misses.", "Adequate. Do better next time."], C: ["Weak. Read it again, then come back.", "Not there yet. Again, from the top."], none: ["Done. Now let's see what stuck.", "The material is covered. Good."] },
  mio: { S: ["Perfect!! I'm so happy for you!", "Full marks! You're amazing, I'm gonna scream!"], A: ["So close! You totally got this~ Ganbatte!", "Great job! One tiny slip and you've got it next time!"], B: ["You passed! Ganbatte, let's go again later~", "Nice effort! We'll crush the rest together!"], C: ["Hey, it's okay! Ups and downs are part of it~", "Don't worry! We'll review it together, okay?"], none: ["Lesson done! Yay, you finished~", "All done! Take a little break, you earned it!"] }
};
function showResults({ kicker, title, grade, rows }) {
  return new Promise(res => {
    stopSpeech();
    const el = $('results');
    $('resKicker').textContent = kicker; $('resTitle').textContent = title;
    const g = $('resGrade'); g.textContent = grade || ''; g.className = 'r-grade g-' + (grade || 'none');
    const gk = grade && grade !== '—' ? grade : 'none';
    $('resLine').textContent = pick((RES_LINES[S.tutor] || RES_LINES.aoi)[gk]);
    $('resRows').innerHTML = rows.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('');
    if (typeof resultsExtra === 'function') resultsExtra(el, grade); // studyloop.js: XP tally + study rank
    el.classList.remove('hidden'); sfx(grade === 'S' ? 'pullSSR' : grade === 'A' ? 'pullSR' : 'pullR');
    $('resGo').onclick = () => { sfx('click'); el.classList.add('hidden'); res(); };
  });
}

// ---------------------------------------------------------------- hanko stamp: drops, thuds, leaves a red seal
const hankoSeal = () => `<span class="seal"><b>${TUTORS[S.tutor].kanji}</b></span>`;
const HANKO_TOOL = `<svg class="ht-svg" viewBox="0 0 100 112" aria-hidden="true">
  <defs>
    <linearGradient id="htWood" x1="0" x2="1"><stop offset="0" stop-color="#6b3f1f"/><stop offset=".35" stop-color="#c88b55"/><stop offset=".55" stop-color="#e0a56c"/><stop offset="1" stop-color="#7a4826"/></linearGradient>
    <linearGradient id="htBrass" x1="0" x2="1"><stop offset="0" stop-color="#8a6a1e"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#8a6a1e"/></linearGradient>
    <linearGradient id="htRub" x1="0" x2="1"><stop offset="0" stop-color="#8e1023"/><stop offset=".4" stop-color="#e2465b"/><stop offset="1" stop-color="#8e1023"/></linearGradient>
  </defs>
  <ellipse cx="50" cy="16" rx="30" ry="14" fill="url(#htWood)"/>
  <path d="M26 20 C29 32 29 44 28 62 L72 62 C71 44 71 32 74 20 Z" fill="url(#htWood)"/>
  <g stroke="#5a3218" stroke-opacity=".35" fill="none" stroke-width="1.2"><path d="M38 28 C39 42 39 52 38 60"/><path d="M47 26 C48 42 48 52 47 60"/><path d="M60 27 C59 42 59 52 61 60"/></g>
  <ellipse cx="50" cy="12" rx="18" ry="6" fill="#fff" opacity=".18"/>
  <rect x="25" y="58" width="50" height="12" rx="3" fill="url(#htBrass)"/>
  <path d="M20 70 H80 V100 Q80 108 72 108 H28 Q20 108 20 100 Z" fill="url(#htRub)"/>
  <rect x="24" y="74" width="52" height="3" rx="1.5" fill="#fff" opacity=".25"/>
</svg>`;
function hankoOn(target, shakeEl, minSize = 56) {
  return new Promise(res => {
    const r = target.getBoundingClientRect(), size = Math.max(minSize, r.width * 1.3);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const shadow = document.createElement('div'); shadow.className = 'hanko-shadow';
    Object.assign(shadow.style, { left: cx + 'px', top: cy + 'px', width: size * 1.05 + 'px', height: size * .9 + 'px' });
    const tool = document.createElement('div'); tool.className = 'hanko-tool';
    Object.assign(tool.style, { left: cx + 'px', top: cy + 'px' }); tool.style.setProperty('--hs', size + 'px');
    tool.innerHTML = HANKO_TOOL;
    document.body.append(shadow, tool);
    requestAnimationFrame(() => { tool.classList.add('hover'); shadow.classList.add('hover'); });
    setTimeout(() => { sfx('hankoAir'); tool.classList.add('down'); shadow.classList.add('down'); }, 160);
    setTimeout(() => {
      tool.classList.add('press'); sfx('hanko');
      const host = target.closest('.stamp, .day') || target; host.classList.add('inked');
      target.querySelector('.seal')?.remove();
      target.insertAdjacentHTML('beforeend', hankoSeal().replace('class="seal"', 'class="seal wet"'));
      const ring = document.createElement('i'); ring.className = 'ink-ring'; target.appendChild(ring); setTimeout(() => ring.remove(), 700);
      const sh = shakeEl;
      if (sh) { sh.classList.remove('thud'); void sh.offsetWidth; sh.classList.add('thud'); setTimeout(() => sh.classList.remove('thud'), 400); }
    }, 460);
    setTimeout(() => { tool.classList.remove('press'); tool.classList.add('rock'); }, 560);
    setTimeout(() => { tool.classList.add('up'); shadow.classList.add('up'); target.querySelector('.seal.wet')?.classList.add('dry'); }, 860);
    setTimeout(() => { tool.remove(); shadow.remove(); res(); }, 1300);
    // ink splatters out from the seal the moment it lands
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => {
      const dots = [];
      for (let i = 0; i < 9; i++) {
        const d = document.createElement('span'); d.className = 'ink-dot';
        const a = Math.random() * Math.PI * 2, dist = 18 + Math.random() * 16;
        d.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(1) + 'px'); d.style.setProperty('--dy', (Math.sin(a) * dist).toFixed(1) + 'px');
        d.style.setProperty('--s', (2 + Math.random() * 5).toFixed(1) + 'px');
        target.appendChild(d); dots.push(d);
      }
      setTimeout(() => dots.forEach(d => d.classList.add('fadeout')), 900);
      setTimeout(() => dots.forEach(d => d.remove()), 1800);
    }, 465);
  });
}

// ---------------------------------------------------------------- daily login stamp card
function showDaily(ci) {
  return new Promise(res => {
    const el = $('daily'); const today = dayNum(dateStr()); const set = new Set(S.days.map(dayNum));
    const days = []; for (let k = 6; k >= 0; k--) days.push(today - k);
    const label = (n) => new Date(n * 864e5).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    $('dayStamps').innerHTML = days.map((d, i) => `<div class="stamp ${set.has(d) ? 'got' : ''} ${d === today ? 'today' : ''} ${set.has(d) && d !== today ? 'inked' : ''}"><small>${label(d)}</small><i>${set.has(d) && d !== today ? hankoSeal() : ''}</i></div>`).join('');
    $('dayStreak').textContent = `${ci.streak}-day streak`;
    $('dayReward').textContent = `+${fmtYen(ci.reward)}`;
    $('dayExtra').textContent = ci.milestone ? `${ci.milestone.d}-day bonus: +${fmtYen(ci.milestone.yen)} · +${ci.milestone.bond} bond` : (ci.streak > 1 ? `Tomorrow: +${fmtYen(100 + 20 * Math.min(ci.streak + 1, 10))}` : 'Come back tomorrow to start a streak');
    if (typeof dailyExtra === 'function') dailyExtra(ci, el);
    el.classList.remove('hidden');
    setTimeout(() => { const t = el.querySelector('.stamp.today i'); if (t) hankoOn(t, el.querySelector('.r-card')); }, 550);
    $('dayGo').onclick = () => { sfx('coin'); el.classList.add('hidden'); res(); };
  });
}

// ---------------------------------------------------------------- swimsuit gacha
const RARITY = {
  R:   { w: 60, color: '#58b4ff', stars: 3, sfx: 'pullR' },
  SR:  { w: 30, color: '#c26bff', stars: 4, sfx: 'pullSR' },
  SSR: { w: 8, color: '#ffbe2e', stars: 5, sfx: 'pullSSR' },
  UR:  { w: 2, color: '#ff7ad9', stars: 6, sfx: 'pullUR' } // its own fanfare (audio.js)
};
const TOP = { SSR: 1, UR: 1 }; // the big-moment rarities
const SWIM_RARITY = { 'swim-a1': 'R', 'swim-a2': 'R', 'swim-a3': 'R', 'swim-a5': 'R', 'swim-a4': 'SR', 'swim-b2': 'SR', 'swim-b4': 'SR', 'swim-b5': 'SR', 'swim-b1': 'SSR', 'swim-b3': 'SSR', 'swim-ur1': 'UR' }; // catalog rarity for the shop grid; pulls use the schedule
const DUPE_REFUND = 500;
// the banners for the month (js/banners-data.js); end defaults to the month's last day
function bannerMonth(now = new Date()) {
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, keys = Object.keys(BANNER_SCHEDULE).sort();
  const k = keys.filter(x => x <= key).pop() || keys[0], [y, m] = k.split('-').map(Number), last = `${k}-${new Date(y, m, 0).getDate()}`;
  // no entry for this month: the last month's banners have ended, so nothing is pullable (strict exclusivity)
  const ended = k < key;
  const out = Object.fromEntries(Object.entries(BANNER_SCHEDULE[k]).map(([kind, b]) => [kind, { end: last, ...b, ...(ended ? { pool: {} } : {}) }]));
  // dated banner, not part of the monthly schedule: after its end day it closes with an empty pool (like an ended month)
  out.valentine = now > new Date(VALENTINE_BANNER.end + 'T23:59:59.999') ? { ...VALENTINE_BANNER, pool: {}, feature: [] } : VALENTINE_BANNER;
  return out;
}
// Aoi's swim banner or Rin's (rinswim): the same pull code serves both; each keeps its own owned list and pity
const bannerKind = () => isAoi() ? 'swim' : 'rinswim';
const catalogOf = (kind) => kind === 'rinswim' ? RIN_SWIMSUITS : kind === 'beach' ? [...SWIMSUITS, ...RIN_SWIMSUITS, ...MIO_SWIMSUITS] : SWIMSUITS;
// whose closet an item goes to, from its id prefix
const ownerOf = (id) => id.startsWith('rin-') ? 'rin' : id.startsWith('mio-') ? 'mio' : 'aoi';
const OWNED_KEY = { aoi: ['swims', 'swimsuitsSeen'], rin: ['rinOwned', 'rinOwned'], mio: ['mioOwned', 'mioOwned'] };
const ownedOf = (kind) => kind === 'beach' ? [...S.swims, ...S.rinOwned, ...S.mioOwned] : kind === 'rinswim' ? S.rinOwned : S.swims;
function addOwned(id) { const [k, key] = OWNED_KEY[ownerOf(id)]; S[k].push(id); store(key, S[k]); }
// ---------------------------------------------------------------- wear locks
// Pulled outfits stay in the closet until their scene (Aoi) or bond level (Rin, Momo) is reached.
const WEAR_LV = { beach: 6, sleepover: 4 }; // bond tiers: Soulmates (beach episode), Sweethearts (storm sleepover)
const sceneOf = (id) => /^(swim-|rin-swim-|mio-swim-)/.test(id) ? 'beach' : /^(night-|rin-night-|mio-night-)/.test(id) ? 'sleepover' : null;
function wearLock(id) {
  const scene = sceneOf(id); if (!scene) return null;
  const owner = ownerOf(id), lv = WEAR_LV[scene];
  const open = owner === 'aoi' ? (scene === 'beach' ? S.beachSeen : S.stormSeen) : tierOf(S.bond[owner] || 0) >= lv;
  return open ? null : { lv, scene };
}
const lockText = (id, k) => ownerOf(id) === 'aoi' ? `Unlocks after the ${k.scene === 'beach' ? 'beach trip' : 'sleepover'}` : `Unlocks at Lv ${k.lv} (${k.scene})`;
const wearLockBadge = (id) => { const k = wearLock(id); return `<span class="lock wear-lock">${lockText(id, k)}</span>`; };
const WEAR_NO = {
  aoi: { beach: ["Not yet~ Save that for the beach episode. You'll have to earn it first.", "Ah-ah~ Not until we've been to the beach together."], sleepover: ["Not yet~ That one's for a night I stay over. Get closer first.", "Patience~ I'll wear it when you've earned a sleepover."] },
  rin: { beach: ["Not yet. We aren't there yet. Get closer first.", "No. Not until our bond is further along."], sleepover: ["Not yet. That's for later. Keep studying.", "No. You haven't earned that one."] },
  mio: { beach: ["Eh? Not yet! We haven't been to the beach together. Get closer and I'll wear it!", "Ah, not yet! Keep studying with me and it'll be time~"], sleepover: ["Eh? Not yet! Get closer to me first, okay~", "Not yet! I'll wear it once we're closer, promise!"] }
};
const WEAR_SAVED = { aoi: "I'll keep this one for you. Get closer and I'll put it on~", rin: "Saved to the closet. It stays there until you've earned it.", mio: "Saved to my closet! I'll wear it once we're closer, promise~" };
// refuse a locked outfit in character (the wardrobe tile stays tappable so the player learns why)
function refuseWear(lock) { return showLine(pick(WEAR_NO[S.tutor][lock.scene]), { expr: 'pout', onNext: onNextFn || null }); }
// a fresh pull wears itself only when it is unlocked; a locked one is saved to the closet with a toast
function wearFresh(id, line, resume) {
  const lk = wearLock(id);
  if (!lk) return wearOutfit(id, line);
  toast(`Saved to closet — ${lockText(id, lk).toLowerCase()}`, 3200);
  showLine(WEAR_SAVED[S.tutor], { expr: 'wink', onNext: resume || null });
}
// Rin's items only enter the pool once their art exists (same probe filter as nightwear)
let SWIM_ONLY = null; // dev beach pull for Rin/Momo: while set, the pool keeps only that girl's suits (systems.js friendBeach)
const swimPool = (kind = bannerKind()) => Object.entries(bannerMonth()[kind].pool).map(([id, rar]) => ({ ...catalogOf(kind).find(s => s.id === id), rar })).filter(s => (ownerOf(s.id) !== 'rin' || ART.has(s.sprite)) && (!SWIM_ONLY || ownerOf(s.id) === SWIM_ONLY));
// "Ends in 20 days" counted from today to the banner's end date
function bannerEndsIn(b, now = new Date()) {
  const d = Math.round((new Date(b.end + 'T00:00') - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return d > 1 ? `Ends in ${d} days` : d === 1 ? 'Ends tomorrow' : 'Ends today';
}
function rollSwim(pool = swimPool()) {
  // equal odds per girl: pick whose outfit first, then roll rarity inside her outfits
  const who = pick([...new Set(pool.map(s => ownerOf(s.id)))]); pool = pool.filter(s => ownerOf(s.id) === who);
  const ORDER = ['UR', 'SSR', 'SR', 'R'];
  let r = Math.random() * 100, rar = 'R';
  for (const k of ORDER) { if (r < RARITY[k].w) { rar = k; break; } r -= RARITY[k].w; }
  for (const k of ORDER.slice(ORDER.indexOf(rar))) { const p = pool.filter(s => s.rar === k); if (p.length) return { suit: pick(p), rar: k }; }
  return { suit: pool[0], rar: pool[0].rar };
}
// ---------------------------------------------------------------- card-pack opening
// items: [{ rar, name, img | icon, tag }]. Tear the pack, cards shuffle, deal out, tap to flip.
const HEART_PATH = '<path d="M16 29S1 19.6 1 9.6C1 4.8 4.8 1 9.4 1c2.8 0 5.2 1.4 6.6 3.6C17.4 2.4 19.8 1 22.6 1 27.2 1 31 4.8 31 9.6 31 19.6 16 29 16 29z"/>';
const RANK = { R: 0, SR: 1, SSR: 2, UR: 3 };
function packCard(it) {
  const R = RARITY[it.rar], owner = it.owner || S.tutor;
  const art = it.img ? `<img src="${it.img}" alt="" width="300" height="400" decoding="async">` : `<span class="pc-icon"><svg viewBox="0 0 64 64">${it.icon}</svg></span>`;
  return `<div class="pk-card r-${it.rar}" data-rar="${it.rar}" data-owner="${owner}" style="--rc:${R.color}"><div class="pc-inner">
    <div class="pc-face pc-back"></div>
    <div class="pc-face pc-front">${art}<span class="pc-frame"></span><span class="pc-rar">${it.rar}</span>
      <span class="pc-foot"><span class="pc-stars">${'<i></i>'.repeat(R.stars)}</span><b${String(it.name || '').length > 18 ? ' class="long"' : ''}>${esc(it.name)}</b></span>${it.tag ? `<span class="pc-tag ${it.tag === 'NEW!' ? 'is-new' : 'is-dupe'}" data-t="${esc(it.tag)}">${esc(it.tag)}</span>` : ''}${it.frag ? '<span class="pc-frag" title="Polaroid fragment!"></span>' : ''}<span class="pc-shine"></span></div>${TOP[it.rar] ? '<span class="pc-ring"></span>' : ''}
  </div></div>`;
}
const clickOnce = (...els) => new Promise(res => { const h = () => { els.forEach(e => e.removeEventListener('click', h)); res(); }; els.forEach(e => e.addEventListener('click', h)); });
async function openPack({ title, sub, items, goLabel = 'Collect', theme = 'gift', again = null, pkArt = null, note = '', pityStart = null }) {
  const el = $('pack'), pack = $('pkPack'), wrap = $('pkCards'), hint = $('pkHint');
  urN = 0; urSkip = false; urGen++;
  await new Promise(requestAnimationFrame); // let the caller's closeModals paint before the pack DOM is built (two short tasks, not one long one)
  const best = items.reduce((a, b) => RANK[b.rar] > RANK[a] ? b.rar : a, 'R');
  el.style.setProperty('--rc', RARITY[best].color);
  el.dataset.theme = theme; $('pkBeam').className = 'pk-beam'; $('pkConfetti').innerHTML = ''; $('pkCut').classList.add('hidden');
  $('pkTitle').textContent = title; $('pkSub').textContent = sub; $('pkCount').textContent = '×' + items.length;
  pack.className = 'pk-pack' + (TOP[best] && Math.random() < .5 ? ' hot' : '');
  const art = $('pkArt'); art.className = 'pk-art'; art.src = 'portrait.webp';
  // Rin's packs showed Aoi's portrait and name
  document.querySelector('.pk-logo b').textContent = TUTORS[S.tutor].name; if (!isAoi()) art.src = TUTORS.rin.sprite;
  if (theme === 'swim') { art.src = pkArt || 'sprites/aoi-swim-b4.webp'; art.className = 'pk-art full'; }
  art.decoding = 'async'; // explicit size only where known (a wrong ratio would stretch it)
  const dim = theme === 'swim' ? [1280, 1640] : art.src.includes('portrait') ? [646, 1100] : null;
  dim ? (art.width = dim[0], art.height = dim[1]) : (art.removeAttribute('width'), art.removeAttribute('height'));
  $('pkShards').innerHTML = '';
  pack.classList.add('pk-n' + (items.length > 3 ? 10 : items.length)); // the owner's foil wrappers: 1, 3 and 10
  pack.disabled = false;
  wrap.className = 'pk-cards n' + (items.length > 3 ? 10 : items.length);
  await new Promise(requestAnimationFrame); // card markup in its own task
  wrap.innerHTML = items.map(packCard).join('');
  items.forEach(it => it.img && preload(it.img));
  hint.textContent = 'Click to tear'; hint.classList.remove('hidden', 'gx-note');
  $('pkGo').classList.add('hidden'); $('pkAgain').classList.add('hidden'); $('pkSkip').classList.add('hidden'); $('pkGo').textContent = goLabel;
  // v17: decode the pack art and card pictures before anything moves, and let the first frame paint
  // before the fly-in starts, so the opening animation doesn't stall on image decoding
  const dec = (im) => (im && im.decode ? im.decode().catch(() => {}) : null);
  wrap.querySelectorAll('img').forEach(dec);
  await Promise.race([dec(art), sleep(400)]);
  el.classList.remove('hidden', 'revealed'); document.body.classList.add('pk-open');
  if (typeof hypePackStart === 'function') hypePackStart({ items, pityStart }); // hype.js: pity chip, shard counter, Skip on repeat pulls
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  await sleep(30); pack.classList.add('in');
  // 1. tear (the pack tilts toward the pointer until then)
  const tilt = pack.querySelector('.pk-tilt');
  const onMove = (e) => { const r = pack.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    tilt.style.setProperty('--ry', (x * 22).toFixed(1) + 'deg'); tilt.style.setProperty('--rx', (-y * 16).toFixed(1) + 'deg'); tilt.style.setProperty('--gx', (50 + x * 90) + '%'); tilt.style.setProperty('--gy', (50 + y * 90) + '%'); };
  el.addEventListener('pointermove', onMove);
  await clickOnce(pack, hint);
  el.removeEventListener('pointermove', onMove); tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg');
  pack.disabled = true; hint.classList.add('hidden');
  // the pack shakes harder and harder (stronger for SSR/UR), then the slit lights up and it tears
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) { if (typeof ssBuildUp === 'function') await ssBuildUp(best, pack, tilt); /* gacha-ss.js: the glow climbs rarity by rarity */ else { tilt.style.setProperty('--sk', { R: 3, SR: 4, SSR: 6, UR: 8 }[best] + 'px'); pack.classList.add('shake'); sfx('charge'); await sleep(460); pack.classList.remove('shake'); } }
  pack.classList.add('slit'); await sleep(180);
  sfx('tear'); pack.classList.add('torn'); foilShards(); tearBurst(best);
  // a beam of light shoots out in the colour of the best card inside
  await sleep(220);
  $('pkBeam').style.setProperty('--bc', RARITY[best].color);
  $('pkBeam').className = 'pk-beam on b-' + best; sfx(TOP[best] ? 'charge' : 'whoosh');
  if (TOP[best]) { await sleep(450); flashScreen(); el.classList.add('quake'); setTimeout(() => el.classList.remove('quake'), 600); }
  await sleep(TOP[best] ? 500 : 650);
  $('pkBeam').classList.add('fade');
  // 2. stack the cards in the middle, then shuffle
  const cards = [...wrap.children], box = wrap.getBoundingClientRect();
  cards.forEach((c, i) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--sx', (box.left + box.width / 2 - (r.left + r.width / 2)) + 'px');
    c.style.setProperty('--sy', (box.top + box.height / 2 - (r.top + r.height / 2)) + 'px');
    c.style.setProperty('--sr', (Math.random() * 10 - 5).toFixed(1) + 'deg');
    c.style.zIndex = i;
  });
  wrap.classList.add('stacked', 'rise'); void wrap.offsetWidth; wrap.classList.add('show', 'emerging');
  requestAnimationFrame(() => wrap.classList.remove('rise')); sfx('whoosh');
  setTimeout(() => pack.classList.add('gone'), 260);
  await sleep(640); wrap.classList.remove('emerging');
  if (items.length > 1) { wrap.classList.add('shuffle'); sfx('shuffle'); const ac = new AbortController(); /* abort: a timed-out wait left one click listener per pull on #pkCards */ await Promise.race([sleep(1150), new Promise(r => wrap.addEventListener('click', r, { once: true, signal: ac.signal }))]); ac.abort(); wrap.classList.remove('shuffle'); }
  else { wrap.classList.add('spin'); sfx('roll'); await sleep(900); wrap.classList.remove('spin'); }
  // 3. deal
  cards.forEach((c, i) => { c.style.transitionDelay = (i * 75) + 'ms'; setTimeout(() => sfx('deal'), i * 75); });
  wrap.classList.remove('stacked');
  await sleep(550 + cards.length * 75);
  cards.forEach(c => c.style.transitionDelay = '');
  // 4. flip
  let left = cards.length;
  hint.textContent = cards.length > 1 ? 'Tap the cards to flip them' : 'Tap to reveal'; hint.classList.remove('hidden');
  if (cards.length > 1) $('pkSkip').classList.remove('hidden');
  const flip = async (c, i) => {
    if (c.dataset.state) return; c.dataset.state = '1';
    const rar = items[i].rar;
    if (rar === 'UR') await urMoment(c, items[i].tag === 'NEW!'); // a new UR keeps its moment even after Skip all
    else if (rar !== 'R') { c.classList.add('charge'); if (TOP[rar]) { sfx('charge'); c.style.setProperty('--tease', RARITY.SR.color); await sleep(650); c.classList.add('gold'); } await sleep(380); }
    c.classList.remove('charge'); c.classList.add('flip'); sfx(rar === 'R' ? 'flip' : RARITY[rar].sfx);
    if (typeof hypeOnFlip === 'function') hypeOnFlip(c, items[i]); // hype.js: pity tick, duplicate shards
    if (TOP[rar]) { heartsUp(4); confetti(); }
    if (items[i].cut) { await sleep(650); await cutIn(items[i]); }
    if (--left === 0) {
      hint.classList.add('hidden'); $('pkSkip').classList.add('hidden');
      await sleep(600); el.classList.add('revealed'); if (typeof payoffSummary === 'function') payoffSummary(items); if (note) { hint.textContent = note; hint.classList.remove('hidden'); hint.classList.add('gx-note'); } $('pkGo').classList.remove('hidden');
      if (again) { const ok = again.ok(); const b = $('pkAgain'); b.innerHTML = `${esc(again.label)}<small>${esc(again.price)}</small>`; b.disabled = !ok; b.title = ok ? '' : 'Not enough yen'; b.classList.remove('hidden'); }
    }
  };
  cards.forEach((c, i) => c.onclick = () => flip(c, i));
  el.onclick = (ev) => { // tap empty space: flip the next card, unless a card is mid-reveal
    if (ev.target.closest('button,.pk-card,#pkCut,.hy-bar') || wrap.classList.contains('stacked') || $('pkGo').classList.contains('hidden') === false) return;
    if (cards.some(c => c.classList.contains('charge') || (c.dataset.state && !c.classList.contains('flip')))) return;
    const i = cards.findIndex(c => !c.dataset.state); if (i >= 0) flip(cards[i], i);
  };
  $('pkSkip').onclick = async () => { $('pkSkip').classList.add('hidden'); urSkip = true; urClear(); for (let i = 0; i < cards.length; i++) { if (!cards[i].dataset.state) { const p = flip(cards[i], i); if (items[i].cut) await p; else await sleep(items[i].rar === 'R' ? 110 : 700); } } };
  const choice = await new Promise(res => { $('pkGo').onclick = () => res('go'); $('pkAgain').onclick = () => { if (!$('pkAgain').disabled) res('again'); }; });
  $('pkGo').onclick = $('pkAgain').onclick = el.onclick = null;
  if (typeof hypePackEnd === 'function') hypePackEnd();
  if (typeof payoffPackEnd === 'function') payoffPackEnd(items); // payoff.js: queue the new-UR follow-up line, drop the summary row
  sfx('click');
  if (choice === 'go') { el.classList.add('hidden'); document.body.classList.remove('pk-open'); squash(); }
  return choice;
}

// UR moment: the stage dims, a rainbow shockwave leaves the card, a 0.6s hold, then the caller flips it
// ur-on is shared by every UR in the pack: a counter, so the first UR's timer can't clear it under the second; urGen voids timers after Skip all
let urN = 0, urSkip = false, urGen = 0;
function urClear() { urGen++; urN = 0; const w = $('pkCards'); w.classList.remove('ur-on'); $('pack').querySelectorAll('.gx-dim').forEach(d => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }); }
async function urMoment(c, fresh = false) {
  const el = $('pack'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, skip = urSkip && !fresh;
  if (!skip && typeof hypeUrTease === 'function') await hypeUrTease(c, fresh); // hype.js: slow-motion "almost" before the rainbow
  c.classList.add('charge', 'gold'); c.style.setProperty('--tease', RARITY.UR.color); sfx('charge');
  if (calm) return sleep(500);
  if (skip) return; // Skip all: no dim for the cards still to flip
  const wrap = c.parentElement, dim = document.createElement('i'), gen = urGen; dim.className = 'gx-dim'; el.appendChild(dim);
  urN++; wrap.classList.add('ur-on'); void dim.offsetWidth; dim.classList.add('on');
  await sleep(380);
  if (typeof juiceShake === 'function') juiceShake(3); // juice.js: the screen kicks as the UR rings go out
  const r = c.getBoundingClientRect(), st = el.getBoundingClientRect();
  for (let k = 0; k < 2; k++) setTimeout(() => { const ring = document.createElement('i'); ring.className = 'gx-urring';
    ring.style.left = (r.left - st.left + r.width / 2) + 'px'; ring.style.top = (r.top - st.top + r.height / 2) + 'px'; el.appendChild(ring); setTimeout(() => ring.remove(), 1300); }, k * 140);
  if (typeof GFX !== 'undefined') { const [x, y] = GFX.center(c); GFX.spark(x, y, ['#ffffff', ...GFX.colsOf('UR')], { n: 60, speed: 800, life: .8, size: 2 }); }
  await sleep(600);
  setTimeout(() => { dim.classList.remove('on'); setTimeout(() => dim.remove(), 500); if (gen === urGen && --urN <= 0) { urN = 0; wrap.classList.remove('ur-on'); } }, 700);
}
// expanding rings from the tear line in the colour of the top card (UR = rainbow)
function tearBurst(rar) {
  const box = $('pkShards'), r = $('pkPack').getBoundingClientRect(), st = $('pack').getBoundingClientRect();
  for (let k = 0; k < { R: 2, SR: 2, SSR: 3, UR: 3 }[rar]; k++) {
    const b = document.createElement('i'); b.className = 'pk-burst b-' + rar; b.style.setProperty('--bc', RARITY[rar].color);
    b.style.left = (r.left - st.left + r.width / 2) + 'px'; b.style.top = (r.top - st.top + r.height * .15) + 'px'; b.style.animationDelay = (k * .12) + 's';
    box.appendChild(b); setTimeout(() => b.remove(), 1000);
  }
}
// the tear: a burst of foil (every 4th shard is big), then a shockwave in the best card's colour
function foilShards(n = 18) {
  n = Math.max(n, 30);
  const box = $('pkShards'), r = $('pkPack').getBoundingClientRect(), st = $('pack').getBoundingClientRect();
  const y = r.top - st.top + r.height * .15;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.left = (r.left - st.left + Math.random() * r.width) + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.random() * 260 - 60) + 'px'); s.style.setProperty('--dy', (-80 - Math.random() * 200) + 'px');
    s.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg'); s.style.animationDelay = (Math.random() * .12) + 's';
    box.appendChild(s); setTimeout(() => s.remove(), 1500);
  }
  box.querySelectorAll('i').forEach((s, k) => { if (k % 4 === 0) s.classList.add('big'); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bs = box.getBoundingClientRect();
  ['', 'w2'].forEach(c => {
    const w = document.createElement('div'); w.className = 'pk-wave ' + c;
    w.style.left = (r.left - bs.left + r.width / 2) + 'px'; w.style.setProperty('--wy', (r.top - bs.top + r.height * .12) + 'px');
    box.appendChild(w); setTimeout(() => w.remove(), 900);
  });
}
function flashScreen() { const f = $('pkFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
// confetti() lives in gacha-fx.js
// full-screen character-style cut-in for rare pulls
// cut-ins share one #pkCut, so they run one at a time: two at once (tap a card, then Skip all) let the first close hide the second and soft-locked the pack
let cutQ = Promise.resolve();
function cutIn(it) { const p = cutQ.then(() => cutInNow(it)); cutQ = p.catch(() => {}); return p; }
function cutInNow(it) {
  return new Promise(res => {
    const el = $('pkCut'), R = RARITY[it.rar];
    el.style.setProperty('--rc', R.color); el.dataset.rar = it.rar;
    $('ciImg').classList.toggle('hidden', !it.img); $('ciIcon').classList.toggle('hidden', !it.icon);
    // special reveal pose art when one exists for this outfit
    const pose = (it.img || '').match(/aoi-(night-satin-champagne|night-satin|night-robe|swim-b1|swim-b3|swim-ur1)\.webp$/);
    const rinPose = (it.img || '').match(/(rin-(?:swim|night)-(?:b4|b5|ur1))\.webp$/);
    if (it.img) $('ciImg').src = pose ? `gacha/${pose[1]}.webp` : rinPose ? `rin/gacha/${rinPose[1]}.webp` : it.img;
    $('ciImg').classList.toggle('pose', !!(pose || rinPose || /mio\/gacha\/mio-(swim-|night-b5)/.test(it.img || '') || (typeof SS_POSES !== 'undefined' && Object.values(SS_POSES).includes(it.img)))); // SS_POSES: Dec 19 reveal poses (gacha-ss.js)
    if (it.icon) $('ciIcon').innerHTML = `<svg viewBox="0 0 64 64">${it.icon}</svg>`;
    $('ciRar').textContent = it.rar; $('ciStars').innerHTML = '<i></i>'.repeat(R.stars);
    $('ciName').textContent = it.name; $('ciSub').textContent = it.sub || '';
    $('ciNew').classList.toggle('hidden', it.tag !== 'NEW!');
    el.classList.remove('hidden', 'go'); void el.offsetWidth; el.classList.add('go');
    const D = typeof SSCUT !== 'undefined' ? SSCUT.play(it) : 0; // gacha-ss.js: silhouette, shatter, camera reveal; D = ms until she is revealed
    sfx('whoosh'); const jingle = () => sfx(it.rar === 'UR' ? 'pullUR' : TOP[it.rar] ? 'pullSSR' : 'pullSR'), later = (f, ms) => setTimeout(() => f(), ms + (typeof SSCUT !== 'undefined' ? SSCUT.left() : 0));
    D ? later(jingle, 60) : setTimeout(jingle, 380);
    if (TOP[it.rar]) later(() => confetti(34), D ? 200 : 500);
    if (it.say && S.voiceOn) later(() => speak(it.say), 700);
    let ready = false; setTimeout(() => ready = true, D ? D + 700 : 900);
    const done = () => { if (!ready) { if (typeof SSCUT !== 'undefined' && SSCUT.skip()) setTimeout(() => ready = true, 350); return; } el.removeEventListener('click', done); stopSpeech(); el.classList.add('out'); sfx('click'); setTimeout(() => { el.classList.add('hidden'); el.classList.remove('out', 'go'); res(); }, 320); };
    el.addEventListener('click', done);
    if (typeof cutInFx === 'function') cutInFx(it); // gacha-fx.js: sparks, burst and petals
  });
}

// ---------------------------------------------------------------- swimsuits
function rollSwims(n, kind = bannerKind()) {
  const pool = swimPool(kind), got = Array.from({ length: n }, () => rollSwim(pool));
  const sr = pool.filter(s => s.rar === 'SR');
  if (n >= 3 && got.every(g => g.rar === 'R') && sr.length) got[n - 1] = { suit: pick(sr), rar: 'SR' };
  const urs = pool.filter(s => s.rar === 'UR');
  applyPity(kind, got.map(g => g.rar), (i) => { if (!urs.length) return false; got[i] = { suit: pick(urs), rar: 'UR' }; return true; });
  return got;
}
// pull n swimsuits with the pack animation; returns [{ suit, rar, isNew }]
async function swimPack(n, title = 'Swimsuit Gacha', goLabel = 'Put it on her!', again = null, kind = bannerKind()) {
  const got = rollSwims(n, kind), seen = new Set(ownedOf(kind));
  const res = got.map(g => { const isNew = !seen.has(g.suit.id); seen.add(g.suit.id); return { ...g, isNew }; });
  const say = { SR: ["Ooh, this one's cute~", "You picked a good one for me~"], SSR: ["Wait… this one? You have dangerous taste~", "Oh my. You really want to see me in this, huh~?", "An SSR? Lucky you~"], UR: ["N-no way… you actually got this one? I… okay. Just for you~"] };
  const refund = res.filter(r => !r.isNew).length * DUPE_REFUND;
  // pity: pulls since the last UR, counted through this pack (applyPity already rolled the guarantee)
  let pity = S.pity[kind] || 0, urAt = 0; res.forEach(r => { pity++; if (r.rar === 'UR') { urAt = pity; pity = 0; } });
  const note = urAt ? `UR after ${urAt} pull${urAt > 1 ? 's' : ''}! Pity resets` : `${pity} pull${pity > 1 ? 's' : ''} since your last UR`;
  res.forEach(r => { if (r.isNew) addOwned(r.suit.id); }); // saved before the pack so a reload mid-pack keeps the paid pull
  const frag = typeof fragGrant === 'function' ? fragGrant(kind) : null; // banner photo piece, one per pull (story.js)
  const choice = await openPack({ title, sub: 'Summer Swimsuit Pack', goLabel, theme: 'swim', note, pityStart: S.pity[kind] || 0, pkArt: kind === 'swim' ? null : 'rin/swim/rin-swim-b3.webp', again: again && { ...again, ok: () => again.ok(refund) }, items: res.map((r, fi) => ({ rar: r.rar, name: r.suit.name, img: r.suit.gacha && ART.has(r.suit.gacha) ? r.suit.gacha : r.suit.sprite, tag: r.isNew ? 'NEW!' : `+${fmtYen(DUPE_REFUND)}`, cut: r.rar !== 'R', owner: ownerOf(r.suit.id), sub: `${TUTORS[ownerOf(r.suit.id)].name} · Summer swimsuit`, say: ownerOf(r.suit.id) === 'aoi' && isAoi() ? say[r.rar] && pick(say[r.rar]) : undefined })) });
  res.choice = choice;
  if (frag != null && typeof fragAfter === 'function') await fragAfter(kind, frag);
  return res;
}
// the beach: one pull decides what she wears
async function gachaPull(title = 'Which swimsuit will she wear?') { const [p] = await swimPack(1, title); countBannerPulls('swim', [p.rar]); return p; }
// bought in the shop: ×1 or the ×3 deal
const SWIM_PULL_COST = (n) => n === 3 ? SWIM_PULL3 : GACHA_PRICE;
// upgrade phase 3: real UR pity. Walks a pack's rarities from the banner's current pity count; past PITY.soft a non-UR
// can turn into a UR (chance rises PITY.step per pull), and at PITY.hard it always does. toUR(i) swaps item i, false if the pool has no UR.
function applyPity(kind, rars, toUR) {
  if (typeof PITY === 'undefined') return rars;
  let p = S.pity[kind] || 0;
  return rars.map((rar, i) => {
    p++;
    if (rar !== 'UR' && (p >= PITY.hard || (p >= PITY.soft && Math.random() < (p - PITY.soft + 1) * PITY.step)) && toUR(i)) rar = 'UR';
    if (rar === 'UR') p = 0;
    return rar;
  });
}
// banner pulls (swimsuit / nightwear): stats count, plus UR pity (pulls since the last UR; applyPity turns it into a real guarantee)
function countBannerPulls(kind, rars) {
  S.stats[kind + 'Pulls'] = (S.stats[kind + 'Pulls'] || 0) + rars.length; save.stats();
  rars.forEach(rar => { S.pity[kind] = rar === 'UR' ? 0 : (S.pity[kind] || 0) + 1; }); save.pity();
}
async function shopPull(n = 1, free = false) {
  const kind = 'beach';
  if (!swimPool(kind).length) return toast('This banner is closed right now~');
  const cost = SWIM_PULL_COST(n);
  if (!free && S.yen < cost) return toast(`You need ${fmtYen(cost - S.yen)} more for that~`);
  if (!free) addYen(-cost); closeModals(true); stopSpeech(); hideChoices();
  const again = n === 10 ? null : { label: n === 3 ? 'Pull again ×3' : 'Pull again', price: fmtYen(SWIM_PULL_COST(n)), ok: (refund) => S.yen + refund >= SWIM_PULL_COST(n) }; // the crystal ten-pull has no paid repeat
  const res = await swimPack(n, n === 10 ? 'Crystal Ten-Pull' : free && n === 3 ? 'Crystal 3-Pull' : n === 3 ? 'Swimsuit Gacha ×3' : 'Swimsuit Gacha', n === 3 ? 'See them on her!' : 'Put it on her!', again, kind);
  countBannerPulls(kind, res.map(r => r.rar));
  const dupes = res.filter(r => !r.isNew).length; if (dupes) addYen(dupes * DUPE_REFUND);
  if (res.choice === 'again') { res.filter(r => r.isNew).forEach(r => addBond(TOP[r.rar] ? 15 : r.rar === 'SR' ? 10 : 6, false)); return shopPull(n); }
  const others = res.filter(r => r.isNew && ownerOf(r.suit.id) !== S.tutor).length;
  if (others) toast(`${others} new swimsuit${others > 1 ? 's' : ''} went to the other girls' closets~`);
  const fresh = res.filter(r => r.isNew && ownerOf(r.suit.id) === S.tutor).sort((a, b) => RANK[b.rar] - RANK[a.rar]);
  const resume = onNextFn;
  fresh.forEach(r => addBond(TOP[r.rar] ? 15 : r.rar === 'SR' ? 10 : 6, false));
  if (fresh.length) wearFresh(fresh[0].suit.id, fresh.length > 1 ? `${fresh.length} new swimsuits?! Okay, this one first… the rest are a surprise for later~` : fresh[0].suit.reveal, resume);
  else if (others) showLine(pick(["Those are for the other girls~ I'll tell them you picked them out.", "Ooh, a haul for someone else. Their closet is lucky~"]), { expr: 'smug', onNext: resume || null });
  else showLine(pick(["I already have those~ Here, have some of your yen back.", "Repeats! Lucky for you, I refund duplicates. Mostly because you're cute."]), { expr: 'wink', onNext: resume || null });
}

// ---------------------------------------------------------------- gift gacha
function giftPool(t = tierOf()) { return GIFTS.filter(g => g.tier <= t); }
function rollGift(t = tierOf()) {
  const rates = giftRates(t), pool = giftPool(t);
  let r = Math.random() * 100, rar = r < rates.SSR ? 'SSR' : r < rates.SSR + rates.SR ? 'SR' : 'R';
  // nothing of that rarity unlocked yet? drop a rarity
  const order = ['SSR', 'SR', 'R'];
  for (let i = order.indexOf(rar); i < order.length; i++) {
    const p = pool.filter(g => g.rar === order[i]);
    if (p.length) return pick(p);
  }
  return pick(pool);
}
const giftIcon = (g) => GIFT_ICONS[g.icon] || GIFT_ICONS.heart;
function giftSeen(id) { return (S.giftsBy[id] || 0) + (S.giftInv[id] || 0) > 0 || load('giftsPulled', []).includes(id); }
function stash(g) {
  S.giftInv[g.id] = (S.giftInv[g.id] || 0) + 1; store('giftInv', S.giftInv);
  const seen = load('giftsPulled', []); if (!seen.includes(g.id)) { seen.push(g.id); store('giftsPulled', seen); }
}
async function giftPull(n = 1, free = false) {
  const cost = n === 10 ? GIFT_PULL10 : GIFT_PULL * n;
  if (!free && S.yen < cost) return toast(`You need ${fmtYen(cost - S.yen)} more for that~`);
  if (!free) addYen(-cost); closeModals(true); stopSpeech(); hideChoices();
  S.stats.pulls = (S.stats.pulls || 0) + n; save.stats();
  const got = Array.from({ length: n }, () => rollGift());
  // a 10-pull always contains at least one SR or better
  if (n === 10 && got.every(g => g.rar === 'R')) { const sr = giftPool().filter(g => g.rar !== 'R'); if (sr.length) got[9] = pick(sr); }
  const seen = new Set(GIFTS.filter(g => giftSeen(g.id)).map(g => g.id));
  const items = got.map(g => { const isNew = !seen.has(g.id); seen.add(g.id); return { rar: g.rar, name: g.name, icon: giftIcon(g), tag: isNew ? 'NEW!' : '', cut: g.rar === 'SSR', sub: `Gift · +${g.bond} bond` }; });
  const gcost = n === 10 ? GIFT_PULL10 : GIFT_PULL * n;
  got.forEach(stash); // saved before the pack so a reload mid-pack keeps the paid pull
  const choice = await openPack({ title: n === 10 ? 'Gift Gacha ×10' : 'Gift Gacha', sub: 'Gift Pack', items, goLabel: 'Add to my gifts', again: { label: n === 10 ? 'Pull again ×10' : 'Pull again', price: fmtYen(gcost), ok: () => S.yen >= gcost } });
  if (choice === 'again') return giftPull(n);
  openShop('gifts'); aside('pull');
}

// ---------------------------------------------------------------- crystal shards + crystals (Dec 15 patch; numbers in data.js CRYSTAL)
// Ice-blue currency, separate from duplicate shards. 10 shards forge 1 crystal on their own; 1 crystal = one free 3-pull on any open banner.
// Shards come from: a study path (boss quiz) cleared at 100% (once per path), acing a lesson's final quiz at 100% (once per lesson,
// CRYSTAL.aceCap in all), bond level-ups (CRYSTAL.bond per tier, 10 per girl), a full 7-stamp login card, and a costly yen exchange.
// crystalAward() is still called by lessons.js (part and final quizzes) and studyloop.js (boss); it returns a results row or null.
const CRY = (() => {
  let n = +load('crystals', 0) || 0, g = +load('cryGems', 0) || 0; // n = shards, g = crystals
  const per = () => CRYSTAL.perCrystal;
  const st = () => { const s = load('crystalLog', null); return s && typeof s === 'object' ? s : { paths: [], aces: [], bond: {}, ex: { wk: '', n: 0 } }; };
  const wk = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toDateString(); }; // week starts Monday
  function forge() { let made = 0; while (n >= per()) { n -= per(); g++; made++; } store('crystals', n); store('cryGems', g); return made; }
  function chip() {
    let c = $('crystalChip');
    if (!c) {
      const yen = $('yenChip'); if (!yen) return null;
      yen.insertAdjacentHTML('afterend', `<button class="cap cry-cap" id="crystalChip" type="button" aria-label="Crystals and crystal shards"><i class="cry-gem" aria-hidden="true"></i><b id="crystalCount">0</b><small id="crystalShards">0/${per()}</small></button>`);
      c = $('crystalChip'); c.onclick = () => { sfx('click'); crystalMenu(); };
    }
    return c;
  }
  function render(bump) {
    const c = chip(); if (!c) return;
    $('crystalCount').textContent = g; const sm = $('crystalShards'); if (sm) sm.textContent = `· ${n}/${per()}`;
    c.classList.toggle('ready', g > 0);
    c.title = g > 0 ? `${g} crystal${g > 1 ? 's' : ''}: tap for a free 3-pull` : `${n} of ${per()} shards to your next crystal`;
    if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  }
  // add k shards (why = short reason for the toast); returns the results row
  function give(k, why) {
    if (!(k > 0)) return null;
    n += k; const made = forge();
    setTimeout(() => {
      render(true); sfx('crystal');
      toast(made ? `${why}: +${k} shard${k > 1 ? 's' : ''}. A new crystal formed! You have ${g}~` : `${why}: +${k} crystal shard${k > 1 ? 's' : ''} (${n}/${per()})`, 3600);
      if (typeof juiceBurst === 'function') { const ch = $('crystalChip'); if (ch) { const r = ch.getBoundingClientRect(); juiceBurst(r.left + r.width / 2, r.top + r.height / 2, { n: 16, cols: ['#bff3ff', '#7fd8ff', '#fff'], dist: 90, size: 6 }); } }
    }, 900);
    try { document.dispatchEvent(new CustomEvent('ssl:shards', { detail: { k, why } })); } catch (e) {}
    return ['Crystal shard', `+${k} · ${made ? 'new crystal!' : `${n}/${per()}`}`];
  }
  function award({ id, pct, total }) {
    if (typeof CRYSTAL === 'undefined' || !id || !(total >= CRYSTAL.minQ) || pct < 100) return null;
    const s = st();
    if (/:boss$/.test(id)) { if (s.paths.includes(id)) return null; s.paths.push(id); store('crystalLog', s); return give(1, 'Perfect study path'); }
    if (/:final$/.test(id)) { if (s.aces.includes(id) || s.aces.length >= CRYSTAL.aceCap) return null; s.aces.push(id); store('crystalLog', s); return give(1, 'Lesson aced'); }
    return null; // part quizzes no longer drop shards
  }
  // bond level-ups: CRYSTAL.bond[t] shards for reaching tier t with a girl, paid once per girl and tier (back-pays old saves once)
  function bondCheck(who = S.tutor) {
    const s = st(), paid = s.bond[who] || [], t = tierOf((S.bond || {})[who] || 0); let k = 0;
    for (let i = 1; i <= t; i++) if (!paid.includes(i)) { paid.push(i); k += CRYSTAL.bond[i] || 0; }
    if (!k) return 0; s.bond[who] = paid; store('crystalLog', s); give(k, `${TUTORS[who] ? TUTORS[who].name : 'Bond'} bond level`); return k;
  }
  function exLeft() { const s = st(); return s.ex.wk === wk() ? CRYSTAL.exCap - s.ex.n : CRYSTAL.exCap; }
  function exchange() {
    if (exLeft() <= 0) return toast(`You've traded for ${CRYSTAL.exCap} shards this week. The exchange resets on Monday~`, 3600);
    if (S.yen < CRYSTAL.yenPerShard) return toast(`A shard costs ${fmtYen(CRYSTAL.yenPerShard)}. You need ${fmtYen(CRYSTAL.yenPerShard - S.yen)} more~`);
    addYen(-CRYSTAL.yenPerShard); const s = st(); if (s.ex.wk !== wk()) s.ex = { wk: wk(), n: 0 }; s.ex.n++; store('crystalLog', s); give(1, 'Yen exchange');
  }
  function menu() {
    const items = [];
    if (g > 0) {
      if (swimPool('beach').length) items.push({ tag: '☀', label: 'Use 1 crystal: swimsuit 3-pull', onClick: () => { hideChoices(); spend(() => shopPull(3, true)); } });
      if (typeof nightPool === 'function' && nightPool().length) items.push({ tag: '☾', label: 'Use 1 crystal: nightwear 3-pull', onClick: () => { hideChoices(); spend(() => nightPull(3, true, 'Crystal 3-Pull')); } });
      if (typeof nightPool === 'function' && nightPool('valentine').length) items.push({ tag: '♥', label: 'Use 1 crystal: Valentine 3-pull', onClick: () => { hideChoices(); spend(() => nightPull(3, true, 'Crystal 3-Pull', 'valentine')); } });
      if (!items.length) toast('No banner is open right now. Your crystals will wait~');
    }
    const left = exLeft();
    items.push({ tag: '¥', label: left > 0 ? `Trade ${fmtYen(CRYSTAL.yenPerShard)} for 1 shard (${left} left this week)` : 'Yen exchange: back on Monday', onClick: () => { hideChoices(); exchange(); } });
    items.push({ tag: '?', label: 'How do I earn shards?', onClick: () => { hideChoices(); toast(`Crystals ${g} · shards ${n}/${per()}. Earn shards by: a study path cleared at 100%, acing a lesson's final quiz (up to ${CRYSTAL.aceCap}), bond level-ups (10 per girl) and a full 7-stamp login card. ${per()} shards make a crystal = one 3-pull.`, 7000); } });
    items.push({ tag: '×', label: 'Close', onClick: () => hideChoices() });
    showChoices(items);
  }
  function spend(go) { if (g < 1) return; g--; store('cryGems', g); render(true); sfx('crystal'); go(); }
  // old saves: shards stay shards; anything past 10 forges into crystals
  forge(); setTimeout(() => { render(false); try { ['aoi', 'rin', 'mio'].forEach(w => bondCheck(w)); } catch (e) {} }, 0);
  return { award, render, menu, give, bondCheck, exchange, get count() { return n; }, get gems() { return g; } };
})();
function crystalAward(o) { return CRY.award(o); }
function crystalMenu() { return CRY.menu(); }
