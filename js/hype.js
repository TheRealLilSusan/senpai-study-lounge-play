/* hype.js: gacha hype on top of the pack in extras.js and the canvas FX in gacha-fx.js.
   - live UR pity chip in the pack (ticks per flipped card, rainbow reset on UR; display only, like the shop's "UR pity")
   - duplicate shards: each duplicate outfit drops shards (SHARD_VALUE in data.js) that fly into a counter;
     SHARDS_PER_TICKET shards turn into one free pull ticket (story.js tickets). The yen refund is unchanged.
   - slow-motion "almost" tease before a UR: a blue fizzle, the pack slows to quarter speed, a heartbeat, then the rainbow
   - Skip on repeat pulls: from the second pack in a session, a Skip button tears, skips the shuffle, flips everything
     and passes R/SR cut-ins; SSR and UR cut-ins still play
   extras.js calls hypePackStart / hypeOnFlip / hypePackEnd / hypeUrTease behind typeof checks. */
const HYPE = (() => {
  const $ = (id) => document.getElementById(id);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDupe = (it) => /^\+/.test(it.tag || ''); // banner pulls tag duplicates with "+¥500"
  let shards = +load('shards', 0) || 0, packs = 0, pity = null, auto = false, ui = null, obs = [];

  // ---------------------------------------------------------------- pack UI (built once, inside #pack)
  function build() {
    if (ui) return ui;
    const pk = $('pack'); if (!pk) return null;
    const bar = document.createElement('div'); bar.className = 'hy-bar';
    bar.innerHTML = `<span class="hy-chip hy-pity hidden" title="Pulls since your last UR on this banner"><small>UR pity</small><b>0</b></span>
      <span class="hy-chip hy-shard hidden" title="Duplicates drop shards. ${SHARDS_PER_TICKET} shards = 1 free pull ticket"><i class="hy-gem"></i><b>0</b><small>/${SHARDS_PER_TICKET}</small><span class="hy-fill"><i></i></span></span>`;
    const skip = document.createElement('button'); skip.type = 'button'; skip.className = 'hy-skip hidden'; skip.textContent = 'Skip';
    skip.addEventListener('click', (e) => { e.stopPropagation(); goFast(); });
    pk.appendChild(bar); pk.appendChild(skip);
    ui = { bar, skip, pity: bar.querySelector('.hy-pity'), shard: bar.querySelector('.hy-shard') };
    return ui;
  }
  const setPity = (n, ur) => {
    if (!ui) return; const b = ui.pity.querySelector('b'); b.textContent = n;
    ui.pity.classList.remove('tick', 'ur'); void ui.pity.offsetWidth; ui.pity.classList.add(ur ? 'ur' : 'tick');
  };
  const setShards = (bump) => {
    if (!ui) return; ui.shard.querySelector('b').textContent = shards;
    ui.shard.querySelector('.hy-fill i').style.width = Math.min(100, shards / SHARDS_PER_TICKET * 100) + '%';
    if (bump) { ui.shard.classList.remove('tick'); void ui.shard.offsetWidth; ui.shard.classList.add('tick'); }
  };

  // ---------------------------------------------------------------- shards: a gem flies from the card into the counter
  function addShards(card, n) {
    shards += n;
    const done = () => {
      let tix = 0; while (shards >= SHARDS_PER_TICKET) { shards -= SHARDS_PER_TICKET; tix++; }
      store('shards', shards);
      setShards(true); sfx('coin');
      if (tix) {
        S.tickets = (S.tickets || 0) + tix; if (typeof saveTix === 'function') saveTix(); else store('tickets', S.tickets);
        ui.shard.classList.add('full'); setTimeout(() => ui.shard.classList.remove('full'), 1200);
        sfx('levelup'); toast(`${SHARDS_PER_TICKET} shards → +${tix} free pull ticket${tix > 1 ? 's' : ''}!`);
        if (typeof juiceBurst === 'function') { const r = ui.shard.getBoundingClientRect(); juiceBurst(r.left + r.width / 2, r.top + r.height / 2, { n: 18, cols: ['#7fe3ff', '#c99bff', '#fff'], dist: 110, size: 7 }); }
      }
    };
    store('shards', shards); // saved at once; the counter catches up when the gem lands
    if (!ui || calm()) return done();
    const a = card.getBoundingClientRect(), b = ui.shard.getBoundingClientRect();
    for (let k = 0; k < Math.min(n, 5); k++) {
      const g = document.createElement('i'); g.className = 'hy-fly';
      g.style.left = (a.left + a.width / 2) + 'px'; g.style.top = (a.top + a.height / 2) + 'px';
      document.body.appendChild(g);
      const dx = b.left + 14 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const an = g.animate([
        { transform: 'translate(-50%,-50%) scale(.3) rotate(0)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * .3 + (k - 2) * 26}px), calc(-50% + ${dy * .3 - 70}px)) scale(1.2) rotate(120deg)`, opacity: 1, offset: .35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6) rotate(300deg)`, opacity: 1 }
      ], { duration: 700 + k * 70, easing: 'cubic-bezier(.5,0,.6,1)' });
      an.onfinish = () => { g.remove(); if (k === 0) done(); };
    }
  }

  // ---------------------------------------------------------------- skip on repeat pulls
  function goFast() {
    if (!ui) return; auto = true; ui.skip.classList.add('hidden'); sfx('whoosh');
    const pack = $('pkPack'); if (pack && !pack.disabled) pack.click();
    tryAuto();
  }
  function tryAuto() {
    const wrap = $('pkCards'), sk = $('pkSkip'), cut = $('pkCut');
    if (ui && sk && !sk.classList.contains('hidden')) ui.skip.classList.add('hidden'); // one Skip on screen: the pack's own takes over once cards are flipping
    if (!auto) return;
    if (wrap && wrap.classList.contains('shuffle')) wrap.click();
    if (sk && !sk.classList.contains('hidden')) sk.click();
    // a single card has no Skip all: flip it
    if (wrap && !wrap.classList.contains('stacked') && wrap.children.length === 1 && hintShows()) { const c = wrap.children[0]; if (!c.dataset.state) c.click(); }
    if (cut && !cut.classList.contains('hidden') && cut.classList.contains('go') && !/SSR|UR/.test(cut.dataset.rar || '')) setTimeout(() => { if (auto && !cut.classList.contains('hidden')) cut.click(); }, 950);
  }
  const hintShows = () => { const h = $('pkHint'); return h && !h.classList.contains('hidden') && /Tap/.test(h.textContent); };
  function watch() {
    obs.forEach(o => o.disconnect()); obs = [];
    ['pkCards', 'pkSkip', 'pkCut', 'pkHint'].forEach(id => { const n = $(id); if (!n) return; const o = new MutationObserver(tryAuto); o.observe(n, { attributes: true, attributeFilter: ['class'], childList: id === 'pkHint' }); obs.push(o); });
  }

  // ---------------------------------------------------------------- hooks
  function packStart({ items, pityStart }) {
    if (!build()) return;
    packs++; auto = false;
    pity = pityStart == null ? null : +pityStart || 0;
    ui.pity.classList.toggle('hidden', pity == null); if (pity != null) { ui.pity.querySelector('b').textContent = pity; ui.pity.classList.remove('tick', 'ur'); }
    const banner = items.some(isDupe) || pity != null; // shards only matter on outfit banners
    ui.shard.classList.toggle('hidden', !banner); setShards(false);
    ui.skip.classList.toggle('hidden', packs < 2);
    watch();
  }
  function onFlip(card, it) {
    if (pity != null) { if (it.rar === 'UR') { pity = 0; setPity(0, true); } else setPity(++pity, false); }
    if (isDupe(it)) {
      const n = SHARD_VALUE[it.rar] || 1;
      setTimeout(() => {
        addShards(card, n);
        const t = document.createElement('i'); t.className = 'hy-plus'; t.textContent = `+${n} shard${n > 1 ? 's' : ''}`;
        card.appendChild(t); setTimeout(() => t.remove(), 1400);
      }, 450);
    }
  }
  function packEnd() { auto = false; obs.forEach(o => o.disconnect()); obs = []; if (ui) ui.skip.classList.add('hidden'); }

  // slow-motion "almost": runs before urMoment's rainbow charge
  async function urTease(card, fresh) {
    if (calm() || (auto && !fresh)) return; // a new UR keeps its tease on Skip
    const pk = $('pack');
    card.style.setProperty('--tease', RARITY.SR.color); card.classList.add('charge'); sfx('charge'); // looks like an SR...
    await sleep(620);
    card.classList.remove('charge'); // ...the glow drops: was that it?
    const vig = document.createElement('i'); vig.className = 'hy-vig'; pk.appendChild(vig); setTimeout(() => vig.remove(), 1200);
    const anims = pk.getAnimations ? pk.getAnimations({ subtree: true }) : [];
    anims.forEach(a => { try { a.playbackRate = .25; } catch (e) {} });
    sfx('roll'); await sleep(420); sfx('heart'); await sleep(380); sfx('heart'); await sleep(260);
    anims.forEach(a => { try { a.playbackRate = 1; } catch (e) {} });
    if (card.animate) card.animate([{ filter: 'brightness(3) saturate(0)' }, { filter: 'brightness(1.6) hue-rotate(90deg)', offset: .3 }, { filter: 'brightness(1.3) hue-rotate(220deg)', offset: .6 }, { filter: 'none' }], { duration: 700, easing: 'ease-out' });
  }

  return { packStart, onFlip, packEnd, urTease, get shards() { return shards; } };
})();

function hypePackStart(o) { HYPE.packStart(o); }
function hypeOnFlip(card, it) { HYPE.onFlip(card, it); }
function hypePackEnd() { HYPE.packEnd(); }
function hypeUrTease(card, fresh) { return HYPE.urTease(card, fresh); }
