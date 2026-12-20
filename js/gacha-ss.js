/* SS-tier pull (Dec 19): a WebGL light show behind the pack and the cut-in, a rarity build-up before the tear
   (the glow climbs white -> purple -> gold -> rainbow), shockwaves on rare flips, and a cinematic reveal:
   silhouette, shatter, camera from her face out to the full pose, then she breathes and catches the light.
   Plain WebGL + canvas, no libraries. Loaded last. extras.js calls ssBuildUp and SSCUT behind typeof checks;
   everything else hooks the existing pack classes, so the gacha logic and odds stay in extras.js. */
'use strict';

// ---------------------------------------------------------------- reveal pose art (Gemini, Dec 19). id -> file.
// An outfit listed here uses the pose on its card and in the cut-in once the file is on the server (probe adds it to ART).
// SR outfits only (owner, Dec 19): a simple new pose cut out on clear, no scene, so SSR/UR illustrated cards stay special.
const SS_POSES = Object.fromEntries(["swim-b2", "swim-b4", "swim-b5", "night-sheep", "night-silk", "night-cardigan", "val-b1", "val-b2", "val-b3", "rin-swim-b1", "rin-swim-b2", "rin-swim-b3", "rin-night-b1", "rin-night-b2", "rin-night-b3", "rin-val-b1", "rin-val-b2", "rin-val-b3", "mio-swim-b1", "mio-swim-b3", "mio-night-b1", "mio-night-b2", "mio-night-b3", "mio-val-b1"].map(id => [id, `poses/${id}.webp`]));
(() => {
  const lists = [SWIMSUITS, RIN_SWIMSUITS, MIO_SWIMSUITS, NIGHTWEAR, RIN_NIGHTWEAR, MIO_NIGHTWEAR, AOI_VAL, RIN_VAL, MIO_VAL].filter(Array.isArray);
  for (const l of lists) for (const o of l) { const p = SS_POSES[o.id]; if (p && !o.gacha) { o.gacha = p; if (typeof probe === 'function') probe(p); } }
})();

