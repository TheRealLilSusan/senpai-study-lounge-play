/* Senpai Study Lounge — payoff + retention (sweep 3): "photo developed" moment when the last banner piece lands,
   home goals strip, one-time new-UR reaction line, Collect-screen "N new" row. Loaded last; hooks are called with typeof guards
   from story.js (fragAfter) and extras.js (openPack). All girl lines below are DRAFTS for owner to approve (flirty, non-explicit). */
'use strict';

const PAYOFF = (() => {
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  // DRAFT lines (owner to approve). {o} = outfit name
  const DONE_LINES = {
    aoi: ["All four pieces… you really don't give up, do you? I'm keeping a copy. Don't tell the others~", "Look at that. Perfectly developed. Like someone else I know~"],
    rin: ["…Fine. It's a good photo. Don't look at me like that.", "You collected every piece? Obsessive. …I'm keeping a copy, okay?"],
    mio: ["Yay, it's finished!! Can I have a print? I want it on my wall~", "We look so good together! You did that, you know!"]
  };
  const UR_LINES = {
    aoi: ["That {o} you pulled… I keep thinking about it. Teacher's secret, okay?~", "A UR, hm? You earned a gold star. Maybe two~"],
    rin: ["…That {o}. Don't think I didn't notice. Nice pull. Not that I was watching.", "A UR, seriously? Don't get cocky. …Okay, a little cocky is fine."],
    mio: ["Hey hey, that {o}!! You really pulled it?! Show me again, show me!!", "A UR!! I'm still shaking! Tell me I can try it on, pleeease~"]
  };
  const girl = () => (DONE_LINES[S.tutor] ? S.tutor : 'aoi');

  // ---------------------------------------------------------------- 1. photo developed
  // overlay: four pieces fly into a polaroid, it develops (audio 'develop'), then a girl line. Resolves when the player taps Add.
  async function developed(kind, i) {
    const b = BANNER_POLAROIDS[kind], p = polaPhoto(kind, i), ready = PHOTO_FILES.has(p.file);
    const bg = ready ? `url(${p.file})` : 'linear-gradient(135deg,#ffd6e7,#c9e8ff)';
    const ar = await new Promise(r => { if (!ready) return r(b.wide ? 16 / 9 : 4 / 3); const im = new Image(); im.onload = () => r(im.naturalWidth / im.naturalHeight || 16 / 9); im.onerror = () => r(16 / 9); im.src = p.file; });
    const el = document.createElement('div'); el.id = 'devMoment'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo developed');
    const line = pick(DONE_LINES[girl()]), who = TUTORS[girl()].name;
    el.innerHTML = `<div class="dm-title">Photo complete!</div>
      <figure class="dm-frame" style="--ar:${ar.toFixed(3)}"><div class="dm-pic">${[0, 1, 2, 3].map(q => `<i class="dm-pc" style="background-image:${bg};background-position:${q % 2 ? '100%' : '0'} ${q > 1 ? '100%' : '0'}"></i>`).join('')}<u class="dm-milk"></u></div>
        <figcaption><b>${esc(p.title)}</b><span>${esc(p.note)}</span></figcaption></figure>
      <p class="dm-say"><b>${esc(who)}</b> ${esc(line)}</p>
      <button type="button" class="btn-primary big dm-go">Add to my scrapbook</button>`;
    document.body.appendChild(el);
    const go = el.querySelector('.dm-go'), pcs = [...el.querySelectorAll('.dm-pc')], milk = el.querySelector('.dm-milk'), frame = el.querySelector('.dm-frame');
    const fin = new Promise(r => { go.onclick = () => { if (!el.isConnected) return; sfx('click'); el.classList.add('out'); setTimeout(() => { el.remove(); r(); }, 300); }; });
    sfx('select');
    if (calm() || !el.animate) { el.classList.add('shown'); sfx('develop'); milk.style.opacity = 0; logLine(who, line); go.focus(); return fin; }
    frame.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, fill: 'both' });
    const far = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    await sleep(350);
    pcs.forEach((c, q) => { // each piece flies in from its own corner of the screen, snaps with a click
      const [sx, sy] = far[q], dx = sx * innerWidth * .55, dy = sy * innerHeight * .55;
      c.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${sx * 40}deg) scale(1.3)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 650, delay: q * 260, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      setTimeout(() => { sfx('snap'); if (typeof juiceBurst === 'function') { const r = c.getBoundingClientRect(); juiceBurst(r.left + r.width / 2, r.top + r.height / 2, { n: 8, cols: ['#fff', '#ffd6e7', '#c9e8ff'], dist: 50, size: 5 }); } }, 650 + q * 260);
    });
    await sleep(650 + 3 * 260 + 250);
    frame.classList.add('joined'); if (typeof juiceShake === 'function') juiceShake(2);
    sfx('develop'); heartsUp(5);
    milk.animate([{ opacity: 1, backdropFilter: 'blur(8px)' }, { opacity: .5, offset: .5 }, { opacity: 0 }], { duration: 2000, easing: 'ease-in-out', fill: 'forwards' });
    await sleep(1700); el.classList.add('shown'); logLine(who, line); go.focus();
    return fin;
  }

  // ---------------------------------------------------------------- 2. goals strip (home)
  let strip = null, last = '';
  const activeBanner = (kind) => { try { return Object.keys(bannerMonth()[kind].pool || {}).length > 0; } catch (e) { return false; } };
  function goals() {
    const out = [];
    const n = CRY.count, per = CRYSTAL.perCrystal, gm = CRY.gems;
    out.push({ ico: 'cry', txt: gm ? `Crystals ${gm} · ${n}/${per}` : `Shards ${n}/${per}`, f: gm ? 1 : n / per, go: () => crystalMenu(), tip: gm ? 'A crystal is ready: one free 3-pull!' : 'Earn shards with perfect study paths, aced lessons, bond levels and the login card' });
    const ks = [['beach', 'swim'], ['nightall', 'night'], ['valentine', 'val']].filter(([k]) => activeBanner(k));
    if (ks.length) {
      const [k, tab] = ks.reduce((a, b) => (S.pity[b[0]] || 0) > (S.pity[a[0]] || 0) ? b : a), p = S.pity[k] || 0;
      out.push({ ico: 'ur', txt: `UR pity ${p}/${PITY.hard}`, f: p / PITY.hard, go: () => openShop(tab), tip: 'Pulls since your last UR on this banner. A UR is guaranteed at ' + PITY.hard });
    }
    const ph = ['beach', 'nightall', 'valentine'].filter(k => BANNER_POLAROIDS[k] && activeBanner(k) && polaOf(k).have.length < polaNeed(k));
    if (ph.length) {
      const k = ph.reduce((a, b) => polaOf(b).have.length > polaOf(a).have.length ? b : a), n4 = polaOf(k).have.length, N4 = polaNeed(k);
      out.push({ ico: 'ph', txt: `Photo ${n4}/${N4}`, f: n4 / N4, go: () => openShop({ nightall: 'night', valentine: 'val' }[k] || 'swim'), tip: `Pull on the banner to find pieces of “${BANNER_POLAROIDS[k].title}”` });
    }
    // teaching chips: pick the lesson back up after a reload, and the mistake deck (study.js)
    try {
      const cur = typeof lxCurrent === 'function' && lxCurrent(), cp = cur && cur.l.parts[cur.k];
      if (cp && cp.status === 'doing') out.unshift({ ico: 'rs', txt: `Resume: ${cur.l.title.slice(0, 22)}`, f: 0, go: () => { hideChoices(); startPart(cur.l.id, cur.k); }, tip: 'Pick up your lesson where you stopped' });
      const due = typeof reviewDue === 'function' ? reviewDue().length : 0;
      if (due) out.push({ ico: 'rv', txt: `Review ${due}`, f: 0, go: () => { hideChoices(); startReview(); }, tip: 'Questions you missed, ready to try again' });
    } catch (e) {}
    return out;
  }
  function renderStrip() {
    if (!strip) { strip = document.createElement('div'); strip.id = 'goals'; strip.className = 'ui'; strip.setAttribute('aria-label', 'Next goals'); document.body.appendChild(strip); strip.onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { sfx('click'); strip._g[+b.dataset.g].go(); } }; }
    const busy = idle(true) === false; // optional choice menus keep the chips (Resume/Review) reachable
    strip.classList.toggle('gl-off', busy);
    const g = goals(), key = g.map(x => x.txt + (x.f >= .8)).join('|');
    if (key === last) return; last = key; strip._g = g;
    strip.innerHTML = g.map((x, i) => `<button type="button" class="gl gl-${x.ico}${x.f >= .8 ? ' near' : ''}" data-g="${i}" title="${esc(x.tip)}"><i></i>${esc(x.txt)}</button>`).join('');
  }

  // ---------------------------------------------------------------- 3. new UR follow-up
  const pend = () => { const a = load('urFollow', []); return Array.isArray(a) ? a : []; };
  function packEnd(items) {
    const urs = items.filter(it => it.rar === 'UR' && it.tag === 'NEW!');
    if (urs.length) { const a = pend(); a.push({ o: urs[0].name, at: Date.now() }); store('urFollow', a.slice(-3)); kick(1200); }
    document.getElementById('pkSum')?.remove();
  }
  // true when the lounge is just standing there: no pack, modal, lesson board or banner on top
  function idle(forStrip) {
    if (document.body.classList.contains('on-title') || document.body.classList.contains('pk-open') || !S.introDone || $('starter')) return false; // no chips over the starter pick / first intro
    if (document.querySelector('.modal:not(.hidden), #photoDrop:not(.hidden), #pack:not(.hidden), #levelUp:not(.hidden), #daily:not(.hidden), #results:not(.hidden), #devMoment') || !(forStrip && $('choices').classList.contains('opt')) && !$('choices').classList.contains('hidden')) return false;
    return $('board').classList.contains('hidden') && $('lessonPill').classList.contains('hidden');
  }
  function urFollow() {
    const a = pend(); if (!a.length || !idle() || typeof typing !== 'undefined' && typing || typeof speaking !== 'undefined' && speaking) return;
    if (Date.now() - a[0].at < 25000) return; // let the pull's own reveal lines finish first
    const { o } = a.shift(); store('urFollow', a);
    aside(pick(UR_LINES[girl()]).replace('{o}', o));
  }

  // ---------------------------------------------------------------- 4. collect row
  function summary(items) {
    const nw = items.filter(it => it.tag === 'NEW!').length, dp = items.length - nw;
    let row = $('pkSum');
    if (!row) { row = document.createElement('p'); row.id = 'pkSum'; row.className = 'pk-sum'; $('pkHint').after(row); }
    row.className = 'pk-sum ' + (nw ? 'has-new' : 'all-dupe');
    row.innerHTML = `<b>${nw} new</b>${dp ? `<span>${dp} duplicate${dp > 1 ? 's' : ''}</span>` : ''}`;
    sfx(nw ? 'chime' : 'close'); // bright chime for something new, soft low "nothing new" otherwise
  }

  // refresh on state/DOM changes instead of a 1.2 s poll: any store(), any class change (modals, board, pack, title), the pull's 25 s follow-up delay
  let kt = 0;
  const kick = (ms = 200) => { if (kt) return; kt = setTimeout(() => { kt = 0; renderStrip(); urFollow(); if (pend().length) kick(1200); }, ms); }; // a waiting follow-up retries until the lounge is calm
  addEventListener('ssl:store', () => kick());
  new MutationObserver(() => kick()).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
  if (pend().length) kick(1200);
  setTimeout(renderStrip, 600);
  return { developed, packEnd, summary };
})();
const polaDeveloped = (kind, i) => PAYOFF.developed(kind, i);
const payoffPackEnd = (items) => PAYOFF.packEnd(items);
const payoffSummary = (items) => PAYOFF.summary(items);
