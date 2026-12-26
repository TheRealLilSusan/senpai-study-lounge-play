// Dec 23: Aoi's eyes follow the cursor on her normal (smug) face, and glance around on their own when the cursor rests.
// Each sprite in EYE_DATA has a 3-cell strip: the eye with the iris painted out, the iris, and the lashes/glasses on top.
(() => {
  if (typeof EYE_DATA === 'undefined') return;
  let el = null, iris = null, key = '', since = 0, x = 0, y = 0, tx = 0, ty = 0, mx = null, my = null, moved = 0, nextGlance = 0, last = 0;
  const cell = (pos) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;background-size:300% 100%;background-position:${pos} 0;background-repeat:no-repeat`; return d; };
  function make(parent) {
    el = document.createElement('div'); el.id = 'eyeLayer'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;pointer-events:none;opacity:0';
    const m = document.createElement('div'); m.style.cssText = 'position:absolute;inset:0;-webkit-mask-size:300% 100%;mask-size:300% 100%;-webkit-mask-position:0 0;mask-position:0 0;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat';
    iris = cell('50%'); m.appendChild(iris);
    el.append(cell('0%'), m, cell('100%')); el._m = m; parent.appendChild(el);
  }
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; moved = performance.now(); }, { passive: true });
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 0.1); last = t;
    const front = $(spriteFront), src = front && front.getAttribute('src'), base = (u) => u && u.replace(/-p\d\.webp$/, '.webp'); // poses share one head and one strip
    const d = src && (EYE_DATA[src] || EYE_DATA[src.replace(/-p\d\.webp$/, '.webp')]);
    const on = d && isAoi() && !spriteOverride && currentExpr === 'smug' && base(src) === base(spriteSrc()) && !reduceMotion.matches && !document.body.classList.contains('on-title');
    if (!on) { if (el) el.style.opacity = 0; key = ''; return; }
    if (!el) { const f = $('faceImg'); if (!f) return; make(f.parentNode); }
    if (key !== base(src)) { // new sprite: place the strip, wait for any blend to finish before showing
      key = base(src); since = t; const url = `url("eyes/${src.split('/').pop().replace(/-p\d\.webp$/, '.webp')}")`; // poses share the base strip (same head)
      el.style.left = d[0] / 12.8 + '%'; el.style.top = d[1] / 16.4 + '%'; el.style.width = d[2] / 12.8 + '%'; el.style.height = d[3] / 16.4 + '%';
      el.querySelectorAll('div').forEach((c) => { if (c !== el._m) c.style.backgroundImage = url; });
      el._m.style.webkitMaskImage = el._m.style.maskImage = url; x = y = tx = ty = 0;
    }
    el.style.zIndex = zTop + 5; el.style.opacity = t - since > 260 ? 1 : 0; // zTop + 5: stays above a body image brought up in the same frame (pose cut)
    // where to look: at the cursor while it moves, otherwise an occasional idle glance (mostly back at you)
    const r = el.getBoundingClientRect();
    if (mx != null && t - moved < 2500) {
      tx = Math.max(-1, Math.min(1, (mx - (r.left + r.width / 2)) / (innerWidth * 0.35)));
      ty = Math.max(-1, Math.min(1, (my - (r.top + r.height / 2)) / (innerHeight * 0.35)));
    } else if (t > nextGlance) {
      const look = Math.random() < 0.45; tx = look ? (Math.random() * 2 - 1) * 0.8 : 0; ty = look ? (Math.random() * 2 - 1) * 0.4 : 0;
      nextGlance = t + 1200 + Math.random() * 2800;
    }
    const k = 1 - Math.exp(-dt * 14); x += (tx - x) * k; y += (ty - y) * k; // quick, eased moves like real eye flicks
    const iw = d[4], sx = x * iw * 0.22, sy = y * iw * 0.1; // sprite px
    iris.style.transform = `translate(${sx / d[2] * 100}%,${sy / d[3] * 100}%)`;
  }
  requestAnimationFrame(frame);
})();
