/* juice.js: game feel. Every click reacts, right answers burst, answer streaks build a combo, big moments shake.
   Loaded after fx-polish.js. It reassigns nothing: other files call the named hooks below, guarded with typeof
   (onAnswer, juiceShake, juiceBurst). Purely visual: no yen, bond or save changes except the best-combo record.
   Reduced motion: no shake, no particles, the combo number still counts. */
'use strict';

const JUICE = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => RM.matches || document.body.classList.contains('idle-off');
  const st = { combo: 0, best: load('bestCombo', 0), hideT: 0 };

  // ---------------------------------------------------------------- screen shake
  // level 1 = a nudge (combo step), 2 = a thump (level-up stamp, S grade), 3 = a quake (UR)
  function shake(level = 2) {
    if (calm()) return;
    const b = document.body, cls = 'jz-shake' + Math.max(1, Math.min(3, level));
    b.classList.remove('jz-shake1', 'jz-shake2', 'jz-shake3'); void b.offsetWidth; b.classList.add(cls);
    clearTimeout(shake.t); shake.t = setTimeout(() => b.classList.remove(cls), level >= 3 ? 700 : 450);
  }

  // ---------------------------------------------------------------- particle burst (DOM, transform/opacity only)
  const BURST_COLS = ['#ff4f9a', '#ffd34d', '#2fd6b5', '#4fb6ff', '#ffffff', '#c26bff'];
  function burst(x, y, { n = 16, cols = BURST_COLS, dist = 90, size = 7 } = {}) {
    if (calm()) return;
    const host = document.createElement('div'); host.className = 'jz-burst'; host.style.left = x + 'px'; host.style.top = y + 'px';
    const ring = document.createElement('b'); host.appendChild(ring);
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * .4, d = dist * (.55 + Math.random() * .6);
      const s = size * (.6 + Math.random() * .8), star = i % 3 === 0;
      p.className = star ? 'st' : ''; p.style.width = p.style.height = s.toFixed(1) + 'px'; p.style.background = cols[i % cols.length];
      host.appendChild(p);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${(dx * .8).toFixed(1)}px),calc(-50% + ${(dy * .8 - 10).toFixed(1)}px)) scale(1) rotate(${star ? 180 : 0}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${(dy + 18).toFixed(1)}px)) scale(.3) rotate(${star ? 300 : 0}deg)`, opacity: 0 }
      ], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'forwards' });
    }
    document.body.appendChild(host); setTimeout(() => host.remove(), 1000);
  }
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ---------------------------------------------------------------- combo meter (HUD, under the bond card)
  let meter = null;
  function mountMeter() {
    if (meter || !$('hud')) return meter;
    meter = document.createElement('div'); meter.id = 'jzCombo'; meter.className = 'jz-combo'; meter.setAttribute('aria-live', 'polite');
    meter.innerHTML = '<span class="jc-x">×</span><b class="jc-n">0</b><span class="jc-l">combo</span><span class="jc-bar"><i></i></span><em class="jc-word"></em>';
    $('hud').appendChild(meter);
    return meter;
  }
  // tiers: the flame colour and the word that pops at each step (UI words, not her dialogue)
  const TIERS = [{ at: 2, word: '' }, { at: 3, word: 'Nice!' }, { at: 5, word: 'Great!' }, { at: 8, word: 'On fire!' }, { at: 12, word: 'Unstoppable!' }, { at: 20, word: 'Legendary!' }];
  const tierAt = (n) => TIERS.reduce((t, x, i) => n >= x.at ? i : t, -1);
  function renderMeter(stepUp) {
    const m = mountMeter(); if (!m) return;
    const n = st.combo, t = tierAt(n), next = TIERS[t + 1];
    m.querySelector('.jc-n').textContent = n;
    m.dataset.tier = Math.max(0, t);
    const lo = t >= 0 ? TIERS[t].at : 0, hi = next ? next.at : lo + 10;
    m.querySelector('.jc-bar i').style.width = Math.round(100 * Math.min(1, (n - lo) / Math.max(1, hi - lo))) + '%';
    m.classList.toggle('on', n >= 2);
    if (stepUp && n >= 2) {
      m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump');
      if (t >= 1 && n === TIERS[t].at) {
        const w = m.querySelector('.jc-word'); w.textContent = TIERS[t].word; w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
        shake(t >= 3 ? 2 : 1); if (typeof sfx === 'function') sfx(t >= 3 ? 'pullSR' : 'select');
        if (!calm()) burst(...centerOf(m), { n: 10 + t * 3, dist: 60 + t * 10, size: 6 });
      }
    }
    clearTimeout(st.hideT); st.hideT = setTimeout(() => m.classList.remove('on'), 45000);
  }
  function breakCombo() {
    const m = mountMeter(), had = st.combo;
    st.combo = 0;
    if (!m) return;
    if (had >= 2) { m.classList.remove('bump'); m.classList.add('broke'); setTimeout(() => { m.classList.remove('broke'); renderMeter(false); }, 650); }
    else renderMeter(false);
  }

  // the answer itself: a right one pops up, a wrong one shakes no (WAAPI, see onDown)
  function pulse(el, ok) {
    if (calm() || !el.animate) return;
    try {
      if (ok) el.animate([{ scale: '1' }, { scale: '1.08', offset: .35 }, { scale: '.98', offset: .7 }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
      else el.animate([{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '2px 0' }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
    } catch (err) {}
  }

  // ---------------------------------------------------------------- the hook every quiz calls
  function onAnswer(ok, btn) {
    if (ok) {
      st.combo++;
      if (st.combo > st.best) { st.best = st.combo; store('bestCombo', st.best); }
      if (btn && btn.getBoundingClientRect) { const [x, y] = centerOf(btn); burst(x, y, { n: 14 + Math.min(10, st.combo * 2) }); pulse(btn, true); }
      renderMeter(true);
      if (typeof juiceAfterAnswer === 'function') juiceAfterAnswer(true, st.combo);
    } else {
      if (btn && btn.classList) pulse(btn, false);
      breakCombo();
      if (typeof juiceAfterAnswer === 'function') juiceAfterAnswer(false, 0);
    }
  }

  // ---------------------------------------------------------------- every click reacts: a spring squash on press
  const PRESS = 'button, .choice, .tile, .lx-card, .st-card, .kq-tile, [role="button"]';
  // WAAPI on the individual `scale` property: it composes with each button's own transform and never touches
  // its CSS animation (a class swap would restart entrance animations like the choice fly-in)
  function onDown(e) {
    const el = e.target.closest && e.target.closest(PRESS);
    if (!el || el.disabled || el.id === 'dlg' || el.closest('#pack .pk-cards') || !el.animate) return;
    let hold = null;
    try { hold = el.animate([{ scale: '1' }, { scale: '.93' }], { duration: 90, easing: 'ease-out', fill: 'forwards' }); } catch (err) { return; }
    const up = () => {
      removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
      try { hold && hold.cancel(); } catch (err) {}
      if (calm() || !el.isConnected) return;
      try { el.animate([{ scale: '.93' }, { scale: '1.06', offset: .45 }, { scale: '.985', offset: .75 }, { scale: '1' }], { duration: 380, easing: 'ease-out' }); } catch (err) {}
    };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  addEventListener('pointerdown', onDown, true);
  // the dialogue box: a soft pulse where you click to continue
  document.addEventListener('pointerdown', (e) => {
    const d = e.target.closest && e.target.closest('#dlg'); if (!d || calm()) return;
    const r = d.getBoundingClientRect(), p = document.createElement('i'); p.className = 'jz-tap';
    p.style.left = (e.clientX - r.left) + 'px'; p.style.top = (e.clientY - r.top) + 'px'; d.appendChild(p); setTimeout(() => p.remove(), 500);
  }, true);

  // ---------------------------------------------------------------- level-up screen and results: shake on the stamp
  const watch = () => {
    const lu = $('levelUp');
    if (lu) new MutationObserver(() => { if (lu.classList.contains('slam') && !lu.dataset.jz) { lu.dataset.jz = '1'; shake(2); } if (!lu.classList.contains('slam')) delete lu.dataset.jz; }).observe(lu, { attributes: true, attributeFilter: ['class'] });
    // results screen: when the grade stamp lands (~.6s), S shakes hard with a gold burst, A gives a small bump
    const rs = $('results');
    if (rs) new MutationObserver(() => {
      const open = !rs.classList.contains('hidden');
      if (!open) { delete rs.dataset.jz; return; }
      if (rs.dataset.jz) return; rs.dataset.jz = '1';
      const g = ($('resGrade') || {}).textContent;
      if (g !== 'S' && g !== 'A') return;
      setTimeout(() => {
        if (rs.classList.contains('hidden')) return;
        shake(g === 'S' ? 2 : 1);
        const ge = $('resGrade'); if (!ge || calm()) return;
        const r = ge.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, g === 'S'
          ? { n: 26, cols: ['#ffe07a', '#ffb52e', '#fff', '#ff9f1a'], dist: 170, size: 9 }
          : { n: 14, cols: ['#ff9fca', '#ff4f9a', '#fff'], dist: 120, size: 7 });
      }, 600);
    }).observe(rs, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  return { shake, burst, onAnswer, get combo() { return st.combo; }, get best() { return st.best; }, breakCombo };
})();

// named hooks for the other files (they call these behind typeof checks)
function onAnswer(ok, btn) { JUICE.onAnswer(ok, btn); }
function juiceShake(level) { JUICE.shake(level); }
function juiceBurst(x, y, opts) { JUICE.burst(x, y, opts); }
