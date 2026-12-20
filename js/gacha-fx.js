/* v20 gacha FX: light and particles for the pack opening.
   A canvas particle engine (additive light, sparks with trails, rising embers, star dust, petals) that reacts to
   the existing openPack / cutIn steps by watching their classes, so the gacha logic and timings stay in extras.js.
   Loaded after polish.js. Only runs while the pack screen is open. */
'use strict';

const GFX = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const COL = { R: ['#cfe3ff', '#8fc4ff'], SR: ['#e2ceff', '#b48cff'], SSR: ['#fff3c8', '#f6c35c'], UR: ['#ffd1f0', '#9ee7ff', '#fff3a8', '#c7a6ff'] };
  const colsOf = (rar) => COL[rar] || COL.R;
  let back, front, bctx, fctx, W = 0, H = 0, dpr = 1, running = false, last = 0, raf = 0, ambientOn = false;
  const parts = [], sprites = new Map();

  function mount() {
    const pack = $('pack'); if (!pack || $('pkFxBack')) return;
    back = document.createElement('canvas'); back.id = 'pkFxBack'; back.className = 'pk-fx back';
    front = document.createElement('canvas'); front.id = 'pkFx'; front.className = 'pk-fx front';
    pack.prepend(back); pack.appendChild(front);
    bctx = back.getContext('2d'); fctx = front.getContext('2d');
    addEventListener('resize', size);
  }
  function size() {
    if (!back) return;
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    for (const c of [back, front]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // soft round glow, pre-rendered per colour so drawing a particle is a single drawImage
  function glow(col) {
    let s = sprites.get(col); if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, col); gr.addColorStop(.5, col + '55'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites.set(col, s); return s;
  }
  // cap: a 10-pull piles bursts on top of the 55 ambient motes
  function add(p) { if (parts.length < 360) parts.push(p); }

  // ---- emitters
  function spark(x, y, col, { n = 24, speed = 520, spread = Math.PI * 2, dir = 0, life = .9, size = 2.2, grav = 380, layer = 'front' } = {}) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - .5) * spread, v = speed * (.35 + Math.random() * .8);
      add({ k: 'spark', x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (.6 + Math.random() * .6), w: size * (.6 + Math.random() * .8), col: Array.isArray(col) ? pick(col) : col, grav, drag: 2.2, layer });
    }
  }
  function orbs(x, y, col, { n = 10, speed = 160, life = 1.3, size = 26, layer = 'front', rise = 0 } = {}) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * Math.random();
      add({ k: 'orb', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rise, t: 0, life: life * (.6 + Math.random() * .7), r: size * (.5 + Math.random()), col: Array.isArray(col) ? pick(col) : col, drag: 1.6, grav: 0, layer, tw: Math.random() * 6 });
    }
  }
  // particles that fly in from a ring and gather at a point (the "charge" before a rare flip)
  function gather(x, y, col, { n = 26, radius = 180, life = .62 } = {}) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = radius * (.7 + Math.random() * .6);
      add({ k: 'gather', sx: x + Math.cos(a) * r, sy: y + Math.sin(a) * r, x, y, tx: x, ty: y, t: -Math.random() * .25, life, col: Array.isArray(col) ? pick(col) : col, r: 10 + Math.random() * 12, layer: 'front' });
    }
  }
  // rising embers in a column (the light pillar out of the pack)
  function pillar(x, y, col, { n = 40, width = 60, life = 1.4 } = {}) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      add({ k: 'orb', x: x + (Math.random() - .5) * width, y: y + Math.random() * 40, vx: (Math.random() - .5) * 30, vy: -(260 + Math.random() * 520), t: -Math.random() * .5, life: life * (.5 + Math.random() * .7), r: 6 + Math.random() * 14, col: Array.isArray(col) ? pick(col) : col, drag: .4, grav: 0, layer: 'front', tw: Math.random() * 6 });
    }
  }
  // drifting petals for SSR/UR moments
  function petals(n = 14, cols = ['#ff9cc6', '#ffb8d6', '#ff7fb4']) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      add({ k: 'petal', x: Math.random() * W * 1.1 - W * .05, y: -20 - Math.random() * H * .5, vx: 30 + Math.random() * 60, vy: 70 + Math.random() * 90, t: -Math.random() * 1.2, life: 4 + Math.random() * 2, rot: Math.random() * 6.3, vr: (Math.random() - .5) * 5, sw: Math.random() * 6.3, s: 9 + Math.random() * 7, col: pick(cols), layer: 'front' });
    }
  }
  // quiet star dust behind everything while the pack screen is open
  function ambient(col) {
    if (reduce.matches) return;
    for (let i = 0; i < 46; i++) add({ k: 'dust', x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 8, vy: -(4 + Math.random() * 14), t: Math.random() * 6, life: 1e9, r: 1 + Math.random() * 2.4, col: Math.random() < .3 ? col : '#ffffff', tw: Math.random() * 6, layer: 'back' });
    for (let i = 0; i < 9; i++) add({ k: 'bokeh', x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 6, vy: -(2 + Math.random() * 5), t: 0, life: 1e9, r: 30 + Math.random() * 70, col, a: .05 + Math.random() * .07, tw: Math.random() * 6, layer: 'back' });
  }

  // ---- loop
  function tick(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    bctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H);
    bctx.globalCompositeOperation = fctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.t < 0) continue;
      if (p.t > p.life) { parts.splice(i, 1); continue; }
      const c = p.layer === 'back' ? bctx : fctx, f = p.t / p.life;
      if (p.k === 'spark') {
        p.px = p.x; p.py = p.y; const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const a = 1 - f * f;
        c.strokeStyle = p.col; c.globalAlpha = a; c.lineWidth = p.w; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.px - (p.x - p.px) * 2.2, p.py - (p.y - p.py) * 2.2); c.lineTo(p.x, p.y); c.stroke();
        c.globalAlpha = a * .8; const g = glow(p.col), s = p.w * 7; c.drawImage(g, p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.k === 'orb') {
        const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt;
        const a = Math.sin(Math.PI * Math.min(1, f * 1.15)) * (.75 + .25 * Math.sin(p.t * 9 + p.tw));
        c.globalAlpha = Math.max(0, a); const s = p.r * (1 - f * .4); c.drawImage(glow(p.col), p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.k === 'gather') {
        const e = Math.min(1, f), q = e * e * e; p.x = p.sx + (p.tx - p.sx) * q; p.y = p.sy + (p.ty - p.sy) * q;
        c.globalAlpha = Math.min(1, e * 3) * (1 - Math.max(0, (e - .85) / .15)); const s = p.r; c.drawImage(glow(p.col), p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.k === 'petal') {
        p.sw += dt * 2; p.x += (p.vx + Math.sin(p.sw) * 40) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, p.t * 2) * (1 - Math.max(0, (f - .8) / .2)) * .9;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, .55 + .45 * Math.sin(p.sw * 1.3));
        c.fillStyle = p.col; c.beginPath(); c.ellipse(0, 0, p.s, p.s * .55, 0, 0, Math.PI * 2); c.fill(); c.restore();
        c.globalCompositeOperation = 'lighter';
      } else if (p.k === 'dust' || p.k === 'bokeh') {
        p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < -80) { p.y = H + 60; p.x = Math.random() * W; }
        const tw = .55 + .45 * Math.sin(p.t * (p.k === 'dust' ? 2.2 : .6) + p.tw);
        c.globalAlpha = (p.k === 'bokeh' ? p.a : .5) * tw; const s = p.k === 'bokeh' ? p.r : p.r * 6; c.drawImage(glow(p.col), p.x - s / 2, p.y - s / 2, s, s);
      }
    }
    bctx.globalAlpha = fctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  }
  function start(col) {
    mount(); size(); if (running) return;
    running = true; last = performance.now();
    if (!ambientOn) { ambient(col); ambientOn = true; }
    raf = requestAnimationFrame(tick);
  }
  function stop() { running = false; cancelAnimationFrame(raf); parts.length = 0; ambientOn = false; if (bctx) { bctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H); } }
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  return { start, stop, spark, orbs, gather, pillar, petals, center, colsOf, get running() { return running; } };
})();

