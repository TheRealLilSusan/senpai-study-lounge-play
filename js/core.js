/* Senpai Study Lounge — core: state, AI, voice, dialogue, sprite, scene, real-time clock. */
'use strict';
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function store(k, v) { try { localStorage.setItem('ssl_' + k, JSON.stringify(v)); } catch (e) {} dispatchEvent(new Event('ssl:store')); } // event hook: payoff.js + retention.js refresh on it instead of polling
function load(k, d) { try { const v = localStorage.getItem('ssl_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function parseJsonLoose(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch (e) {}
  const s = t.indexOf('{'), e2 = t.lastIndexOf('}');
  if (s >= 0 && e2 > s) return JSON.parse(t.slice(s, e2 + 1));
  throw new Error('bad json');
}

// ---------------------------------------------------------------- saved state
const S = (() => {
  const prefs = load('voicePrefs_airy85', {});
  const offered = load('outfitsOffered', []);
  return {
    name: load('playerName', ''),
    introDone: load('introDone', false),
    lecture: load('lesson2', null),
    progress: load('lessonProgress', { seg: 0 }),
    bond: load('bond', { aoi: 0 }),
    tutor: TUTORS[load('tutor', 'aoi')] ? load('tutor', 'aoi') : 'aoi',
    rinOwned: load('rinOwned', []), rinNights: load('rinNights', []), rinOutfit: load('rinOutfit', 'rin-base'), mioOutfit: load('mioOutfit', 'mio-base'), mioOwned: load('mioOwned', []),
    xp: load('xp', 0),
    yen: load('yen', Math.round(load('petals', 30) * 10)),
    outfit: load('outfit', 'teacher'),
    owned: load('outfitsOwned', ['teacher'].concat(offered)),
    swims: load('swimsuitsSeen', []),
    beachSeen: load('beachSeen', false),
    rinBeachSeen: load('rinBeachSeen', false),
    mioBeachSeen: load('mioBeachSeen', false),
    voiceOn: load('voiceOn', true),
    speed: 1, // voices always at their base speed (Dec 22); old saved speeds are ignored
    auto: load('autoAdvance', false),
    textSpeed: load('textSpeed', 22),
    timeMode: load('timeMode', 'auto'),
    location: load('location', 'classroom'),
    days: load('checkinDays', []),
    bestStreak: load('bestStreak', 0),
    milestones: load('streakMilestones', []),
    stats: load('stats', { lessons: 0, answered: 0, correct: 0, gifts: 0, slides: 0, firstDay: null }),
    giftsBy: load('giftsBy', {}),
    giftInv: load('giftInv', {}),
    pity: { swim: 0, night: 0, rinswim: 0, rinnight: 0, beach: 0, ...load('gachaPity', {}) }, // pulls since the last UR, per banner
    major: load('major', ''),
    ageOk: load('ageOk', false),
    hintsGiven: load('outfitHints', []),
    scenesSeen: load('storyScenes', []),
    mode: 'idle',
    log: []
  };
})();
// corrupt or hand-edited saves: coerce every field to its expected type (bad value -> default)
(() => {
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v), num = (v, d) => Number.isFinite(v) ? v : d;
  S.yen = Math.max(0, Math.round(num(S.yen, 0))); S.xp = Math.max(0, num(S.xp, 0));
  if (!isObj(S.bond)) S.bond = { aoi: 0 };
  Object.keys(S.bond).forEach(k => { S.bond[k] = Math.max(0, num(S.bond[k], 0)); });
  ['owned', 'swims', 'days', 'milestones', 'rinOwned', 'rinNights', 'mioOwned', 'hintsGiven', 'scenesSeen'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  ['giftsBy', 'giftInv'].forEach(k => { if (!isObj(S[k])) S[k] = {}; });
  if (!isObj(S.stats)) S.stats = { lessons: 0, answered: 0, correct: 0, gifts: 0, slides: 0, firstDay: null };
  if (!isObj(S.progress)) S.progress = { seg: 0 };
  // old per-major ids -> the 4 shared group outfits
  S.outfit = migMajorId(S.outfit); S.rinOutfit = migMajorId(S.rinOutfit || ''); S.mioOutfit = migMajorId(S.mioOutfit || '');
  ['owned', 'rinOwned', 'mioOwned'].forEach(k => { S[k] = [...new Set(S[k].map(migMajorId))]; });
  // nightwear lists load later (story.js), so accept night-* ids by name
  if (!/night-/.test(S.outfit) && ![...OUTFITS, ...MAJOR_OUTFITS, ...SWIMSUITS].some(o => o.id === S.outfit)) S.outfit = 'teacher';
  if (!LOCATIONS.some(l => l.id === S.location)) S.location = 'classroom';
  S.pity = { swim: 0, night: 0, rinswim: 0, rinnight: 0, beach: 0, ...(isObj(S.pity) ? S.pity : {}) };
})();
if (typeof S.bond.aoi !== 'number') S.bond.aoi = 0;
// bond curve v2 is ~3.5x longer: keep each old save at the same spot on the new curve
if (!load('bondV2', false)) {
  const OLD = [0, 50, 150, 300, 500, 800, 1200], b0 = S.bond.aoi;
  let t = 0; while (t < OLD.length - 1 && b0 >= OLD[t + 1]) t++;
  const nx = BOND_TIERS[t + 1], ox = OLD[t + 1];
  S.bond.aoi = nx ? Math.round(BOND_TIERS[t].at + (b0 - OLD[t]) / (ox - OLD[t]) * (nx.at - BOND_TIERS[t].at)) : Math.max(b0, BOND_TIERS[t].at);
  store('bond', S.bond); store('bondV2', true);
}
if (!S.owned.includes('teacher')) S.owned.unshift('teacher');
if (S.location === 'beach' && !S.beachSeen) S.location = 'classroom';
if (S.location === 'outside') S.location = 'classroom'; // outside only lives inside the storm scene
const save = {
  bond: () => store('bond', S.bond), yen: () => store('yen', S.yen), outfit: () => store('outfit', S.outfit),
  owned: () => store('outfitsOwned', S.owned), stats: () => store('stats', S.stats), pity: () => store('gachaPity', S.pity), lessonOnly: () => { store('lesson2', S.lecture); store('lessonProgress', S.progress); },
  lesson: () => { save.lessonOnly(); lxKeepPlace(); } // lxKeepPlace (lessons.js) keeps a part's place in My Lessons
};

// each tutor keeps her own bond; the Aoi-only systems (outfits, scenes, gacha) check isAoi()
const bond = () => S.bond[S.tutor] || 0;
const isAoi = () => S.tutor === 'aoi';
const TUTOR_VOICE = { aoi: 'airy', rin: 'glassy', mio: 'rounded' }; // built-in voices: one per girl
const isRin = () => S.tutor === 'rin';
const isMio = () => S.tutor === 'mio'; // shortcut: Momo has her base look only (no wardrobe, gacha, storm, Aoi's stock lines); add her own when her art exists
function tierOf(b = bond()) { let t = 0; BOND_TIERS.forEach((x, i) => { if (b >= x.at) t = i; }); return t; }
const band = () => CLOSE_BAND(tierOf());
const nm = () => S.name || 'kouhai';
// each tutor's line set: Momo's and Rin's own lines where they have them, Aoi's otherwise
const tutorSet = (key) => (S.tutor === 'mio' && MIO_LINES[key]) || (S.tutor === 'rin' && RIN_LINES[key]) || LINES[key];
const tutorBandLines = (key) => { const set = tutorSet(key); return set[band()] || set[0]; };
function L(key) { rinSticker(key); return pick(tutorBandLines(key)).replace(/%n/g, nm()); }

// ---------------------------------------------------------------- Claude (AI + voice)
let AI = null, VOICE = null, aiImages = false;
const capsReady = (async () => {
  await null;
  const use = window.claude && typeof window.claude.use === 'function' ? window.claude.use : null;
  if (!use) return;
  try { AI = await use('sample'); } catch (e) { AI = null; }
  try { if (AI && AI.limits) { const lim = await AI.limits(); aiImages = !!(lim && lim.images); } } catch (e) {}
  try {
    VOICE = await use('tts');
    if (VOICE) VOICE.onState(({ state: st, reason }) => {
      setSpeaking(st === 'speaking');
      if (st === 'idle') { voiceDone(); if (reason === 'not_granted') VOICE = null; }
    });
  } catch (e) { VOICE = null; }
  renderVoiceUi();
})();

async function ai(prompt, { tier = 'default', images = null, onText = null, json = true } = {}) {
  await capsReady;
  if (!AI) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
  const opts = { modelTier: tier, cache: false };
  if (images && images.length && aiImages) opts.images = images;
  if (onText) opts.onText = onText;
  let res;
  try { res = await AI(prompt, opts); }
  catch (e) { throw Object.assign(new Error((e && e.message) || 'ai failed'), { code: e && e.code }); }
  const text = String(res?.text ?? res ?? '').trim();
  return json ? parseJsonLoose(text) : text;
}

// ---------------------------------------------------------------- voice
let speechToken = 0, speaking = false, voiceDoneCb = null;
function setSpeaking(on) { speaking = on; $('voiceDots').classList.toggle('hidden', !on); AUDIO.setDuck(on); }
function voiceDone() { const cb = voiceDoneCb; voiceDoneCb = null; if (cb) cb(); }
function stopSpeech() {
  speechToken++;
  try { VOICE && VOICE.stop && VOICE.stop(); } catch (e) {}
  elStop();
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
  setSpeaking(false); voiceDoneCb = null;
}
function cleanForSpeech(t) { return String(t).replace(/[~*#_`]/g, '').replace(/\s+/g, ' ').trim(); }
function browserVoice(text, tok) {
  return new Promise((res) => {
    if (!window.speechSynthesis) return res();
    const u = new SpeechSynthesisUtterance(text);
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    u.voice = vs.find(v => /female|samantha|zira|aria|jenny|karen|serena/i.test(v.name)) || vs[0] || null;
    u.pitch = TUTORS[S.tutor].pitch; u.rate = S.speed + (isAoi() ? 0.1 : 0);
    u.onstart = () => tok === speechToken && setSpeaking(true);
    u.onend = u.onerror = () => { if (tok === speechToken) setSpeaking(false); res(); };
    speechSynthesis.speak(u);
  });
}
// ---------------------------------------------------------------- Japanese voice (v11)
// She speaks Japanese with the browser's Japanese voice (Google 日本語 in Chrome); the English line stays on screen as subtitles.
// Scripted lines come from JA_LINES; anything else (AI lessons, chat) is translated once by Claude and cached in this browser.
const voiceLang = () => 'en'; // Japanese voice retired (v14): owner prefers her English voice
let jaCache = load('jaCache', {});
const jaPending = new Map();
const JA_STYLE = 'Translate these lines spoken by Aoi, a flirty, teasing anime tutor (senpai) talking to her student (kouhai), into natural spoken Japanese: casual speech, soft feminine endings (よ, ね, かな), a playful 〜 where the English has ~. Call the student 君. Keep names and numbers. Use the normal Japanese terms for technical words and read formulas out in words. No romaji, no notes.';
function jaVoice() {
  if (!window.speechSynthesis) return null;
  const vs = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang));
  return vs.find(v => /google/i.test(v.name)) || vs.find(v => /nanami/i.test(v.name)) || vs.find(v => /kyoko|haruka|ayumi|o-ren/i.test(v.name)) || vs[0] || null;
}
try { window.speechSynthesis && speechSynthesis.getVoices(); } catch (e) {}
function jaTemplate(text) {
  if (typeof JA_LINES === 'undefined') return null;
  if (JA_LINES[text]) return JA_LINES[text];
  let t = text; const name = S.name || '';
  if (name.length > 1) t = t.split(name).join('%n');
  const fill = (s, num) => s.replace(/%n/g, jaName()).replace(/%d/g, num || '');
  if (JA_LINES[t]) return fill(JA_LINES[t]);
  const num = (t.match(/\d+/) || [])[0];
  if (num) { const d = t.replace(num, '%d'); if (JA_LINES[d]) return fill(JA_LINES[d], num); }
  return null;
}
// the player's name in katakana, so the Japanese voice says it naturally (asked once, cached)
let jaNameAsked = '';
function jaName() {
  const n = nm(); if (!S.name) return '後輩くん';
  const k = load('nameKana', null);
  if (k && k.name === n) return k.kana;
  if (jaNameAsked !== n) {
    jaNameAsked = n;
    ai('Write this person\'s first name the way a Japanese speaker would say it, in katakana (or keep it if it is already Japanese). Return ONLY JSON: {"kana":"..."}\nName: ' + JSON.stringify(n), { tier: 'quick' })
      .then(r => { if (r && typeof r.kana === 'string' && r.kana.trim() && r.kana.length < 30) store('nameKana', { name: n, kana: r.kana.trim() }); }).catch(() => {});
  }
  return n;
}
function saveJaCache() { const k = Object.keys(jaCache); if (k.length > 700) k.slice(0, k.length - 700).forEach(x => delete jaCache[x]); store('jaCache', jaCache); }
// translate a batch of English lines in one call (prefetch for lessons and scenes)
function jaPrefetch(list) {
  if (voiceLang() !== 'ja') return null;
  const need = [...new Set((list || []).map(t => String(t || '').trim()).filter(t => t && !jaTemplate(t) && !jaCache[t] && !jaPending.has(t)))].slice(0, 40);
  if (!need.length) return null;
  const p = (async () => {
    try {
      const r = await ai(JA_STYLE + '\n\nReturn ONLY JSON: {"ja":["..."]} with exactly one Japanese line per input line, in the same order.\n\nLines:\n' + JSON.stringify(need), { tier: 'quick' });
      const arr = r && r.ja;
      if (Array.isArray(arr)) { need.forEach((t, i) => { if (typeof arr[i] === 'string' && arr[i].trim()) jaCache[t] = arr[i].trim(); }); saveJaCache(); }
    } catch (e) {} finally { need.forEach(t => jaPending.delete(t)); }
  })();
  need.forEach(t => jaPending.set(t, p));
  return p;
}
async function jaFor(text) {
  let j = jaTemplate(text) || jaCache[text];
  if (j) return j;
  if (!jaPending.has(text)) jaPrefetch([text]);
  const p = jaPending.get(text);
  if (p) await Promise.race([p, sleep(8000)]);
  return jaTemplate(text) || jaCache[text] || null;
}
function speakJaBrowser(text, tok) {
  return new Promise((res) => {
    const v = jaVoice(); if (!v) return res(false);
    const parts = (text.match(/[^。！？!?]+[。！？!?]*/g) || [text]).map(s => s.trim()).filter(Boolean);
    let started = false, done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(guard); if (tok === speechToken) setSpeaking(false); res(true); };
    const guard = setTimeout(finish, 6000 + text.length * 260);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.voice = v; u.lang = v.lang; u.pitch = 1.15; u.rate = clamp(S.speed / 0.85, 0.6, 1.8);
      u.onstart = () => { if (tok === speechToken && !started) { started = true; setSpeaking(true); } };
      if (i === parts.length - 1) u.onend = u.onerror = finish;
      speechSynthesis.speak(u);
    });
  });
}
// speak(text) resolves when she finishes (or right away when voice is off)
async function speak(text) {
  stopSpeech();
  if (!S.voiceOn) return;
  const tok = speechToken, clean = cleanForSpeech(text);
  if (!clean) return;
  await capsReady;
  if (tok !== speechToken) return;
  if (voiceLang() === 'ja') {
    const ja = await jaFor(String(text).trim());
    if (tok !== speechToken) return;
    if (ja) {
      const cj = cleanForSpeech(ja).replace(/[〜♪]/g, '');
      if (jaVoice()) { await speakJaBrowser(cj, tok); return; }
      if (VOICE) {
        try { await VOICE.speak(cj.slice(0, 2000), { voice: TUTOR_VOICE[S.tutor], rate: clamp(S.speed, 0.7, 1.5), language: 'ja' }); return; }
        catch (e) { const c = e && e.code; if (tok !== speechToken || c === 'viewer_stopped' || c === 'replaced' || c === 'rate_limited') return; }
      }
    }
    // no translation or no Japanese voice: fall back to English below
  }
  // Development: Claude's voice, then the browser's voice as a fallback.
  // The ElevenLabs voice (custom "Aoi", ywUX0CWlo3LEf2obU10E) lives in the self-hosted copy; artifacts block outside requests.
  // Aoi speaks with 'airy', Rin with 'glassy'
  if (VOICE) {
    try { await VOICE.speak(clean.slice(0, 2000), { voice: TUTOR_VOICE[S.tutor], rate: clamp(S.speed, 0.7, 1.5), language: 'en-US' }); return; }
    catch (e) {
      const c = e && e.code;
      if (tok !== speechToken || c === 'viewer_stopped' || c === 'replaced' || c === 'rate_limited') return;
    }
  }
  await browserVoice(clean, tok);
}
// ElevenLabs voice (optional). The key is typed in Settings and kept only in this browser's storage.
const EL_VOICE_ID = '4tRn1lSkEn13EVTuqb0g', EL_MODEL = 'eleven_flash_v2_5';
let elAudio = null, elDone = null;
function elKey() { return String(load('elevenKey', '') || ''); }
function elStop() { const d = elDone; elDone = null; if (elAudio) { try { elAudio.pause(); } catch (e) {} elAudio = null; } if (d) d(); }
async function elSpeak(text, tok) {
  const res = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + EL_VOICE_ID, {
    method: 'POST',
    headers: { 'xi-api-key': elKey(), 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: EL_MODEL })
  });
  if (!res.ok) throw new Error('elevenlabs ' + res.status);
  const url = URL.createObjectURL(await res.blob());
  if (tok !== speechToken) { URL.revokeObjectURL(url); return; }
  await new Promise((done) => {
    elDone = done;
    elAudio = new Audio(url);
    elAudio.onplay = () => { if (tok === speechToken) setSpeaking(true); };
    elAudio.onended = elAudio.onerror = () => { URL.revokeObjectURL(url); elDone = null; setSpeaking(false); done(); };
    elAudio.play().catch(() => { elDone = null; setSpeaking(false); done(); });
  });
}
const elForm = $('setElevenForm');
if (elForm) elForm.onsubmit = (e) => {
  e.preventDefault();
  const v = $('setEleven').value.trim();
  store('elevenKey', v); $('setEleven').value = '';
  toast(v ? 'ElevenLabs voice on' : 'ElevenLabs voice off');
};
function renderVoiceUi() {
  $('voiceIcon').innerHTML = S.voiceOn
    ? '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke-width="2" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M17 9l5 6M22 9l-5 6" stroke-width="2" stroke-linecap="round"/></svg>';
  $('voiceLabel').textContent = S.voiceOn ? 'Voice on' : 'Voice off';
  const st = $('voiceStatus'); if (st) st.textContent = VOICE ? 'Her voice is ready.' : 'Her real voice plays on claude.ai; a stand-in voice is used here.';
}

