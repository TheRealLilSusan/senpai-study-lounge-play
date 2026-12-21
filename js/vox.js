// Girls' voices (VoxCPM2, locked Dec 19): every fixed line is pre-recorded in her own voice.
// Clips live in packed files voices/<girl>-<n>.json ({line: base64 mp3}), listed in voices/packs.json.
// Lines with no clip (lessons built from your slides, chat) use the PC voice server if it runs (offline copy),
// else Aoi's base voice for every girl (owner, Dec 20). Off claude.ai there is no Aoi base voice, so those lines stay text-only.
(() => {
  const LIVE = 'http://127.0.0.1:7861';
  const norm = (t) => String(t || '').replace(/[~*#_`]/g, '').replace(/\s+/g, ' ').trim();
  let PACKS = {}, live = false, seq = 0, cur = null, curUrl = null;
  const clips = {}, loading = {};
  // every girl falls back to Aoi's base voice when a line has no clip
  try { TUTOR_VOICE.rin = TUTOR_VOICE.aoi; TUTOR_VOICE.mio = TUTOR_VOICE.aoi; } catch (e) {}
  function loadGirl(g) {
    if (clips[g]) return Promise.resolve(clips[g]);
    if (loading[g]) return loading[g];
    const files = PACKS[g] || [];
    loading[g] = Promise.all(files.map(f => fetch('voices/' + f).then(r => r.ok ? r.json() : {}).catch(() => ({}))))
      .then(parts => { const m = {}; parts.forEach(p => { for (const k in p) m[norm(k)] = p[k]; }); clips[g] = m; return m; });
    return loading[g];
  }
  const ready = fetch('voices/packs.json').then(r => r.json()).then(j => { PACKS = j || {}; }).catch(() => {})
    .then(() => { loadGirl(S.tutor); setTimeout(() => ['aoi', 'rin', 'mio'].forEach(loadGirl), 4000); });
  // only look for the PC voice server when the game runs from that PC (file:// or localhost): on the hosted game
  // the probe fails for every player and newer Chrome asks for local-network permission (sweep, Dec 20)
  const local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local) fetch(LIVE + '/health', { signal: AbortSignal.timeout(1500) }).then(r => { live = r.ok; }).catch(() => {});
  function lookup(m, text) {
    const t = norm(text);
    if (m[t]) return m[t];
    const n = norm(typeof nm === 'function' ? nm() : (S.name || ''));
    if (n.length > 1 && t.includes(n)) { const k = t.split(n).join('%n'); if (m[k]) return m[k]; }
    if (S.major && t.includes(S.major)) { const k = t.split(S.major).join('%m'); if (m[k]) return m[k]; }
    return null;
  }
  // Clips play through Web Audio: one context, unlocked on the first click or key press, so later lines
  // (after a fetch or a wait) aren't blocked as autoplay, in Chrome and Safari alike. MP3 decodes everywhere.
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, src = null;
  // Safari only lets audio start inside click/key/touch events, and only once a sound has played there: a silent blip unlocks it.
  const unlock = () => { try { if (!ctx && AC) ctx = new AC(); if (ctx && ctx.state !== 'running') { ctx.resume(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } } catch (e) {} };
  ['pointerdown', 'mousedown', 'click', 'keydown', 'touchstart', 'touchend'].forEach(ev => addEventListener(ev, unlock, true));
  const bytes = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const decoded = new Map();
  function decode(b64) {
    if (decoded.has(b64)) return decoded.get(b64);
    const p = new Promise((ok, no) => ctx.decodeAudioData(bytes(b64), ok, no));
    decoded.set(b64, p); if (decoded.size > 40) decoded.delete(decoded.keys().next().value);
    return p;
  }
  function stopClip() {
    if (src) { const s = src; src = null; try { s.onended = null; s.stop(); } catch (e) {} if (s._done) s._done(); }
    if (cur) { try { cur.pause(); } catch (e) {} cur = null; }
    if (curUrl) { URL.revokeObjectURL(curUrl); curUrl = null; }
  }
  async function playClip(b64, my) {
    unlock();
    if (ctx) {
      try {
        const buf = await decode(b64);
        if (my !== seq) return;
        if (ctx.state !== 'running') await Promise.race([ctx.resume(), sleep(400)]);
        if (ctx.state === 'running') {
          stopClip();
          return await new Promise((done) => {
            const s = src = ctx.createBufferSource();
            s.buffer = buf; s.playbackRate.value = clamp(S.speed, 0.7, 1.5); s.connect(ctx.destination);
            s._done = () => { s._done = null; done(true); };
            s.onended = () => { if (src === s) { src = null; if (my === seq) setSpeaking(false); } if (s._done) s._done(); };
            setSpeaking(true); s.start();
          });
        }
      } catch (e) {}
      if (my !== seq) return;
    }
    return playUrl('data:audio/mpeg;base64,' + b64, my, false); // plain audio element as a second try
  }
  function playUrl(url, my, own) {
    return new Promise((done) => {
      stopClip(); if (own) curUrl = url;
      const a = cur = new Audio(url);
      a.playbackRate = clamp(S.speed, 0.7, 1.5);
      let fin = false, played = false;
      const end = () => { if (fin) return; fin = true; if (my === seq) { setSpeaking(false); if (cur === a) stopClip(); } done(played); };
      a.onplay = () => { played = true; if (my === seq) setSpeaking(true); };
      a.onended = a.onerror = a.onpause = end;
      a.play().catch(end);
    });
  }
  // misses are kept so new clips can be recorded later: voxMisses() in the console
  const misses = load('voxMiss', []);
  window.voxMisses = () => misses.slice();
  function noteMiss(text) { const t = norm(text); if (!t || misses.includes(t)) return; misses.push(t); if (misses.length > 300) misses.shift(); store('voxMiss', misses); }
  const sp = speak, ss = stopSpeech;
  stopSpeech = function (...a) { seq++; stopClip(); return ss.apply(this, a); };
  speak = async function (text) {
    const t = norm(text);
    if (!S.voiceOn || voiceLang() === 'ja' || !t) return sp(text);
    stopSpeech(); const my = seq, girl = S.tutor;
    await Promise.race([ready, sleep(1500)]);
    const m = await Promise.race([loadGirl(girl), sleep(2500).then(() => clips[girl] || {})]);
    if (my !== seq) return;
    const b = lookup(m, text);
    if (b) { const ok = await playClip(b, my); if (ok !== false || my !== seq) return; } // a clip that won't play falls back below
    else noteMiss(text);
    if (live) {
      try {
        const r = await fetch(LIVE + '/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t, girl }), signal: AbortSignal.timeout(30000) });
        if (r.ok) { const blob = await r.blob(); if (my !== seq) return; if (await playUrl(URL.createObjectURL(blob), my, true) || my !== seq) return; }
      } catch (e) {}
      if (my !== seq) return;
    }
    // Aoi's base voice is Claude's built-in voice, which only exists on claude.ai. Anywhere else (GitHub copy,
    // offline file) the only stand-in is the browser's robot voice, so a line with no clip stays text-only there.
    await Promise.race([capsReady, sleep(1500)]);
    if (my !== seq) return;
    if (typeof VOICE !== 'undefined' && VOICE) return sp(text);
  };
})();