// ---------------------------------------------------------------- hooks into the existing pack flow
(() => {
  const pack = $('pack'); if (!pack) return;
  const bestRar = () => { const c = getComputedStyle(pack).getPropertyValue('--rc').trim().toLowerCase(); return Object.keys(RARITY).find(k => RARITY[k].color.toLowerCase() === c) || 'R'; };
  const fxCols = (rar) => GFX.colsOf(rar);

  // pack screen opens / closes
  new MutationObserver(() => {
    const open = !pack.classList.contains('hidden');
    if (open && !GFX.running) GFX.start(RARITY[bestRar()].color);
    else if (!open && GFX.running) GFX.stop();
    pack.classList.toggle('pk-done', pack.classList.contains('revealed'));
  }).observe(pack, { attributes: true, attributeFilter: ['class'] });

  // tear: sparks along the tear line and a puff of light out of the opening
  const pk = $('pkPack');
  new MutationObserver(() => {
    if (!pk.classList.contains('torn') || pk.dataset.fxTorn) return; pk.dataset.fxTorn = '1';
    const r = pk.getBoundingClientRect(), y = r.top + r.height * .15, rar = bestRar(), cols = ['#ffffff', ...fxCols(rar)];
    for (let k = 0; k < 7; k++) GFX.spark(r.left + r.width * (k + .5) / 7, y, cols, { n: 6, speed: 420, dir: -Math.PI / 2, spread: 2.2, life: .8 });
    GFX.orbs(r.left + r.width / 2, y, fxCols(rar), { n: 12, speed: 120, size: 60, life: 1.1, rise: 60 });
  }).observe(pk, { attributes: true, attributeFilter: ['class'] });
  // the pack gets re-used: clear the flag when it is reset for the next opening
  new MutationObserver(() => { if (!pk.classList.contains('torn')) delete pk.dataset.fxTorn; }).observe(pk, { attributes: true, attributeFilter: ['class'] });

  // light pillar: embers stream up in the colour of the best card
  const beam = $('pkBeam');
  new MutationObserver(() => {
    if (!beam.classList.contains('on') || beam.classList.contains('fade') || beam.dataset.fx === beam.className) return;
    beam.dataset.fx = beam.className;
    const r = pk.getBoundingClientRect(), rar = bestRar(), top = TOP[rar];
    GFX.pillar(r.left + r.width / 2, r.top + r.height * .2, ['#ffffff', ...fxCols(rar)], { n: top ? 90 : 46, width: top ? 120 : 70 });
    if (top) setTimeout(() => GFX.spark(r.left + r.width / 2, r.top + r.height * .2, ['#ffffff', ...fxCols(rar)], { n: 70, speed: 900, life: 1.1, size: 2.6 }), 450);
  }).observe(beam, { attributes: true, attributeFilter: ['class'] });

  // cards: index for the fan shuffle, light gathering before a rare flip, a burst on the flip
  const wrap = $('pkCards');
  const watchCard = (c) => new MutationObserver(() => {
    const rar = (c.className.match(/r-(\w+)/) || [])[1] || 'R';
    if (c.classList.contains('charge') && !c.dataset.fxCharge) {
      c.dataset.fxCharge = '1'; const [x, y] = GFX.center(c);
      GFX.gather(x, y, TOP[rar] ? fxCols('SR') : fxCols(rar), { n: TOP[rar] ? 34 : 20, radius: TOP[rar] ? 220 : 150 });
      if (TOP[rar]) setTimeout(() => { const [x2, y2] = GFX.center(c); GFX.gather(x2, y2, fxCols(rar), { n: 40, radius: 260, life: .5 }); }, 640);
    }
    if (c.classList.contains('flip') && !c.dataset.fxFlip) {
      c.dataset.fxFlip = '1';
      setTimeout(() => {
        const [x, y, r] = GFX.center(c), cols = ['#ffffff', ...fxCols(rar)], big = { R: .45, SR: .8, SSR: 1.2, UR: 1.5 }[rar] || .5;
        GFX.spark(x, y, cols, { n: Math.round(46 * big), speed: 300 + 420 * big, life: .55 + .35 * big, size: 1.6 + big });
        GFX.orbs(x, y, fxCols(rar), { n: Math.round(8 * big), speed: 90 * big, size: r.width * .5, life: .9 });
      }, 140);
    }
  }).observe(c, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => {
    const cards = [...wrap.children], n = cards.length;
    cards.forEach((c, i) => { if (c.dataset.fi) return; c.dataset.fi = i; c.style.setProperty('--fi', i); c.style.setProperty('--fo', (i - (n - 1) / 2).toFixed(2)); c.style.setProperty('--fn', n); watchCard(c); });
  }).observe(wrap, { childList: true });
})();