// ---------------------------------------------------------------- dialogue
let typing = null, onNextFn = null, lineToken = 0, autoTimer = null;
function logLine(who, text) {
  S.log.push({ who, text }); if (S.log.length > 200) S.log.shift();
}
function showLine(text, { expr = null, onNext = null, speakIt = true, who = TUTORS[S.tutor].name } = {}) {
  text = String(text || '').replace(/%n/g, nm()).replace(/%m/g, S.major || 'your major');
  const tok = ++lineToken;
  clearTimeout(autoTimer);
  if (expr) setExpr(expr);
  if (typing) { clearInterval(typing.iv); typing = null; }
  onNextFn = onNext;
  const el = $('dlgText'); el.textContent = '';
  $('nextHint').classList.add('hidden');
  logLine(who, text);
  { const lv = $('dlgLive'); if (lv) lv.textContent = text; } // screen readers get the whole line at once, not the typewriter
  if (who === TUTORS[S.tutor].name) nod(3); // a small bounce as she starts to speak
  let i = 0;
  const step = Math.max(1, Math.round(S.textSpeed / 12));
  typing = { full: text, iv: setInterval(() => {
    i = Math.min(text.length, i + step);
    el.textContent = text.slice(0, i);
    if (!S.voiceOn && i % 3 === 0 && /\S/.test(text[i - 1] || '')) sfx('blip'); // soft text blips when her voice is off (upgrade phase 7)
    if (i >= text.length) finishTyping(tok);
  }, 1000 / S.textSpeed) };
  let spoken = Promise.resolve();
  if (speakIt) spoken = speak(text);
  // auto-advance once the voice is done (or after a reading pause when voice is off)
  spoken.then(() => {
    if (tok !== lineToken || !S.auto || !onNextFn) return;
    const wait = S.voiceOn && VOICE ? 650 : 900 + text.length * 35;
    autoTimer = setTimeout(() => { if (tok === lineToken && !typing && onNextFn) advance(); }, wait);
  });
  renderHelp();
}
// the "explain that again" button only shows during a lesson
function renderHelp() { const b = $('qHelp'); if (b) b.classList.toggle('hidden', S.mode !== 'lesson'); }
function finishTyping(tok) {
  if (!typing) return;
  clearInterval(typing.iv); $('dlgText').textContent = typing.full; typing = null;
  if (onNextFn) $('nextHint').classList.remove('hidden');
}
// bond levels earned but not shown yet (addBond fills it; systems.js playLevelUp plays them)
let pendingTiers = [];
function advance() {
  if (typing) return finishTyping(lineToken);
  const fn = onNextFn; if (!fn) return;
  onNextFn = null; $('nextHint').classList.add('hidden');
  // level-ups play at the next "click to continue" so they never cut her off mid-question
  if (pendingTiers.length) return playLevelUp(fn);
  fn();
}
function playScript(lines, done) {
  let i = 0;
  jaPrefetch(lines.map(l => String((typeof l === 'string' ? l : l.text) || '').replace(/%n/g, nm()).replace(/%m/g, S.major || 'your major')));
  const next = () => {
    if (i >= lines.length) return done && done();
    const l = lines[i++];
    const o = typeof l === 'string' ? { text: l } : l;
    if (o.run) o.run();
    showLine(o.text, { expr: o.expr, onNext: next });
  };
  next();
}
// Choice menus. An optional menu (only a suggestion, nothing waits on it) gets an × and can be put away;
// tidy.js owns putting it away (parkChoices) and the Options pill that brings it back.
const TIDY = { parked: null };
function showChoices(items, { optional = false } = {}) {
  TIDY.parked = null; $('qOpts')?.classList.add('hidden');
  const box = $('choices'); box.innerHTML = ''; document.body.classList.add('choosing');
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'choice'; b.style.animationDelay = (i * 0.05) + 's';
    b.innerHTML = (it.tag ? `<span class="tag">${esc(it.tag)}</span>` : '') + `<span>${esc(it.label)}</span>`;
    b.onclick = () => { sfx('select'); it.onClick(b); };
    box.appendChild(b);
  });
  box.classList.remove('hidden');
  box.classList.toggle('opt', optional);
  box.classList.toggle('many', items.length > 3);
  if (optional) {
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'ch-close'; x.setAttribute('aria-label', 'Put the options away'); x.title = 'Put away (Esc)';
    x.textContent = '×';
    x.onclick = (e) => { e.stopPropagation(); parkChoices(); };
    box.appendChild(x);
    box._items = items;
  }
  requestAnimationFrame(boardPad);
}
function hideChoices() {
  const box = $('choices');
  box.classList.add('hidden'); box.innerHTML = '';
  box.classList.remove('chips', 'opt', 'many'); document.body.classList.remove('choosing');
  TIDY.parked = null; $('qOpts')?.classList.add('hidden');
  boardPad();
}
// on wide screens the whiteboard leaves room at the bottom for an open menu
function boardPad() {
  const box = $('choices'), body = $('boardBody');
  if (!body) return;
  const on = document.body.classList.contains('board-on') && !box.classList.contains('hidden') && innerWidth > 860;
  body.style.paddingBottom = on ? (box.offsetHeight + 26) + 'px' : '';
}
function askInline({ placeholder, button, maxLength = 80, multiline = false, extra = [], onSubmit }) {
  const box = $('choices'); box.innerHTML = '';
  const f = document.createElement('form'); f.className = 'inline-ask';
  f.innerHTML = (multiline ? '<textarea></textarea>' : '<input type="text" autocomplete="off">') + '<button type="submit" class="btn-primary"></button>';
  const inp = f.querySelector(multiline ? 'textarea' : 'input');
  inp.placeholder = placeholder; inp.maxLength = maxLength;
  f.querySelector('button').textContent = button;
  f.onsubmit = (e) => { e.preventDefault(); const v = inp.value.trim(); if (v) onSubmit(v); };
  box.appendChild(f);
  extra.forEach((it, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.style.animationDelay = (0.05 + i * .05) + 's';
    b.innerHTML = (it.tag ? `<span class="tag">${esc(it.tag)}</span>` : '') + `<span>${esc(it.label)}</span>`;
    b.onclick = () => it.onClick(b); box.appendChild(b);
  });
  box.classList.remove('hidden');
  setTimeout(() => inp.focus(), 60);
}