const SS = (() => {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const TIER = { R: ['#cfe3ff', '#7fb2ff'], SR: ['#e2ceff', '#9b6bff'], SSR: ['#fff1c2', '#f2b33c'], UR: ['#ffd1f0', '#9ee7ff'] };

  // ---------------------------------------------------------------- WebGL light: nebula swirl + god rays + shockwave rings
  const FS = `precision mediump float;
uniform vec2 R; uniform float T, I, U, W0, W1, SP; uniform vec2 C; uniform vec3 A, B;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
vec3 hue(float x){return .55+.45*cos(6.2832*(x+vec3(0.,.33,.67)));}
void main(){
  vec2 uv=(gl_FragCoord.xy-C)/R.y; float r=length(uv), a=atan(uv.y,uv.x);
  float sw=a+T*SP*.35-r*1.6;
  float neb=fb(vec2(cos(sw),sin(sw))*r*2.2+T*.08)*smoothstep(1.25,.05,r);
  float ray=pow(abs(sin(a*7.+T*SP*.5))*.5+abs(sin(a*13.-T*SP*.37))*.5,6.)*smoothstep(1.3,.1,r);
  float core=.06/(r*r+.06);
  vec3 c1=A, c2=B;
  if(U>.5){c1=hue(a/6.2832+T*.12); c2=hue(a/6.2832+T*.12+.33);}
  vec3 col=mix(c2,c1,neb)*neb*1.1+c1*ray*.9+mix(c1,vec3(1.),.5)*core*.55;
  float ring=0.;
  if(W0>0.){ring+=exp(-pow((r-W0*1.6)*14.,2.))*(1.-W0);}
  if(W1>0.){ring+=exp(-pow((r-W1*1.6)*10.,2.))*(1.-W1)*.8;}
  col+=mix(c1,vec3(1.),.6)*ring*1.6;
  col*=I;
  gl_FragColor=vec4(col,clamp(max(col.r,max(col.g,col.b)),0.,1.));
}`;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  function makeGL(host, cls, before) {
    const cv = document.createElement('canvas'); cv.className = 'ss-gl ' + cls; cv.setAttribute('aria-hidden', 'true');
    before ? host.insertBefore(cv, before) : host.appendChild(cv);
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
    if (!gl) { cv.remove(); return null; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return null; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {}; ['R', 'T', 'I', 'U', 'W0', 'W1', 'SP', 'C', 'A', 'B'].forEach(k => u[k] = gl.getUniformLocation(pr, k));
    const st = { cv, gl, u, I: 0, It: 0, A: hex('#ffffff'), B: hex('#8fb8ff'), At: null, ur: 0, w0: -1, w1: -1, sp: 1, cx: .5, cy: .5, on: false, raf: 0, last: 0, t0: performance.now() };
    const size = () => { const s = .5; cv.width = Math.max(2, Math.round(innerWidth * s)); cv.height = Math.max(2, Math.round(innerHeight * s)); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    const frame = (now) => {
      if (!st.on) return;
      const dt = Math.min(.05, (now - st.last) / 1000 || .016); st.last = now;
      st.I += (st.It - st.I) * Math.min(1, dt * 6);
      if (st.At) { for (let k = 0; k < 3; k++) { st.A[k] += (st.At[0][k] - st.A[k]) * Math.min(1, dt * 8); st.B[k] += (st.At[1][k] - st.B[k]) * Math.min(1, dt * 8); } }
      if (st.w0 >= 0) { st.w0 += dt * 1.1; if (st.w0 > 1) st.w0 = -1; }
      if (st.w1 >= 0) { st.w1 += dt * .8; if (st.w1 > 1) st.w1 = -1; }
      gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, (now - st.t0) / 1000); gl.uniform1f(u.I, st.I); gl.uniform1f(u.U, st.ur);
      gl.uniform1f(u.W0, st.w0 < 0 ? 0 : st.w0); gl.uniform1f(u.W1, st.w1 < 0 ? 0 : st.w1); gl.uniform1f(u.SP, st.sp);
      gl.uniform2f(u.C, st.cx * cv.width, (1 - st.cy) * cv.height); gl.uniform3fv(u.A, st.A); gl.uniform3fv(u.B, st.B);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      st.raf = requestAnimationFrame(frame);
    };
    st.start = () => { if (st.on) return; st.on = true; st.last = performance.now(); st.raf = requestAnimationFrame(frame); cv.classList.add('on'); };
    st.stop = () => { st.on = false; cancelAnimationFrame(st.raf); st.I = st.It = 0; st.w0 = st.w1 = -1; gl.clear(gl.COLOR_BUFFER_BIT); cv.classList.remove('on'); };
    st.color = (rar) => { const t = TIER[rar] || TIER.R; st.At = [hex(t[0]), hex(t[1])]; st.ur = rar === 'UR' ? 1 : 0; };
    st.ring = () => { if (st.w0 < 0) st.w0 = 0; else st.w1 = 0; };
    st.at = (x, y) => { st.cx = x / innerWidth; st.cy = y / innerHeight; };
    return st;
  }

  // ---------------------------------------------------------------- pull screen
  const pack = document.getElementById('pack');
  const G = pack ? makeGL(pack, 'pk', pack.firstChild) : null;
  const shake = (n) => { if (typeof juiceShake === 'function') juiceShake(n); };
  const flashEl = (() => { if (!pack) return null; const f = document.createElement('i'); f.className = 'ss-flash'; f.setAttribute('aria-hidden', 'true'); pack.appendChild(f); return f; })();
  function flash(col, strong) { if (!flashEl || reduce()) return; flashEl.style.setProperty('--fc', col || '#fff'); flashEl.classList.remove('on', 'big'); void flashEl.offsetWidth; flashEl.classList.add('on'); if (strong) flashEl.classList.add('big'); }
  if (pack && G) {
    new MutationObserver(() => {
      const open = !pack.classList.contains('hidden');
      if (open && !G.on && !reduce()) { const pk = document.getElementById('pkPack').getBoundingClientRect(); G.at(pk.left + pk.width / 2, pk.top + pk.height / 2); G.color('R'); G.It = .32; G.sp = 1; G.start(); }
      else if (!open && G.on) G.stop();
    }).observe(pack, { attributes: true, attributeFilter: ['class'] });
    const pk = document.getElementById('pkPack');
    // the tear: a ring of light, a white-hot flash, the light show surges and settles for the cards
    new MutationObserver(() => {
      if (!pk.classList.contains('torn') || pk.dataset.ssTorn) { if (!pk.classList.contains('torn')) delete pk.dataset.ssTorn; return; }
      pk.dataset.ssTorn = '1'; const best = bestRar();
      G.ring(); G.It = TOP[best] ? 1.5 : 1.05; G.sp = 2.4; flash(RARITY[best].color, TOP[best]);
      setTimeout(() => { G.It = TOP[best] ? .45 : .32; G.sp = 1.1; }, 700);
    }).observe(pk, { attributes: true, attributeFilter: ['class'] });
    // rare flips: the light moves to the card and rings out
    const wrap = document.getElementById('pkCards');
    const watch = (c) => { if (c.dataset.ssW) return; c.dataset.ssW = '1'; new MutationObserver(() => {
      if (!c.classList.contains('flip') || c.dataset.ssF) return; c.dataset.ssF = '1';
      const rar = c.dataset.rar || 'R'; if (rar === 'R') return;
      const r = c.getBoundingClientRect(); G.at(r.left + r.width / 2, r.top + r.height / 2); G.color(rar); G.ring();
      G.It = { SR: .8, SSR: 1.3, UR: 1.6 }[rar]; G.sp = 2; c.classList.add('ss-pop');
      if (TOP[rar]) { flash(RARITY[rar].color, rar === 'UR'); shake(rar === 'UR' ? 4 : 2); setTimeout(() => G.ring(), 160); }
      setTimeout(() => { G.It = .36; G.sp = 1.1; }, 900);
    }).observe(c, { attributes: true, attributeFilter: ['class'] }); };
    if (wrap) new MutationObserver(() => [...wrap.children].forEach(watch)).observe(wrap, { childList: true });
  }
  function bestRar() { const c = getComputedStyle(pack).getPropertyValue('--rc').trim().toLowerCase(); return Object.keys(RARITY).find(k => RARITY[k].color.toLowerCase() === c) || 'R'; }

  // build-up before the tear: the pack shakes harder and its glow climbs one rarity at a time up to the best card inside
  async function buildUp(best, pk, tilt) {
    const order = ['R', 'SR', 'SSR', 'UR'], steps = order.slice(0, order.indexOf(best) + 1);
    let fast = false; const hurry = () => { fast = true; }; pack.addEventListener('pointerdown', hurry);
    const wait = (ms) => fast ? sleep(Math.min(ms, 60)) : sleep(ms);
    pk.classList.add('ss-charge'); sfx('charge');
    if (G) { G.It = .55; G.sp = 1.6; const r = pk.getBoundingClientRect(); G.at(r.left + r.width / 2, r.top + r.height / 2); }
    for (let i = 0; i < steps.length; i++) {
      const rar = steps[i], col = rar === 'UR' ? '#ffffff' : TIER[rar][1];
      tilt.style.setProperty('--sk', (3 + i * 2) + 'px'); pk.style.setProperty('--ssg', col);
      pk.classList.toggle('ss-ur', rar === 'UR'); pk.classList.remove('shake', 'ss-tick'); void pk.offsetWidth; pk.classList.add('shake', 'ss-tick');
      if (G) { G.color(rar); G.It = .55 + i * .25; G.sp = 1.6 + i * .6; if (i) G.ring(); }
      if (i) { sfx(rar === 'UR' ? 'pullUR' : 'crystal'); flash(rar === 'UR' ? '#ffe6fb' : col); shake(1 + i); }
      await wait(i === 0 ? 420 : 380);
    }
    await wait(120);
    pk.classList.remove('shake', 'ss-tick'); pack.removeEventListener('pointerdown', hurry);
  }

  // ---------------------------------------------------------------- the cut-in cinematic
  const cut = document.getElementById('pkCut');
  const CG = cut ? makeGL(cut, 'ci', cut.querySelector('.ci-lines')) : null;
  const cv = cut ? Object.assign(document.createElement('canvas'), { className: 'ss-her' }) : null;
  if (cv) { cv.setAttribute('aria-hidden', 'true'); cut.insertBefore(cv, document.getElementById('ciImg')); }
  const ctx = cv && cv.getContext('2d');
  let P = null; // current play state
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const SIL = { SR: .5, SSR: .95, UR: 1.35 }; // seconds of silhouette before the shatter
  function layout(pose, iw, ih, cutout) {
    const W = innerWidth, H = innerHeight;
    if (cutout) { const h = H * .97, w = h * iw / ih; return { x: W * .975 - w, y: H * .995 - h, w, h, fx: .5, fy: .11 }; } // SR pose cut out on clear
    if (pose) { const h = H * .94, w = h * iw / ih; return { x: W * .97 - w, y: H * .98 - h, w, h, fx: .5, fy: .26 }; }
    const h = H * 1.37, w = h * iw / ih; return { x: W * .96 - w + w * .18, y: H * 1.48 - h, w, h, fx: .5, fy: .1 };
  }
  function prep(img, pose, rar, cutout) {
    const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.min(1, 1100 / ih), w = Math.round(iw * s), h = Math.round(ih * s);
    const mk = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const sil = mk(), sx = sil.getContext('2d'); sx.drawImage(img, 0, 0, w, h); sx.globalCompositeOperation = 'source-in';
    if (pose && !cutout) { // illustrated oval card: an egg of white-hot light instead of a dark oval
      const g = sx.createRadialGradient(w / 2, h * .45, 0, w / 2, h * .45, h * .55); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#fff6e0'); g.addColorStop(1, rar === 'UR' ? '#ffc6ec' : TIER[rar][1]); sx.fillStyle = g;
    } else sx.fillStyle = '#0b0718';
    sx.fillRect(0, 0, w, h);
    const glow = mk(), gx = glow.getContext('2d'); gx.filter = 'blur(14px)'; gx.drawImage(img, 0, 0, w, h); gx.filter = 'none'; gx.globalCompositeOperation = 'source-in';
    if (rar === 'UR') { const g = gx.createLinearGradient(0, 0, w, h); ['#ff9ad5', '#ffe08a', '#9ee7ff', '#c7a6ff'].forEach((c, i) => g.addColorStop(i / 3, c)); gx.fillStyle = g; } else gx.fillStyle = TIER[rar][1];
    gx.fillRect(0, 0, w, h);
    const off = mk();
    // shards: a jittered grid, two triangles per cell
    const cols = 7, rows = 9, pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const e = i === 0 || i === cols || j === 0 || j === rows; pts.push([(i + (e ? 0 : (Math.random() - .5) * .7)) / cols, (j + (e ? 0 : (Math.random() - .5) * .7)) / rows]); }
    const P = (i, j) => pts[j * (cols + 1) + i], shards = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      for (const tri of (Math.random() < .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]])) {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, ang = Math.atan2(cy - .35, cx - .5), sp = .5 + Math.random() * 1.1;
        shards.push({ tri, cx, cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - .25, vr: (Math.random() - .5) * 9 });
      }
    }
    return { img, iw, ih, w, h, sil, glow, off, shards };
  }
  function sizeCv() { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
  function draw(now) {
    if (!P) return;
    const t = typeof window.SS_DEBUG_T === 'number' ? window.SS_DEBUG_T : (now - P.t0) / 1000, A = P.art, L = P.L, sil = P.sil, W = innerWidth, H = innerHeight; // SS_DEBUG_T: test hook, freezes the cinematic at that second
    ctx.clearRect(0, 0, W, H);
    const fxS = L.x + L.w * L.fx, fyS = L.y + L.h * L.fy;
    if (t < sil) {
      // silhouette: dark figure with a rim of rarity light, slowly pushing in, the light behind her pulsing faster
      const k = t / sil, z = 1 + .06 * ease(k), pul = .55 + .45 * Math.sin(t * (6 + k * 10));
      ctx.save(); ctx.translate(fxS, fyS); ctx.scale(z, z); ctx.translate(-fxS, -fyS);
      ctx.globalAlpha = Math.min(1, t * 5) * (.6 + .4 * pul); ctx.drawImage(A.glow, L.x - L.w * .03, L.y - L.h * .02, L.w * 1.06, L.h * 1.04);
      ctx.globalAlpha = Math.min(1, t * 6); ctx.drawImage(A.sil, L.x, L.y, L.w, L.h); ctx.restore();
    } else {
      const r = t - sil, cam = ease(r / 1.45), z = 1.75 - .75 * cam;
      // camera: starts on her face near screen centre, pulls back to the full pose
      const sx = W * .6, sy = H * .4, px = sx + (fxS - sx) * cam, py = sy + (fyS - sy) * cam;
      const breathe = r > 1.2 ? Math.sin(t * 2.1) : 0, bob = r > 1.2 ? Math.sin(t * 1.15) * 4 : 0;
      // her art on an offscreen canvas: a light sway in the top of the picture (hair), then a sheen that sweeps across her
      const o = A.off, ox = o.getContext('2d'); ox.clearRect(0, 0, A.w, A.h); ox.globalCompositeOperation = 'source-over';
      const band = A.h * .4, step = 6, amp = r > 1.2 ? 1.4 : 0;
      for (let y = 0; y < A.h; y += step) {
        const f = y < band ? Math.pow(1 - y / band, 1.5) : 0, dx = amp * f * Math.sin(t * 1.7 + y * .02);
        ox.drawImage(A.img, 0, y / A.h * A.ih, A.iw, step / A.h * A.ih, dx, y, A.w, step + .6);
      }
      const sw = ((t - sil - .4) % 4.2) / 1.1;
      if (sw > 0 && sw < 1) { ox.globalCompositeOperation = 'source-atop'; const gx = -A.w * .6 + sw * A.w * 2.2, g = ox.createLinearGradient(gx, 0, gx + A.w * .5, A.h * .35);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ox.fillStyle = g; ox.fillRect(0, 0, A.w, A.h); }
      ctx.save(); ctx.translate(px, py + bob); ctx.scale(z, z * (1 + .005 * breathe)); ctx.translate(-fxS, -fyS);
      ctx.globalAlpha = .5 + .25 * Math.sin(t * 2.2); ctx.drawImage(A.glow, L.x - L.w * .025, L.y - L.h * .015, L.w * 1.05, L.h * 1.03);
      ctx.globalAlpha = 1; ctx.drawImage(o, L.x, L.y, L.w, L.h); ctx.restore();
      // white-hot flash fading off her
      if (r < .45) { ctx.globalAlpha = 1 - r / .45; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      // the silhouette shatters outward over the reveal
      if (r < .9 && !P.skipped) {
        const k = r / .9, sp = Math.min(W, H) * 1.1;
        for (const s of A.shards) {
          ctx.save(); ctx.globalAlpha = (1 - k) * (1 - k);
          const cx = L.x + s.cx * L.w, cy = L.y + s.cy * L.h;
          ctx.translate(cx + s.vx * sp * k * (1 + k), cy + s.vy * sp * k * (1 + k) + 300 * k * k); ctx.rotate(s.vr * k); ctx.translate(-cx, -cy);
          ctx.beginPath(); s.tri.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](L.x + p[0] * L.w, L.y + p[1] * L.h)); ctx.closePath(); ctx.clip();
          ctx.drawImage(A.glow, L.x, L.y, L.w, L.h); ctx.globalAlpha *= .5; ctx.drawImage(A.sil, L.x, L.y, L.w, L.h);
          ctx.restore();
        }
      }
    }
    P.raf = requestAnimationFrame(draw);
  }
  function reveal() {
    if (!P || P.revealed) return; P.revealed = true;
    cut.classList.add('ss-on'); sfx('stamp'); shake(P.rar === 'UR' ? 5 : P.rar === 'SSR' ? 4 : 2);
    if (CG) { CG.color(P.rar); CG.ring(); setTimeout(() => CG.ring(), 180); CG.It = P.rar === 'SR' ? 1 : 1.35; CG.sp = 2.6; setTimeout(() => { if (CG.on) { CG.It = P.rar === 'SR' ? .55 : .75; CG.sp = 1; } }, 900); }
  }
  // returns the delay (ms) until her full reveal, so extras.js can time the jingle and the tap to it
  function play(it) {
    stop();
    if (!cut || !cv || reduce() || !it.img) return 0;
    const img = document.getElementById('ciImg'), pose = img.classList.contains('pose'), rar = SIL[it.rar] ? it.rar : 'SR';
    if (!img.complete || !img.naturalWidth) return 0; // not decoded yet: the old cut-in plays
    const cutout = /(^|\/)poses\//.test(it.img), art = prep(img, pose, rar, cutout);
    sizeCv(); cut.classList.add('ss'); cut.classList.remove('ss-on');
    P = { t0: performance.now(), art, cut: cutout, L: layout(pose, art.iw, art.ih, cutout), sil: SIL[rar], rar, revealed: false, skipped: false, raf: 0, timers: [] };
    if (CG) { const L = P.L; CG.at(L.x + L.w * .5, L.y + L.h * .45); CG.color('R'); CG.It = .5; CG.sp = 1.4; CG.start();
      P.timers.push(setTimeout(() => { if (P) { CG.color('SR'); CG.It = .8; CG.sp = 2.4; } }, P.sil * 400));
      if (rar !== 'SR') P.timers.push(setTimeout(() => { if (P) { CG.color(rar); CG.It = 1.05; CG.sp = 3.2; CG.ring(); sfx('crystal'); } }, P.sil * 750)); }
    P.timers.push(setTimeout(reveal, P.sil * 1000));
    P.raf = requestAnimationFrame(draw);
    return Math.round(P.sil * 1000);
  }
  function skip() { if (!P || P.revealed) return false; P.t0 = performance.now() - (P.sil + 1.5) * 1000; P.skipped = true; P.timers.forEach(clearTimeout); reveal(); return true; }
  function stop() {
    if (P) { cancelAnimationFrame(P.raf); P.timers.forEach(clearTimeout); P = null; }
    // only touch the class list when needed: classList.remove always rewrites the attribute, which would re-fire the observer below forever
    if (cut && (cut.classList.contains('ss') || cut.classList.contains('ss-on'))) cut.classList.remove('ss', 'ss-on'); if (ctx) ctx.clearRect(0, 0, innerWidth, innerHeight); if (CG && CG.on) CG.stop();
  }
  if (cut) new MutationObserver(() => { if (cut.classList.contains('hidden') && (P || cut.classList.contains('ss'))) stop(); }).observe(cut, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => { if (P) { sizeCv(); P.L = layout(document.getElementById('ciImg').classList.contains('pose'), P.art.iw, P.art.ih, P.cut); } });

  const left = () => P && !P.revealed ? Math.max(0, P.sil * 1000 - (performance.now() - P.t0)) : 0;
  return { buildUp, play, skip, stop, left, get revealing() { return !!P && !P.revealed; } };
})();
function ssBuildUp(best, pk, tilt) { return SS.buildUp(best, pk, tilt); }
const SSCUT = { play: (it) => SS.play(it), skip: () => SS.skip(), left: () => SS.left(), get revealing() { return SS.revealing; } };

// the star sparks and burst in gacha-fx.js wait for her reveal
if (typeof cutInFx === 'function') {
  const base = cutInFx;
  cutInFx = function (it) { setTimeout(() => base(it), SSCUT.left()); };
}

// warm the cut-in art when a pack opens (the cinematic needs her picture decoded the moment the card flips)
if (typeof openPack === 'function') {
  const baseOpen = openPack;
  openPack = function (o) {
    try {
      (o && o.items || []).forEach(it => {
        if (!it.img || it.rar === 'R') return;
        const pose = it.img.match(/aoi-(night-satin-champagne|night-satin|night-robe|swim-b1|swim-b3|swim-ur1)\.webp$/), rinPose = it.img.match(/(rin-(?:swim|night)-(?:b4|b5|ur1))\.webp$/);
        const src = pose ? `gacha/${pose[1]}.webp` : rinPose ? `rin/gacha/${rinPose[1]}.webp` : it.img;
        const im = new Image(); im.decoding = 'async'; im.src = src; if (im.decode) im.decode().catch(() => {});
      });
    } catch (e) {}
    return baseOpen.apply(this, arguments);
  };
}