// confetti → light: sparks raining from the top and drifting petals (no paper)
// (replaces the old paper confetti; flashScreen stays in extras.js, and the coloured bloom is the CSS on #pkFlash)
function confetti(n = 28) {
  if (!GFX.running) return;
  const rar = Object.keys(RARITY).find(k => RARITY[k].color.toLowerCase() === getComputedStyle($('pack')).getPropertyValue('--rc').trim().toLowerCase()) || 'SSR';
  for (let k = 0; k < 6; k++) setTimeout(() => GFX.orbs(innerWidth * (.1 + Math.random() * .8), innerHeight * (.15 + Math.random() * .3), GFX.colsOf(rar), { n: Math.round(n / 4), speed: 70, size: 20, life: 1.2 }), k * 110);
  GFX.petals(Math.round(n * .4), rar === 'UR' ? ['#ff9cd2', '#a8e6ff', '#ffe08a', '#c7a6ff'] : ['#ff9cc6', '#ffd27a', '#ffb8d6']);
}

// cut-in: letterbox, bloom, speed lines, stars that ignite with sparks, embers for SSR/UR
(() => {
  const cut = $('pkCut'); if (!cut) return;
  if (!cut.querySelector('.ci-bar')) {
    cut.insertAdjacentHTML('afterbegin', '<div class="ci-speed" aria-hidden="true"></div><div class="ci-halo" aria-hidden="true"></div>');
    cut.insertAdjacentHTML('beforeend', '<div class="ci-bar t" aria-hidden="true"></div><div class="ci-bar b" aria-hidden="true"></div><div class="ci-bloom" aria-hidden="true"></div>');
    $('ciRar').insertAdjacentHTML('afterend', '<span class="ci-rule" aria-hidden="true"></span>');
  }
})();
// extras.js cutIn calls this once the cut-in is on screen
function cutInFx(it) {
  const cut = $('pkCut'); if (!cut) return;
  const top = TOP[it.rar];
  // stars ignite one by one, each with a small spark
  setTimeout(() => {
    [...$('ciStars').children].forEach((s, i) => setTimeout(() => { if (cut.classList.contains('hidden')) return; const [x, y] = GFX.center(s); GFX.spark(x, y, ['#fff3c8', '#f6c35c', '#ffffff'], { n: 9, speed: 260, life: .45, size: 1.6, grav: 120 }); }, i * 60));
  }, 720);
  // a burst behind her as she lands, then embers and petals for the top rarities
  setTimeout(() => { if (cut.classList.contains('hidden')) return; GFX.spark(innerWidth * .2, innerHeight * .22, GFX.colsOf(it.rar), { n: top ? 60 : 30, speed: top ? 800 : 500, life: 1, size: top ? 2.2 : 1.8 }); }, 260);
  if (top) {
    setTimeout(() => GFX.petals(16, it.rar === 'UR' ? ['#ff9cd2', '#a8e6ff', '#ffe08a', '#c7a6ff'] : ['#ff9cc6', '#ffd27a', '#ffb8d6']), 500);
  }
}

