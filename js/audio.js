/* Senpai Study Lounge — sound: generated lo-fi music (day / night / beach) and UI sound effects.
   Everything is synthesised with Web Audio, so there are no audio files to load. */
'use strict';
const AUDIO = (() => {
  let ctx = null, master, musicBus, xfade, xfTimer = null, duck, sfxBus, verb, timer = null, nextT = 0, step = 0, bar = 0, mood = 'day', crackle = null;
  const prefs = Object.assign({ music: 0.45, sfx: 0.7 }, load('audioPrefs', {}));
  const MOODS = {
    day:   { bpm: 76, drums: true,  shaker: false, prog: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], scale: [60, 62, 64, 67, 69, 72, 74, 76] },
    night: { bpm: 62, drums: false, shaker: false, prog: [[57, 60, 64, 71], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], scale: [57, 60, 62, 64, 67, 69, 72] },
    beach: { bpm: 86, drums: true,  shaker: true,  prog: [[48, 52, 55, 59], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65]], scale: [60, 62, 64, 67, 69, 72, 74] }
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    duck = ctx.createGain(); duck.connect(master);
    xfade = ctx.createGain(); xfade.connect(duck); // scene changes fade the music out and back in on the new mood
    musicBus = ctx.createGain(); musicBus.connect(xfade);
    // small room reverb for the keys
    verb = ctx.createConvolver(); const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.28; verb.connect(wet); wet.connect(musicBus);
    apply();
  }
  function apply() { if (!ctx) return; musicBus.gain.setTargetAtTime(prefs.music * 0.5, ctx.currentTime, .2); sfxBus.gain.setTargetAtTime(prefs.sfx * 0.6, ctx.currentTime, .05); }
  function noiseBuf(sec = 1) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let NB = null; const noise = () => NB || (NB = noiseBuf(1.5));

  // ---- instruments
  function keys(m, t, dur, vel = 0.07) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; f.Q.value = .4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .015); g.gain.exponentialRampToValueAtTime(vel * .35, t + .5); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    [[ 'triangle', 0 ], [ 'sine', 7 ]].forEach(([type, cents]) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + dur + .05); });
    f.connect(g); g.connect(musicBus); g.connect(verb);
  }
  function bass(m, t, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + .05);
  }
  function lead(m, t) {
    const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz(m); v.frequency.value = 5; vg.gain.value = 3; v.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .9);
    o.connect(g); g.connect(musicBus); g.connect(verb); o.start(t); v.start(t); o.stop(t + 1); v.stop(t + 1);
  }
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + .25); }
  function hit(t, type, freq, dur, vol, bus = musicBus) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(); f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  function startCrackle() {
    if (crackle) return;
    const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .012 + (Math.random() < .0009 ? (Math.random() - .5) * .9 : 0);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = .5; g.gain.value = .5;
    s.connect(f); f.connect(g); g.connect(musicBus); s.start(); crackle = s;
  }

  // ---- music scheduler (16th notes, light swing)
  function schedule() {
    const M = MOODS[mood], sx = 60 / M.bpm / 4;
    while (nextT < ctx.currentTime + .25) {
      const t = nextT + (step % 2 ? sx * .18 : 0), chord = M.prog[bar % M.prog.length];
      if (step === 0) { chord.forEach((n, i) => keys(n, t + i * .012, sx * 15, .06)); bass(chord[0] - 12, t, sx * 7); }
      if (step === 8) bass(chord[0] - 12 + (bar % 2 ? 7 : 0), t, sx * 6);
      if (step === 10 && mood !== 'night') chord.slice(1).forEach((n, i) => keys(n + 12, t + i * .01, sx * 5, .025));
      if ([3, 6, 11, 14].includes(step) && Math.random() < (mood === 'night' ? .3 : .22)) lead(pick(M.scale) + 12, t);
      if (M.drums) {
        if (step === 0 || step === 8 || (step === 11 && Math.random() < .35)) kick(t);
        if (step === 4 || step === 12) hit(t, 'bandpass', 1900, .14, .09);
        if (step % 2 === 0) hit(t, 'highpass', 8000, .035, step % 4 ? .022 : .035);
        if (M.shaker && step % 2 === 1) hit(t, 'highpass', 6000, .06, .018);
      }
      nextT += sx; step = (step + 1) % 16; if (step === 0) bar++;
    }
  }
  // tab hidden: stop waking up to schedule notes; resume on a fresh beat
  let held = false;
  document.addEventListener('visibilitychange', () => {
    if (!timer) return;
    if (document.hidden && !held) { held = true; clearInterval(timer); }
    else if (!document.hidden && held) { held = false; nextT = ctx.currentTime + .1; timer = setInterval(schedule, 90); }
  });
  function start() {
    init(); if (!ctx || timer) return;
    startCrackle(); nextT = ctx.currentTime + .1; step = 0;
    timer = setInterval(schedule, 90);
  }
  // crossfade: fade the current mood out, swap at a fresh bar, fade the new one in
  let wantMood = null;
  function setMood(m) {
    if (!MOODS[m]) return;
    if (!ctx || !timer) { mood = m; wantMood = null; return; }
    if (m === (wantMood || mood)) return;
    wantMood = m; clearTimeout(xfTimer);
    const t = ctx.currentTime; xfade.gain.cancelScheduledValues(t); xfade.gain.setValueAtTime(xfade.gain.value, t); xfade.gain.linearRampToValueAtTime(0, t + .9);
    xfTimer = setTimeout(() => {
      mood = wantMood; wantMood = null; step = 0; bar = 0; nextT = ctx.currentTime + .05;
      const t2 = ctx.currentTime; xfade.gain.cancelScheduledValues(t2); xfade.gain.setValueAtTime(0, t2); xfade.gain.linearRampToValueAtTime(1, t2 + 1.4);
    }, 950);
  }
  function setDuck(on) { if (ctx) duck.gain.setTargetAtTime(on ? .38 : 1, ctx.currentTime, on ? .08 : .4); }

  // ---- sound effects
  function tone(freq, t, dur, type = 'sine', vol = .15, glideTo = null) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + .02);
  }
  const FX = {
    click: (t) => tone(1150, t, .045, 'sine', .08),
    open: (t) => tone(520, t, .1, 'sine', .12, 860),
    close: (t) => tone(760, t, .1, 'sine', .1, 460),
    select: (t) => { tone(660, t, .07, 'triangle', .1); tone(990, t + .05, .09, 'triangle', .1); },
    correct: (t) => [72, 76, 79, 84].forEach((m, i) => tone(hz(m), t + i * .07, .5, 'sine', .14)),
    wrong: (t) => { tone(330, t, .22, 'triangle', .12, 240); tone(262, t + .12, .3, 'triangle', .1, 196); },
    coin: (t) => { tone(hz(83), t, .08, 'square', .045); tone(hz(88), t + .07, .3, 'square', .045); },
    heart: (t) => { tone(hz(79), t, .25, 'sine', .1); tone(hz(84), t + .1, .35, 'sine', .1); },
    whoosh: (t) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + .45); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .2); g.gain.exponentialRampToValueAtTime(.001, t + .6); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + .65); },
    levelup: (t) => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(hz(m), t + i * .06, .9, 'triangle', .1)); [72, 76, 79].forEach(m => tone(hz(m), t + .45, 1.6, 'sine', .08)); hit(t + .4, 'highpass', 9000, 1.2, .05, sfxBus); },
    roll: (t) => { for (let i = 0; i < 18; i++) hit(t + Math.pow(i / 18, .7) * 1.1, 'bandpass', 900 + i * 60, .05, .06 + i * .006, sfxBus); },
    pullR: (t) => [67, 72, 76].forEach((m, i) => tone(hz(m), t + i * .08, .6, 'triangle', .12)),
    pullSR: (t) => { [67, 72, 76, 79].forEach((m, i) => tone(hz(m), t + i * .07, .8, 'triangle', .12)); hit(t + .3, 'highpass', 8000, .9, .05, sfxBus); },
    pullSSR: (t) => { [60, 67, 72, 76, 79, 84, 88].forEach((m, i) => tone(hz(m), t + i * .06, 1.2, 'triangle', .11)); [72, 76, 79, 84].forEach(m => tone(hz(m), t + .5, 2.2, 'sine', .07)); hit(t + .45, 'highpass', 9000, 1.8, .07, sfxBus); },
    stamp: (t) => { tone(150, t, .12, 'sine', .3, 60); hit(t, 'lowpass', 900, .1, .2, sfxBus); },
    tear: (t) => { for (let i = 0; i < 14; i++) hit(t + i * .022, 'bandpass', 2400 + Math.random() * 2600, .03, .16, sfxBus); hit(t + .3, 'highpass', 5000, .15, .08, sfxBus); },
    shuffle: (t) => { for (let i = 0; i < 22; i++) hit(t + i * .045 + Math.random() * .01, 'bandpass', 1800 + (i % 3) * 400, .025, .1, sfxBus); },
    deal: (t) => hit(t, 'bandpass', 2600, .04, .12, sfxBus),
    flip: (t) => { hit(t, 'bandpass', 1500, .06, .12, sfxBus); tone(880, t + .02, .08, 'sine', .05); },
    charge: (t) => { tone(220, t, 1.3, 'sawtooth', .035, 880); tone(330, t, 1.3, 'sine', .06, 1320); },
    chime: (t) => [76, 83, 88].forEach((m, i) => tone(hz(m), t + i * .16, 1.2, 'sine', .11)),
    curtain: (t) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + .55); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + .6); for (let i = 0; i < 6; i++) tone(2600 + i * 120, t + i * .05, .05, 'triangle', .02); },
    rustle: (t) => { for (let i = 0; i < 26; i++) hit(t + i * .05 + Math.random() * .03, 'bandpass', 800 + Math.random() * 900, .06, .05 + Math.random() * .05, sfxBus); },
    hanko: (t) => { tone(140, t, .18, 'sine', .45, 48); tone(70, t, .25, 'sine', .3, 40); hit(t, 'lowpass', 1400, .07, .35, sfxBus); hit(t + .01, 'bandpass', 3200, .04, .12, sfxBus); hit(t + .09, 'bandpass', 700, .12, .05, sfxBus); },
    hankoAir: (t) => { const s2 = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s2.buffer = noise(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(600, t + .28); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .1); g.gain.exponentialRampToValueAtTime(.001, t + .3); s2.connect(f); f.connect(g); g.connect(sfxBus); s2.start(t); s2.stop(t + .32); },
    thunder: (t) => { const s2 = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s2.buffer = noiseBuf(4); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 2.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .05); g.gain.setValueAtTime(.5, t + .3); g.gain.linearRampToValueAtTime(.55, t + .6); g.gain.exponentialRampToValueAtTime(.001, t + 3.4); s2.connect(f); f.connect(g); g.connect(sfxBus); s2.start(t); s2.stop(t + 3.5); tone(55, t, 1.6, 'sine', .35, 35); },
    shutter: (t) => { hit(t, 'highpass', 3000, .03, .25, sfxBus); hit(t + .06, 'bandpass', 1800, .05, .18, sfxBus); tone(1200, t + .1, .05, 'square', .03); },
    toss: (t) => { tone(500, t, .35, 'sine', .07, 1300); hit(t + .55, 'lowpass', 400, .12, .14, sfxBus); },
    // upgrade phase 7 (Dec 14): crystal shard (glassy), polaroid piece snap, photo developing, UR fanfare, text blip, chalk tick
    crystal: (t) => { [88, 95, 100, 107].forEach((m, i) => tone(hz(m), t + i * .045, .9 - i * .12, 'sine', .07)); tone(hz(100), t + .02, 1.4, 'triangle', .025); hit(t, 'highpass', 9000, .05, .05, sfxBus); },
    snap: (t) => { hit(t, 'bandpass', 3200, .025, .28, sfxBus); hit(t + .03, 'lowpass', 700, .06, .18, sfxBus); tone(1800, t, .03, 'square', .02); },
    develop: (t) => { tone(hz(64), t, 1.8, 'sine', .05, hz(76)); [76, 79, 83, 88].forEach((m, i) => tone(hz(m), t + .6 + i * .12, 1.4, 'sine', .05)); hit(t, 'highpass', 6000, 1.6, .025, sfxBus); },
    pullUR: (t) => { [60, 64, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) => tone(hz(m), t + i * .05, 1.4, 'triangle', .1)); [72, 79, 84, 88].forEach(m => tone(hz(m), t + .55, 2.8, 'sine', .07)); tone(hz(48), t + .5, 1.6, 'sine', .14); hit(t + .5, 'highpass', 7000, 1.4, .07, sfxBus); },
    blip: (t) => tone(hz(72 + Math.round(((typeof TUTORS !== 'undefined' && TUTORS[S.tutor] && TUTORS[S.tutor].pitch) || 1) * 8) + (Math.random() * 3 | 0)), t, .035, 'triangle', .025),
    // Dec 16: page turn (a paper swish sweeping down, a soft settle) and a polaroid landing on a table
    page: (t) => { const s2 = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s2.buffer = noise(); f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + .32); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .06); g.gain.linearRampToValueAtTime(.035, t + .2); g.gain.exponentialRampToValueAtTime(.001, t + .38); s2.connect(f); f.connect(g); g.connect(sfxBus); s2.start(t); s2.stop(t + .4); hit(t + .34, 'lowpass', 500, .07, .08, sfxBus); },
    land: (t) => { hit(t, 'lowpass', 380, .09, .2, sfxBus); hit(t, 'bandpass', 2400, .03, .06, sfxBus); },
    chalk: (t) => { hit(t, 'bandpass', 2600 + Math.random() * 800, .04, .07, sfxBus); hit(t + .05, 'bandpass', 3000, .03, .05, sfxBus); }
  };
  function sfx(name) { try { init(); if (!ctx || !FX[name]) return; FX[name](ctx.currentTime + .005); } catch (e) {} }
  // rain ambience: two filtered noise loops on the sfx bus
  let rainNodes = null;
  function rain(on) {
    if (!ctx) return;
    if (on && !rainNodes) {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(sfxBus);
      const mk = (type, f, q, v) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gg = ctx.createGain(); s.buffer = noiseBuf(3); s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; gg.gain.value = v; s.connect(fl); fl.connect(gg); gg.connect(g); s.start(); return s; };
      rainNodes = { g, src: [mk('highpass', 1800, .5, .35), mk('bandpass', 700, .6, .25), mk('lowpass', 220, .7, .4)] };
      g.gain.linearRampToValueAtTime(.55, ctx.currentTime + 1.5);
    } else if (!on && rainNodes) {
      const n = rainNodes; rainNodes = null; const t = ctx.currentTime;
      n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + 1.6);
      setTimeout(() => n.src.forEach(x => { try { x.stop(); } catch (e) {} }), 1800);
    }
  }
  // sfx marks the current click as already having a sound, so polish.js skips its soft press click; pressClick plays that click without marking
  return { init, start, setMood, setDuck, sfx: (n) => { pressSfxed = true; return sfx(n); }, pressClick: () => sfx('click'), prefs, apply, rain, save: () => store('audioPrefs', prefs) };
})();
const sfx = (n) => AUDIO.sfx(n);
// true once any sound played during the current click (reset in polish.js at the start of each click)
let pressSfxed = false;