// ---------------------------------------------------------------- sprite
let currentExpr = 'smug';
const imgCache = {};
function ldFrame() {}
// v16 loader: pink dusk scene, Aoi's silhouette reading a glowing book; doodles appear per 10% of real progress (js/loader.js)
const LD = (() => {
  const runs = new Map();
  return {
    start(root) { if (!root || typeof ReaderLoader === 'undefined') return; let r = runs.get(root); if (!r) { r = ReaderLoader.mount(root); runs.set(root, r); } r.start(); },
    stop(root) { const r = runs.get(root); if (r) r.stop(); }
  };
})();
function preload(src) {
  if (!src) return Promise.resolve();
  if (!imgCache[src]) { const im = new Image(); im.decoding = 'async'; imgCache[src] = new Promise(r => { im.onload = im.onerror = () => r(im); }); im.src = src; }
  return imgCache[src];
}
function outfitObj(id = S.outfit) {
  return OUTFITS.find(o => o.id === id) || MAJOR_OUTFITS.find(o => o.id === id) || SWIMSUITS.find(s => s.id === id) || NIGHTWEAR.find(n => n.id === id) || AOI_VAL.find(n => n.id === id) || OUTFITS[0];
}
// a scene can pin one exact sprite (e.g. soaked from the rain); no borrowed faces while it is pinned
let spriteOverride = null;
const FACES_ALL_OFF = true;
function mioItem(id = S.mioOutfit) { return [...MIO_SWIMSUITS, ...MIO_NIGHTWEAR, ...MIO_VAL, ...MIO_MAJOR].find(x => x.id === id) || { sprite: TUTORS.mio.sprite, faces: 'mio/faces/sheet.webp' }; }
function rinItem(id = S.rinOutfit) { return [...RIN_WEAR, ...RIN_MAJOR].find(x => x.id === id) || { sprite: TUTORS.rin.sprite }; }
// 'sad' (Dec 19) only exists as a Gemini overlay; outfits drawn one sprite per expression fall back to their pout file
const exprKey = () => { const e = currentExpr === 'sad' ? 'pout' : currentExpr; return EXPRESSIONS[e] ? e : 'smug'; };
function spriteSrc() { if (spriteOverride) return spriteOverride; const sw = (id, base) => { const e = exprKey(); return e === 'smug' ? base : `sprites/${id}-${e}.webp`; }; /* swim R: smug is the base sprite (artifact file cap) */ const ex = (g, src) => src === TUTORS[g].sprite ? `${g}/expr/${g}-${exprKey()}.webp` : src; // default look: one full Grok sprite per expression
  if (isMio()) { const m = mioItem().id || S.mioOutfit || ''; return typeof GEM_FACES !== 'undefined' && GEM_FACES[m || 'mio-base'] ? ((m || 'mio-base') === 'mio-base' ? 'mio/mio-stand.webp' /* default outfit keeps her standing pose */ : mioItem().sprite) /* Gemini faces: one cleaned base sprite + GEM_FACES patch */ : /^mio-swim-a[1-4]$/.test(m) ? sw(m, mioItem().sprite) : /^mio-major-(medical|tech|science|campus)$/.test(m) ? /* face-swapped Grok sprite per expression */ `sprites/${m}-${exprKey()}.webp` : ex('mio', mioItem().sprite); } if (!isAoi()) { const r = rinItem().id || S.rinOutfit || ''; return typeof GEM_FACES !== 'undefined' && GEM_FACES[r || 'rin-base'] ? rinItem().sprite /* Gemini faces: one cleaned base sprite + GEM_FACES patch */ : /^rin-swim-a[1-4]$/.test(r) ? sw(r, rinItem().sprite) : /^rin-major-(medical|tech|science|campus)$/.test(r) ? /* face-swapped Grok sprite per expression */ `sprites/${r}-${exprKey()}.webp` : ex('rin', rinItem().sprite); } const o = outfitObj(); if (/^swim-(a[1-5]|b[1-5]|ur1)$/.test(o.id)) return poseIdx % (AOI_POSES[o.id] || 1) && poseOutfit === o.id /* a new outfit always starts in pose 1 */ ? o.sprite.replace(/\.webp$/, `-p${poseIdx % AOI_POSES[o.id] + 1}.webp`) : o.sprite; /* Gemini faces: one cleaned base sprite + GEM_FACES patch */ if (o.id === 'major-medical') { /* Gemini re-render: 4 faces; impressed/laughing borrow explaining, wink/smug keep the sprite's own */ const e = { impressed: 'explaining', laughing: 'explaining' }[currentExpr] || currentExpr; return ['explaining', 'blush', 'pout', 'thinking'].includes(e) ? `sprites/aoi-major-medical-${e}.webp` : o.sprite; } if (/^(cozy|weekend|yukata|winter)$/.test(o.id)) return /* per-expression Grok sprites */ `sprites/aoi-${o.id}-${exprKey()}.webp`; return o.sprite || EXPRESSIONS[currentExpr] || EXPRESSIONS.smug; }