// card shuffle: dealt cards light up in their rarity colour, SSR/UR send out rings, and a tap during the riffle
// skips it (the deal still starts on the existing timer in openPack, so only the visual is cut short)
(() => {
  const wrap = $('pkCards'), pack = $('pack'); if (!wrap || !pack) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const shock = (rar) => {
    if (reduce.matches || !TOP[rar]) return;
    const cols = GFX.colsOf(rar);
    for (let k = 0; k < (rar === 'UR' ? 2 : 1); k++) setTimeout(() => {
      const s = document.createElement('div'); s.className = 'gx-shock'; s.style.setProperty('--rc', cols[1]);
      pack.appendChild(s); setTimeout(() => s.remove(), 1000);
    }, k * 170);
    GFX.spark(innerWidth / 2, innerHeight * .44, ['#ffffff', ...cols], { n: rar === 'UR' ? 90 : 40, speed: rar === 'UR' ? 900 : 600, life: .9, size: 2 });
  };
  // deal starts when openPack removes .stacked; run the glow once per deal
  new MutationObserver(() => {
    if (wrap.classList.contains('stacked')) { delete wrap.dataset.gxDeal; return; }
    if (wrap.dataset.gxDeal || !wrap.classList.contains('show')) return;
    wrap.dataset.gxDeal = '1';
    const cards = [...wrap.children], rars = cards.map(c => (c.className.match(/r-(\w+)/) || [])[1] || 'R');
    cards.forEach((c, i) => setTimeout(() => {
      if (!wrap.classList.contains('show')) return;
      c.classList.add('lit');
      if (TOP[rars[i]]) { const [x, y] = GFX.center(c); GFX.spark(x, y, ['#ffffff', ...GFX.colsOf(rars[i])], { n: 10, speed: 320, life: .5, size: 1.8 }); }
    }, i * 75));
    const best = rars.reduce((a, r) => RANK[r] > RANK[a] ? r : a, 'R');
    setTimeout(() => shock(best), (cards.length - 1) * 75 + 700);
  }).observe(wrap, { attributes: true, attributeFilter: ['class'] });
  // tap during the riffle: drop the animation and sparks mark the cut
  wrap.addEventListener('click', () => {
    if (!wrap.classList.contains('shuffle')) return;
    wrap.classList.remove('shuffle');
    const [x, y] = GFX.center(wrap); GFX.spark(x, y, ['#ffffff', '#fff3c8'], { n: 14, speed: 300, life: .5, size: 1.6 });
  });
})();
