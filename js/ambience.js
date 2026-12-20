/* Senpai Study Lounge — ambience: a background tint that follows the time of day, and room particles
   (dust motes indoors, fireflies at dusk outside, rain on rainy beach evenings). The music crossfade
   between scenes lives in audio.js setMood. Hooks: core.js renderScene → onSceneRender(time);
   core.js particles → avOwnsParticles(). Data in data.js: ROOM_PARTICLES, RAINY_DAY_CHANCE, TOD_TINTS. */
const AMBIENCE = (() => {
  const bg = $('bg'), coreFx = $('fx');
  const tint = document.createElement('div'); tint.id = 'avTint'; tint.setAttribute('aria-hidden', 'true');
  bg.insertAdjacentElement('afterend', tint);
  const cv = document.createElement('canvas'); cv.id = 'avFx'; cv.setAttribute('aria-hidden', 'true');
  coreFx.insertAdjacentElement('afterend', cv);
  const ctx = cv.getContext && cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind = 'core', W = 0, H = 0, P = [], running = false;

  // the same answer all day: a small hash of the local date
  function rainyToday() {
    const d = typeof dateStr === 'function' ? dateStr() : new Date().toDateString();
    let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return ((h >>> 0) % 1000) / 1000 < RAINY_DAY_CHANCE;
  }
  function tintKey(time) {
    if (S.timeMode === 'auto') return TOD_TINTS[currentPeriod().key] || 'clear';
    return time === 'sunset' ? 'evening' : time === 'night' ? 'night' : 'morning';
  }
  function kindFor(time) {
    const room = ROOM_PARTICLES[S.location]; if (!room) return 'core';
    if (room.rainy && time !== 'morning' && rainyToday()) return room.rainy;
    return room[time] || 'core';
  }

  function onSceneRender(time) {
    const t = tintKey(time);
    if (tint.dataset.tod !== t) tint.dataset.tod = t;
    const k = kindFor(time);
    if (k !== kind) { kind = k; seed(); }
  }
  function owns() { return kind !== 'core'; }

  function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  function seed() {
    resize(); P = [];
    const n = kind === 'rain' ? 90 : kind === 'fireflies' ? 22 : kind === 'motes' ? 30 : 0;
    for (let i = 0; i < n; i++) P.push(make(true));
    if (ctx) ctx.clearRect(0, 0, W, H);
    if (n && !running) { running = true; requestAnimationFrame(frame); }
    if (reduce && n) draw(0);
  }
  function make(anywhere) {
    const r = Math.random;
    if (kind === 'rain') return { x: r() * W * 1.2 - W * .1, y: anywhere ? r() * H : -20 - r() * 80, l: 12 + r() * 16, v: 9 + r() * 6 };
    if (kind === 'fireflies') return { x: r() * W, y: H * (.35 + r() * .6), a: r() * 6.28, s: 1.6 + r() * 1.8, ph: r() * 6.28, sp: .15 + r() * .3 };
    return { x: r() * W, y: r() * H, s: .8 + r() * 1.6, vx: (r() - .5) * .12, vy: -(.03 + r() * .1), ph: r() * 6.28 };
  }
  let last = 0;
  function frame(now) {
    if (kind === 'core' || !ctx) { running = false; if (ctx) ctx.clearRect(0, 0, W, H); return; }
    const hidden = document.body.classList.contains('pk-open') || document.body.classList.contains('on-title') || document.hidden;
    if (!hidden) draw(Math.min(50, now - (last || now)));
    last = now;
    if (!reduce) requestAnimationFrame(frame); else running = false;
  }
  function draw(dt) {
    const k = dt / 16.7;
    ctx.clearRect(0, 0, W, H);
    if (kind === 'rain') {
      ctx.strokeStyle = 'rgba(200,220,255,.35)'; ctx.lineWidth = 1.1; ctx.beginPath();
      for (const p of P) {
        p.y += p.v * k; p.x -= p.v * .22 * k;
        if (p.y > H + 20) Object.assign(p, make(false));
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * .22, p.y - p.l);
      }
      ctx.stroke();
    } else if (kind === 'fireflies') {
      for (const p of P) {
        p.a += (Math.random() - .5) * .25 * k; p.x += Math.cos(p.a) * p.sp * k; p.y += Math.sin(p.a) * p.sp * .7 * k; p.ph += .035 * k;
        if (p.x < -20) p.x = W + 10; if (p.x > W + 20) p.x = -10; if (p.y < H * .25) p.a = Math.abs(p.a); if (p.y > H + 10) p.a = -Math.abs(p.a);
        const glow = .25 + .75 * Math.max(0, Math.sin(p.ph));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 6);
        g.addColorStop(0, `rgba(255,250,170,${.9 * glow})`); g.addColorStop(.25, `rgba(220,255,120,${.35 * glow})`); g.addColorStop(1, 'rgba(200,255,100,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 6, 0, 6.28); ctx.fill();
      }
    } else {
      for (const p of P) {
        p.x += (p.vx + Math.sin(p.ph += .01 * k) * .05) * k; p.y += p.vy * k;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        ctx.fillStyle = `rgba(255,244,220,${.25 + .2 * Math.sin(p.ph * 2)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.fill();
      }
    }
  }
  addEventListener('resize', () => { if (kind !== 'core') seed(); });
  try { onSceneRender(sceneTime()); } catch (e) {} // the first renderScene ran before this file loaded
  return { onSceneRender, owns, rainyToday, kind: () => kind };
})();
function onSceneRender(time) { AMBIENCE.onSceneRender(time); }
function avOwnsParticles() { return AMBIENCE.owns(); }