// two stacked images so expression and outfit changes crossfade instead of snapping.
// Outfits without their own expression art get her face from the teacher sprites, laid on top (faces/*.webp + FACE_MAP).
const EXPR_FACE = { impressed: 'explaining', laughing: 'wink' };
// outfits with their own expression sheet (8-cell sheet faces/<outfit>.webp, cut and aligned to that outfit's sprite)
const OWN_FACES = 'night-hoodie night-pastel night-satin-champagne night-satin night-tee cozy weekend winter yukata swim-a1 swim-a2 swim-a3 swim-a4 swim-a5 swim-b1 swim-b2 swim-b3 swim-b4 swim-b5 swim-ur1'.split(' ');
// Momo face box per swimsuit, in sprite px (every sheet measured within 1 px of [400, 110] by template matching).
// null: the sheet was cut from different art (bow and hair don't line up, right half of the face is missing), so she keeps her sprite's face
const MIO_FACE_BOX = { 'mio-swim-ur1': null, 'mio-swim-b2': null, 'mio-swim-a1': [395, 125], 'mio-swim-a2': [405, 100], 'mio-swim-a3': [477, 135], 'mio-swim-b2': [425, 111], 'mio-night-a1': [490, 230], 'mio-night-a2': [518, 95], 'mio-night-a3': [458, 174], 'mio-night-a4': [466, 95], 'mio-night-b1': [422, 94], 'mio-night-b2': [427, 95], 'mio-night-b3': [444, 129], 'mio-night-b4': [464, 95], 'mio-night-b5': [438, 97], 'mio-night-ur1': [426, 140] }; // night boxes: mio/faces/boxes.json
const MIO_HAND_THINK = ['mio-swim-a4', 'mio-swim-b1', 'mio-swim-b2', 'mio-swim-b3', 'mio-night-a1', 'mio-night-a2', 'mio-night-a3', 'mio-night-a4', 'mio-night-b1', 'mio-night-b2', 'mio-night-b3', 'mio-night-b4', 'mio-night-b5', 'mio-night-ur1'];
function faceFor(outfitId, expr) {
  { const k = isMio() ? (S.mioOutfit || 'mio-base') : isAoi() ? 'aoi-' + outfitId : (outfitId || 'rin-base'), g2 = typeof GEM2_FACES !== 'undefined' && GEM2_FACES[k], c2 = g2 ? GEM2_COLS.indexOf(expr) : -1; // Dec 19 Gemini sheets: impressed, laughing, wink, sad
    if (c2 >= 0) return { src: `${g2.f}#${c2}.${g2.r}.${g2.n}.${GEM2_COLS.length + (typeof GEM2_LIFE !== 'undefined' && GEM2_LIFE.has(g2.f) ? 2 : 0)}`, left: g2.x / 12.8, top: g2.y / 16.4, width: 380 / 12.8, m: 'none' }; }
  if (expr === 'sad') expr = 'pout'; // no sad art for this outfit yet
  { const gf = typeof GEM_FACES !== 'undefined' && GEM_FACES[isMio() ? (S.mioOutfit || 'mio-base') : isAoi() ? 'aoi-' + outfitId : (outfitId || 'rin-base')]; // Gemini face sheets (data.js)
    if (gf) { const e = { impressed: 'explaining', laughing: 'explaining' }[expr] || expr, col = GEM_COLS.indexOf(e); return col < 0 ? null : { src: `${gf.f}#${col}.${gf.r}.${gf.n}.${GEM_COLS.length}`, left: gf.x / 12.8, top: gf.y / 16.4, width: 380 / 12.8, m: 'none' }; } }
  { const bf = BEACH_FACES[isMio() ? S.mioOutfit : isAoi() ? 'aoi-' + outfitId : outfitId]; // beach SR/SSR/UR patch sheets (data.js)
    if (isMio() && S.mioOutfit === 'mio-swim-b3') return null; // her glasses are in the sprite only: the patch sheet cells have none, so she keeps the sprite face
    if (bf) return expr === 'smug' ? null : { src: `${bf.f}#${FACE_ORDER.indexOf(expr)}.${bf.r}.${bf.n}`, left: bf.x / 12.8, top: bf.y / 16.4, width: 380 / 12.8, m: 'none' }; }
  if (FACES_ALL_OFF) return null; // owner: no overlay unless it lines up 100%; the audit found every sheet off in skin tone, so all off until sheets are fitted
  // major outfits: one shared sheet per girl (faces/<girl>-major.webp), box per sprite; smug = the sprite's own face
  const mid = isMio() ? S.mioOutfit : isAoi() ? 'aoi-' + outfitId : outfitId, mb = MAJOR_FACE_BOX[mid];
  if (typeof FACES_OFF !== 'undefined' && FACES_OFF.has(mid)) return null; // face sheet doesn't match this body yet: keep her own face (data.js FACES_OFF)
  if (/-major-/.test(mid)) return !mb || expr === 'smug' ? null : { src: `faces/${mid.replace(/-major-.*/, '-major')}.webp#${FACE_ORDER.indexOf(expr)}`, left: mb[0] / 12.8, top: mb[1] / 16.4, width: 380 / 12.8, m: 'none' };
  // Rin: face overlays per outfit (8-cell sheet rin/faces/<outfit>.webp at RIN_FACE_BOX); the base look uses rin/faces/<expr>.webp at 443,100. smug is the sprite's own face
  if (isMio()) {
    const b = S.mioOutfit in MIO_FACE_BOX ? MIO_FACE_BOX[S.mioOutfit] : [400, 110];
    if (expr === 'smug' || !b) return null;
    if (expr === 'thinking' && MIO_HAND_THINK.includes(S.mioOutfit)) expr = 'explaining'; // same as Rin: that cell holds a finger at her chin, which floats
    return { src: `${mioItem().faces}#${FACE_ORDER.indexOf(expr)}`, left: b[0] / 12.8, top: b[1] / 16.4, width: 380 / 12.8, m: 'none' };
  }
  if (!isAoi()) {
    if (expr === 'smug') return null;
    expr = { laughing: 'wink', thinking: 'explaining' }[expr] || expr; // these sheet cells include her hand/pen, which floats on outfits that don't hold one
    if (outfitId in RIN_FACE_BOX && !RIN_FACE_BOX[outfitId]) return null; // null = old face strip no longer fits the art
    const b = RIN_FACE_BOX[outfitId] || [443, 100], dir = RIN_FACE_BOX[outfitId] ? `rin/faces/${outfitId}` : 'rin/faces';
    return { src: RIN_FACE_BOX[outfitId] ? `${dir}.webp#${FACE_ORDER.indexOf(expr)}` : `rin/faces/sheet.webp#${FACE_ORDER.indexOf(expr)}`, left: b[0] / 12.8, top: b[1] / 16.4, width: 380 / 12.8, m: 'none' };
  }
  if (OWN_FACES.includes(outfitId)) return expr === 'smug' ? null : { src: `faces/${outfitId}.webp#${FACE_ORDER.indexOf(expr)}`, left: 450 / 12.8, top: 140 / 16.4, width: 380 / 12.8, m: 'none' };
  if (typeof FACE_MAP === 'undefined') return null;
  const m = FACE_MAP.outfits[outfitId]; if (!m) return null;
  const e = EXPR_FACE[expr] || expr; if (e === 'smug') return null; // the outfit's own smile
  const t = m[e]; if (!t) return null;
  const [a, c, tx0, b, d, ty0] = t, [x0, y0] = FACE_MAP.box;
  return { src: `faces/${e}.webp`, left: (a * x0 + c * y0 + tx0) / 12.8, top: (b * x0 + d * y0 + ty0) / 16.4, width: FACE_MAP.size[0] / 12.8, m: `matrix(${a},${b},${c},${d},0,0)` };
}
let spriteTok = 0, spriteFront = 'charImg', faceFront = null, zTop = 2;
function placeFace(el, f) {
  if (!el || !f) return;
  const h = f.src.split('#')[1], [i, r = 0, n = 1, k = 8] = h == null ? [-1] : h.split('.').map(Number); // '#c' = column c of an 8-cell face sheet: widen 8x, shift left, clip to the cell; '#c.r.n' = row r of n rows too
  const ch = 320 / 16.4; // cell height, % of the sprite frame
  el.src = f.src; el.style.left = (i < 0 ? f.left : f.left - i * f.width) + '%'; el.style.top = (i < 0 ? f.top : f.top - r * ch) + '%'; el.style.width = (i < 0 ? f.width : f.width * k) + '%';
  el.style.clipPath = i < 0 ? '' : `inset(${r * 100 / n}% ${(k - 1 - i) * 100 / k}% ${(n - 1 - r) * 100 / n}% ${i * 100 / k}%)`; el.style.transform = f.m; el.dataset.k = f.src;
}
// the incoming layer fades in ON TOP of the old one; the old one is dropped only once it is fully covered,
// so nothing underneath (her native face, the background) ever shows through mid-change
const bring = (el) => { el.style.zIndex = ++zTop; };
// v14: changes are instant cuts, never crossfades. Two different poses blended together show ghost arms and
// doubled outlines, so the new image is fully decoded off-screen first, then swapped in one frame, and a tiny
// nod (see idleLoop) hides the cut, the way visual novels do it.
let nodAt = -1e9, nodAmp = 0;
function nod(amp = 5) { nodAt = performance.now(); nodAmp = amp; }
const decoded = (el) => (el.decode ? el.decode().catch(() => {}) : Promise.resolve());
const outfitKey = () => spriteOverride ? 'x:' + spriteOverride : isMio() ? 'mio:' + S.mioOutfit : isAoi() ? 'aoi:' + S.outfit : 'rin:' + S.rinOutfit;
async function renderSprite() {
  if (isAoi() && !spriteOverride && poseOutfit !== S.outfit && typeof restartPoses === 'function') restartPoses(); // a new outfit starts in pose 1 with a fresh 20-35 s timer
  const src = spriteSrc(), tok = ++spriteTok, front = $(spriteFront);
  document.body.dataset.outfit = spriteOverride || !isAoi() ? '' : S.outfit;
  const face = !spriteOverride && (!isAoi() || outfitObj().sprite) ? faceFor(isAoi() ? S.outfit : S.rinOutfit, currentExpr) : null, key = src + '|' + (face ? face.src : '');
  if (front.dataset.key === key) return;
  await Promise.all([preload(src), face && preload(face.src)]);
  if (tok !== spriteTok) return;
  const otherFace = () => faceFront === 'faceImg' ? 'faceImg2' : 'faceImg';
  const hide = (el) => { if (el) el.style.opacity = 0; };
  if (!front.getAttribute('src')) {
    front.src = src; front.dataset.key = key; front.dataset.ok = outfitKey(); await decoded(front); if (tok !== spriteTok) return;
    bring(front); front.style.opacity = 1;
    if (face) { const f = $('faceImg'); placeFace(f, face); await decoded(f); bring(f); f.style.opacity = 1; faceFront = 'faceImg'; }
    return;
  }
  if (front.getAttribute('src') === src) {
    // same body, new face (outfits that borrow her teacher faces)
    const cur = faceFront && $(faceFront);
    if (face) {
      const id = otherFace(), nf = $(id); nf.classList.remove('fade'); hide(nf); placeFace(nf, face); await decoded(nf); if (tok !== spriteTok) return;
      // v19: face-only changes blend over ~0.1s (same body, so no ghost arms); the old face is dropped only once covered
      requestAnimationFrame(() => {
        void nf.offsetWidth; // commit opacity 0 first so the 180 ms fade actually runs
        nf.classList.add('fade'); bring(nf); nf.style.opacity = 1; faceFront = id; // no nod on face-only changes: the body shouldn't move when only the face does
        if (cur && cur !== nf) setTimeout(() => { if (faceFront === cur.id) return; cur.classList.remove('fade'); hide(cur); }, 200);
      });
    } else if (cur) { requestAnimationFrame(() => { cur.classList.add('fade'); hide(cur); faceFront = null; }); }
    front.dataset.key = key; return;
  }
  // Dec 24: pose change on the same swimsuit (same head, same face): the face layer stays put, only the body swaps
  if (isAoi() && front.dataset.ok === outfitKey() && (front.dataset.key || '').split('|')[1] === (face ? face.src : '') && !reduceMotion.matches) {
    const backId = spriteFront === 'charImg' ? 'charImg2' : 'charImg', back = $(backId), curFace = faceFront && $(faceFront);
    hide(back); back.src = src; back.dataset.key = key; back.dataset.ok = outfitKey(); await decoded(back); if (tok !== spriteTok) return;
    // Dec 25: no blend (two poses blended show ghost arms). Start a small nod and cut in one frame at its peak (100 ms of 200).
    nod(3);
    setTimeout(() => { if (tok !== spriteTok) return; requestAnimationFrame(() => { front.classList.remove('xf'); back.classList.remove('xf'); /* a recent expression blend must not turn this cut into a fade */ bring(back); back.style.opacity = 1; if (curFace) bring(curFace); spriteFront = backId; if (spriteFront !== front.id) hide(front); }); }, 100);
    return;
  }
  // new body (and maybe a new face): decode everything first, then cut in a single frame
  const backId = spriteFront === 'charImg' ? 'charImg2' : 'charImg', back = $(backId), oldFace = faceFront && $(faceFront);
  hide(back); back.src = src; back.dataset.key = key;
  let nfId = null, nf = null;
  if (face) { nfId = otherFace(); nf = $(nfId); nf.classList.remove('fade'); hide(nf); placeFace(nf, face); }
  await Promise.all([decoded(back), nf && decoded(nf)]);
  if (tok !== spriteTok) return;
  // Dec 23: an expression change on the same outfit (per-expression sprites) blends over 0.2s instead of cutting;
  // the new layer fades in on top and the old one is dropped only once covered, so nothing shows through
  const xf = isAoi() && front.dataset.ok === outfitKey() && !nf && !oldFace && !reduceMotion.matches;
  back.dataset.ok = outfitKey();
  requestAnimationFrame(() => {
    if (xf) { back.classList.add('xf'); void back.offsetWidth; }
    bring(back); back.style.opacity = 1;
    if (nf) { bring(nf); nf.style.opacity = 1; }
    spriteFront = backId; faceFront = nfId;
    const drop = () => { front.classList.remove('xf'); if (spriteFront !== front.id) hide(front); }; // skip if a later change brought it back to the front
    if (xf) setTimeout(() => { drop(); back.classList.remove('xf'); }, 220); else drop();
    if (oldFace && oldFace !== nf) { oldFace.classList.remove('fade'); hide(oldFace); }
    if (!xf) nod(5);
  });
}
// Dec 24: swimsuits with extra poses (sprites/<id>-p2.webp, -p3.webp; same head so faces and eyes line up). She changes pose every 20-35 s.
const AOI_POSES = Object.fromEntries('a1 a2 a3 a4 a5 b1 b2 b3 b4 b5 ur1'.split(' ').map(k => ['swim-' + k, 3])) /* Dec 26: poses 2-3 are arm-only edits on the shared gold-UR body (same head, same face box) */;
var poseIdx = 0, poseOutfit = '';
var poseTimer = 0;
function poseTick() { if (isAoi() && !spriteOverride && AOI_POSES[S.outfit] && !document.hidden && poseOutfit === S.outfit) { poseIdx = (poseIdx % AOI_POSES[S.outfit]) + 1 + Math.floor(Math.random() * (AOI_POSES[S.outfit] - 1)); renderSprite(); } schedulePose(); }
function schedulePose() { clearTimeout(poseTimer); poseTimer = setTimeout(poseTick, 20000 + Math.random() * 15000); }
function restartPoses() { poseOutfit = S.outfit; poseIdx = 0; schedulePose(); }
schedulePose();
function setExpr(e) { if (!EXPRESSIONS[e]) return; currentExpr = e; renderSprite(); }
function shy() {
  const w = $('charWrap'); w.classList.remove('shy'); void w.offsetWidth; w.classList.add('shy');
  setTimeout(() => w.classList.remove('shy'), 2600);
  emote('blush');
}
function hop() { const w = $('charWrap'); w.classList.remove('hop', 'squash'); void w.offsetWidth; w.classList.add('hop'); }
function squash() { const w = $('charWrap'); w.classList.remove('hop', 'squash'); void w.offsetWidth; w.classList.add('squash'); }
// manga-style emotes (drawn, not emoji)
const EMOTE = {
  heart: '<svg viewBox="0 0 32 30"><path fill="#ff4f9a" stroke="#fff" stroke-width="2.5" d="M16 28S2 19.2 2 9.8C2 5.4 5.4 2 9.6 2c2.6 0 4.9 1.3 6.4 3.4C17.5 3.3 19.8 2 22.4 2 26.6 2 30 5.4 30 9.8 30 19.2 16 28 16 28z"/></svg>',
  sparkle: '<svg viewBox="0 0 40 40"><path fill="#ffd34d" stroke="#fff" stroke-width="2" d="M20 2l4 13 14 5-14 5-4 13-4-13-14-5 14-5z"/><path fill="#ffe999" d="M33 3l1.5 4 4 1.5-4 1.5L33 14l-1.5-4-4-1.5 4-1.5z"/></svg>',
  sweat: '<svg viewBox="0 0 30 40"><path fill="#8fd3ff" stroke="#fff" stroke-width="2.5" d="M15 3C10 13 5 19 5 26a10 10 0 0 0 20 0c0-7-5-13-10-23z"/><path fill="#fff" opacity=".8" d="M10 25a4 4 0 0 0 3 5"/></svg>',
  party: '<svg viewBox="0 0 40 40"><path fill="#ffd34d" stroke="#fff" stroke-width="2" d="M20 4l3.5 10.5L34 18l-10.5 3.5L20 32l-3.5-10.5L6 18l10.5-3.5z"/><circle cx="34" cy="6" r="3" fill="#ff4f9a"/><circle cx="6" cy="34" r="3" fill="#2fd6b5"/><circle cx="35" cy="33" r="2.5" fill="#4fb6ff"/></svg>',
  blush: '<svg viewBox="0 0 44 24"><g stroke="#ff4f9a" stroke-width="4" stroke-linecap="round"><path d="M6 20l8-16M18 20l8-16M30 20l8-16"/></g></svg>',
  q: '<svg viewBox="0 0 36 40"><circle cx="18" cy="18" r="16" fill="#fff" stroke="#ff8cc0" stroke-width="3"/><text x="18" y="26" text-anchor="middle" font-size="22" font-weight="800" fill="#ff4f9a" font-family="M PLUS Rounded 1c,sans-serif">?</text></svg>',
  note: '<svg viewBox="0 0 36 40"><path fill="#b25cff" stroke="#fff" stroke-width="2" d="M14 6l18-4v22a6 6 0 1 1-4-5.6V9l-10 2.2V28a6 6 0 1 1-4-5.6z"/></svg>',
  anger: '<svg viewBox="0 0 40 40"><g fill="none" stroke="#ff3b5c" stroke-width="5" stroke-linecap="round"><path d="M8 16c4 0 8-4 8-8M32 16c-4 0-8-4-8-8M8 24c4 0 8 4 8 8M32 24c-4 0-8 4-8 8"/></g></svg>'
};
function emote(kind) {
  const el = document.createElement('div'); el.className = 'emote'; el.innerHTML = EMOTE[kind] || EMOTE.heart;
  $('emotes').appendChild(el); setTimeout(() => el.remove(), 1600);
}
// Rin's LINE-style stickers (rin/emoji/*.webp): a small sticker beside her line for matching moods. Rin only for now.
const RIN_STICKER = { correct: ['correct', 'check'], wrong: ['wrong', 'no'], perfect: ['smile'], lessonDone: ['smile'], focusDone: ['coffee'], breakOver: ['fine'], gift: ['blush'], outfit: ['blush'], tap: ['dont', 'blush'] };
function rinSticker(key) {
  if (S.tutor !== 'rin') return;
  const h = new Date().getHours(), late = h >= 23 || h < 4;
  const set = late && (key === 'lessonDone' || key === 'focusDone') ? ['sleep', 'goodnight'] : Array.isArray(key) ? key : RIN_STICKER[key];
  if (!set) return;
  const el = document.createElement('img'); el.className = 'emote'; el.alt = ''; el.src = `rin/emoji/${pick(set)}.webp`;
  el.style.cssText = 'width:96px;height:96px;animation-duration:2.4s';
  $('emotes').appendChild(el); setTimeout(() => el.remove(), 2500);
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
function idleLoop(t) {
  if (document.body.classList.contains('pk-open') || document.body.classList.contains('on-title')) return requestAnimationFrame(idleLoop); // nothing to animate under the pack or the title
  const s = t / 1000, w = $('charWrap');
  if (reduceMotion.matches || document.body.classList.contains('idle-off')) { w.style.transform = ''; return requestAnimationFrame(idleLoop); }
  // breathing is ~1.2% scale over a ~4 s loop, sway under 0.5 degrees; origin is the bottom of the wrap (css/game.css)
  const breathe = 1 + Math.sin(s * 1.6) * 0.012, sway = Math.sin(s * 0.7) * 0.35;
  const bob = speaking ? Math.abs(Math.sin(s * 8)) * -2.5 : 0;
  const nk = (t - nodAt) / 200, nodY = nk >= 0 && nk < 1 ? -nodAmp * Math.sin(Math.PI * nk) : 0;
  w.style.transform = `translateY(${bob + nodY}px) rotate(${sway}deg) scaleY(${breathe})`;
  requestAnimationFrame(idleLoop);
}

// ---------------------------------------------------------------- signs of life (Dec 20: Aoi, then Rin and Momo)
// On her normal face she blinks every few seconds and her mouth moves while a line types out or her voice plays.
// The closed-eye and open-mouth pictures are 2 extra cells of her face sheet, laid on top of the sprite at the face box.
function lifeCell(col) {
  if (spriteOverride || currentExpr !== 'smug' || typeof GEM2_LIFE === 'undefined' || reduceMotion.matches) return null;
  const g = GEM2_FACES[isMio() ? (S.mioOutfit || 'mio-base') : isAoi() ? 'aoi-' + S.outfit : (S.rinOutfit || 'rin-base')]; if (!g || !GEM2_LIFE.has(g.f)) return null; // same sheet row as faceFor
  if ($(spriteFront).getAttribute('src') !== spriteSrc()) return null; // body still changing
  return { src: `${g.f}#${col}.${g.r}.${g.n}.6`, left: g.x / 12.8, top: g.y / 16.4, width: 380 / 12.8, m: 'none' };
}
let lifeEl = null, lifeKey = '', blinkUntil = 0, nextBlink = 0, mouthOpen = false, nextMouth = 0;
function showLife(col) { // 4 = eyes closed, 5 = mouth open, -1 = nothing
  if (!lifeEl) { const f = $('faceImg'); if (!f) return; lifeEl = document.createElement('img'); lifeEl.id = 'lifeImg'; lifeEl.className = 'face'; lifeEl.alt = ''; lifeEl.setAttribute('aria-hidden', 'true'); f.parentNode.appendChild(lifeEl); }
  const c = col < 0 ? null : lifeCell(col);
  if (!c) { lifeEl.style.opacity = 0; return; }
  if (lifeKey !== c.src) { placeFace(lifeEl, c); lifeKey = c.src; }
  lifeEl.style.zIndex = zTop + 6; lifeEl.style.opacity = 1; // above the eye-follow layer (zTop + 5), as before
}
function lifeTick() {
  const now = performance.now();
  if (!nextBlink) nextBlink = now + 2500 + Math.random() * 3000;
  if (now >= nextBlink) { blinkUntil = now + 130; nextBlink = now + 2500 + Math.random() * 3500; }
  const talking = !!(typing || speaking);
  if (!talking) mouthOpen = false; else if (now >= nextMouth) { mouthOpen = !mouthOpen; nextMouth = now + (mouthOpen ? 90 : 70) + Math.random() * 90; }
  showLife(now < blinkUntil ? 4 : mouthOpen ? 5 : -1);
}
setInterval(lifeTick, 40);

// ---------------------------------------------------------------- asides (she reacts to what you do)
let asideTimer = null, lastAside = 0;
function aside(key, { voice = true } = {}) {
  const now = Date.now(); if (now - lastAside < 1200) return; lastAside = now;
  const AS = S.tutor === 'rin' ? RIN_ASIDES : S.tutor === 'mio' ? MIO_ASIDES : ASIDES; const text = (AS[key] ? pick(AS[key]) : key).replace(/%n/g, nm());
  const el = $('aside'); el.textContent = text; el.classList.remove('hidden');
  clearTimeout(asideTimer); asideTimer = setTimeout(() => el.classList.add('hidden'), 3800);
  if (voice && S.voiceOn && !speaking && !typing) speak(text);
  logLine(TUTORS[S.tutor].name, text);
}

// ---------------------------------------------------------------- toasts & floating rewards
let toastTimer = null;
function toast(msg, ms = 2800) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}
const fmtYen = (n) => '¥' + Math.round(n).toLocaleString('en-US');
function floatText(text, anchor) {
  const r = (anchor || $('yenChip')).getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'float'; f.textContent = text;
  f.style.left = (r.left + r.width / 2 - 20) + 'px'; f.style.top = (r.top + r.height + 4) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1500);
}
function bumpChip(id) { const c = $(id); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }

