/* fx-polish: the moving parts that CSS alone can't place. Loaded last; changes no game state.
   Watches the same classes and elements the game already uses (like gacha-fx.js does), so nothing in
   extras.js or story.js is reassigned. Every hook is guarded, and all of it is skipped for reduced motion.
   - hanko: impact lines, an ink ring and a few droplets where the seal lands, and a paper dent
   - polaroid: a camera flash on each shutter sound, and a paper flick when each photo lands
   - gacha flip: a landing ring under the card, a stage thump for SSR/UR, a holo sheen on SR and better
   - cut-in: a white flash and a shake on the pull sound, when RARITY hits */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => RM.matches;
  const play = (n) => { if (typeof sfx === 'function') sfx(n); };
  const later = (fn, ms) => setTimeout(fn, ms);

  // ---------------------------------------------------------------- hanko
  // the wet seal is inserted on the press frame (hankoOn @460ms): that is the moment of impact
  function hankoHit(seal) {
    if (calm() || seal.dataset.fx) return; seal.dataset.fx = '1';
    const r = seal.getBoundingClientRect(); if (!r.width) return;
    const host = seal.closest('.stamp, .day') || seal.parentElement;
    if (host) { host.classList.remove('fx-dent'); void host.offsetWidth; host.classList.add('fx-dent'); later(() => host.classList.remove('fx-dent'), 400); }
    const hit = document.createElement('div'); hit.className = 'fx-hk-hit';
    const sz = Math.max(48, r.width * 1.25);
    Object.assign(hit.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' }); hit.style.setProperty('--sz', sz + 'px');
    let html = '<b></b>';
    for (let k = 0; k < 8; k++) html += `<i style="--a:${(k * 45 + 22.5 + (Math.random() * 10 - 5)).toFixed(1)}deg"></i>`;
    hit.innerHTML = html; document.body.appendChild(hit);
    // droplets: thrown out and up a little, they fall and fade (WAAPI, transform/opacity only)
    for (let k = 0; k < 6; k++) {
      const u = document.createElement('u'), d = 2.5 + Math.random() * 4;
      u.style.setProperty('--d', d.toFixed(1) + 'px'); hit.appendChild(u);
      const a = Math.random() * Math.PI * 2, dist = sz * (.45 + Math.random() * .35);
      const x = Math.cos(a) * dist, y = Math.sin(a) * dist * .7;
      u.animate([
        { opacity: 1, transform: 'translate(0,0) scale(1.3)' },
        { opacity: 1, transform: `translate(${(x * .6).toFixed(1)}px,${(y * .6 - 14).toFixed(1)}px) scale(1)`, offset: .45 },
        { opacity: .9, transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(.9,.7)`, offset: .8 },
        { opacity: 0, transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(.9,.7)` }
      ], { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    later(() => hit.remove(), 1000);
  }

  // ---------------------------------------------------------------- polaroid
  // story.js levelRewards plays the shutter at 500 + i*380 ms; the CSS throw starts on the same beat
  // and lands 720ms later
  function photoDrop(el) {
    if (calm()) return;
    const photos = el.querySelectorAll('#pdPhotos .polaroid.drop');
    photos.forEach((p, i) => {
      const t = 500 + i * 380;
      later(() => { if (el.classList.contains('hidden')) return; const f = document.createElement('div'); f.className = 'fx-pd-flash'; el.appendChild(f); later(() => f.remove(), 420); }, t);
      later(() => { if (!el.classList.contains('hidden')) play('deal'); }, t + 540);
    });
  }

  // ---------------------------------------------------------------- gacha flip
  const LAND = { R: 430, SR: 525, SSR: 660, UR: 660 }; // ~80% of the flip animation, when the card touches down
  function cardFlip(c) {
    if (calm() || c.dataset.fxLand) return; c.dataset.fxLand = '1';
    const rar = (c.className.match(/\br-(\w+)/) || [])[1] || 'R';
    later(() => {
      if (!c.isConnected) return;
      const ring = document.createElement('i'); ring.className = 'fx-land'; c.appendChild(ring); later(() => ring.remove(), 560);
      if (rar === 'SSR' || rar === 'UR') {
        const wrap = c.parentElement; if (wrap) { wrap.classList.remove('fx-thump'); void wrap.offsetWidth; wrap.classList.add('fx-thump'); later(() => wrap.classList.remove('fx-thump'), 320); }
        if (typeof GFX !== 'undefined' && GFX.running) { const r = c.getBoundingClientRect(); GFX.spark(r.left + r.width / 2, r.bottom - 6, ['#ffffff', ...GFX.colsOf(rar)], { n: 22, speed: 360, dir: -Math.PI / 2, spread: 2.6, life: .5, size: 1.6, grav: 520 }); }
      }
    }, LAND[rar] || 430);
    if (rar !== 'R') {
      const front = c.querySelector('.pc-front');
      if (front && !front.querySelector('.fx-holo')) { const h = document.createElement('span'); h.className = 'fx-holo'; front.appendChild(h); }
    }
  }

  // ---------------------------------------------------------------- cut-in
  function cutHit(cut) {
    if (calm()) return;
    const rar = cut.dataset.rar || 'SR', big = rar === 'SSR' || rar === 'UR';
    later(() => {
      if (cut.classList.contains('hidden') || !cut.classList.contains('go')) return;
      const f = document.createElement('div'); f.className = 'fx-ci-hit'; cut.appendChild(f); later(() => f.remove(), 300);
      cut.classList.remove('fx-shake', 'big'); void cut.offsetWidth; cut.classList.add('fx-shake'); if (big) cut.classList.add('big');
      later(() => cut.classList.remove('fx-shake', 'big'), 420);
    }, 370);
  }

  // ---------------------------------------------------------------- wiring
  const start = () => {
    // hanko seals can appear anywhere (daily card, calendar): watch for the wet seal being added
    new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches && n.matches('.seal.wet')) hankoHit(n);
      }
    }).observe(document.body, { childList: true, subtree: true });

    const pd = document.getElementById('photoDrop');
    if (pd) new MutationObserver(() => {
      const open = !pd.classList.contains('hidden');
      if (open && !pd.dataset.fxOpen) { pd.dataset.fxOpen = '1'; photoDrop(pd); }
      else if (!open) delete pd.dataset.fxOpen;
    }).observe(pd, { attributes: true, attributeFilter: ['class'] });

    const wrap = document.getElementById('pkCards');
    if (wrap) {
      const watch = (c) => { if (c.dataset.fxWatch) return; c.dataset.fxWatch = '1'; new MutationObserver(() => { if (c.classList.contains('flip')) cardFlip(c); }).observe(c, { attributes: true, attributeFilter: ['class'] }); };
      new MutationObserver(() => [...wrap.children].forEach(watch)).observe(wrap, { childList: true });
      [...wrap.children].forEach(watch);
    }

    const cut = document.getElementById('pkCut');
    if (cut) new MutationObserver(() => {
      const on = cut.classList.contains('go') && !cut.classList.contains('hidden');
      if (on && !cut.dataset.fxGo) { cut.dataset.fxGo = '1'; cutHit(cut); }
      else if (!on) delete cut.dataset.fxGo;
    }).observe(cut, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