// ---------------------------------------------------------------- real-time clock & scene
// Her time of day follows the player's real clock (their own time zone; Eastern if unknown).
function nowParts() {
  const d = new Date();
  let tz = null;
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  const zone = tz || 'America/New_York';
  let h = d.getHours(), m = d.getMinutes();
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    h = +p.find(x => x.type === 'hour').value; m = +p.find(x => x.type === 'minute').value;
  } catch (e) {}
  return { h, m, zone };
}
function periodOf(h) {
  if (h >= 23 || h < 5) return { key: 'latenight', bg: 'night', label: 'Late night' };
  if (h < 11) return { key: 'morning', bg: 'morning', label: 'Morning' };
  if (h < 16) return { key: 'afternoon', bg: 'morning', label: 'Afternoon' };
  if (h < 19) return { key: 'evening', bg: 'sunset', label: 'Evening' };
  return { key: 'night', bg: 'night', label: 'Night' };
}
function currentPeriod() { return periodOf(nowParts().h); }
function sceneTime() { return S.timeMode === 'auto' ? currentPeriod().bg : S.timeMode; }
function renderClock() {
  const { h, m } = nowParts(); const p = periodOf(h);
  const hh = ((h + 11) % 12) + 1;
  $('clockTime').textContent = `${hh}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  $('clockPeriod').textContent = p.label;
}
let bgFront = 'A', bgShown = '';
function renderScene(force) {
  const time = sceneTime();
  document.body.classList.toggle('t-sunset', time === 'sunset');
  document.body.classList.toggle('t-night', time === 'night');
  if (typeof onSceneRender === 'function') onSceneRender(time); // ambience.js: time-of-day tint + room particles
  const set = BACKGROUNDS[S.location] || BACKGROUNDS.classroom;
  const src = set[time] || set.morning;
  if (src === bgShown && !force) return;
  bgShown = src;
  preload(src).then(() => {
    const front = $('bg' + bgFront), back = $('bg' + (bgFront === 'A' ? 'B' : 'A'));
    back.src = src; back.style.opacity = 1; front.style.opacity = 0;
    bgFront = bgFront === 'A' ? 'B' : 'A';
  });
  particleKind = S.location === 'beach' ? 'sparkle' : time === 'night' ? 'sparkle' : 'petal';
  AUDIO.setMood(S.location === 'beach' ? 'beach' : time === 'night' ? 'night' : 'day');
}
async function transition(fn) {
  $('fade').classList.add('on'); await sleep(420);
  try { fn && fn(); } catch (e) { console.error(e); }
  await sleep(120); $('fade').classList.remove('on');
}

// light particles: sakura petals by day, sparkles at night and at the beach
let particleKind = 'petal';
(function particles() {
  const c = $('fx'), ctx = c.getContext('2d'); let W, H; const P = [];
  const resize = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  addEventListener('resize', resize); resize();
  for (let i = 0; i < 26; i++) P.push({ x: Math.random() * W, y: Math.random() * H, s: 4 + Math.random() * 6, v: .3 + Math.random() * .6, a: Math.random() * 6.28, w: Math.random() * .02 + .005 });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame() {
    if (document.body.classList.contains('pk-open') || document.body.classList.contains('on-title')) { if (!reduce) requestAnimationFrame(frame); return; } // hidden behind a gacha pack or the title screen
    if (typeof avOwnsParticles === 'function' && avOwnsParticles()) { ctx.clearRect(0, 0, W, H); if (!reduce) requestAnimationFrame(frame); return; } // ambience.js draws this room's particles
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      p.y += p.v; p.x += Math.sin(p.a += p.w) * .6;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
      if (particleKind === 'petal') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = 'rgba(255,183,207,.75)';
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, 6.28); ctx.fill(); ctx.restore();
      } else {
        const tw = .4 + .6 * Math.abs(Math.sin(p.a * 2));
        ctx.fillStyle = `rgba(255,240,250,${.55 * tw})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * .28, 0, 6.28); ctx.fill();
      }
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  frame();
})();
