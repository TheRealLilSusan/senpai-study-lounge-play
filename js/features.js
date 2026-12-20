const BASE_TITLE = document.title;
/* Senpai Study Lounge — v5 features: fitting room, study timer (Pomodoro + stopwatch), daily missions,
   age check + major in the intro, head pats / cheek pokes. Loaded last, so it can wrap earlier functions. */
'use strict';

// ---------------------------------------------------------------- fitting room (every outfit change)
const CLOTH = {
  top: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M22 8l10 6 10-6 14 8-6 12-6-3v31H20V25l-6 3-6-12z"/><path fill="#fff" stroke="#3a2240" stroke-width="3" d="M22 8l10 10 10-10-4-2-6 4-6-4z"/><path fill="#ff4f9a" stroke="#3a2240" stroke-width="2" d="M32 19l-6 5 6 3 6-3z"/><circle cx="32" cy="34" r="1.8" fill="#3a2240"/><circle cx="32" cy="42" r="1.8" fill="#3a2240"/><circle cx="32" cy="50" r="1.8" fill="#3a2240"/></svg>`,
  skirt: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M20 14h24l12 38H8z"/><path d="M20 14h24v5H20z" fill="#3a2240" opacity=".35"/><path d="M26 20l-6 32M32 20v32M38 20l6 32" stroke="#000" stroke-opacity=".18" stroke-width="3"/></svg>`,
  cardigan: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M20 8l12 4 12-4 14 10-6 14-6-4v30H20V28l-6 4-6-14z"/><path d="M32 12v46" stroke="#3a2240" stroke-width="3"/><circle cx="35" cy="26" r="1.6" fill="#3a2240"/><circle cx="35" cy="36" r="1.6" fill="#3a2240"/><circle cx="35" cy="46" r="1.6" fill="#3a2240"/></svg>`,
  robe: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M20 6l12 10 12-10 16 12-8 12-6-4v34H18V26l-6 4-8-12z"/><path d="M18 32h28v7H18z" fill="#f4a6c6" stroke="#3a2240" stroke-width="3"/><circle cx="26" cy="48" r="3" fill="#fff" opacity=".5"/><circle cx="38" cy="18" r="2.5" fill="#fff" opacity=".5"/></svg>`,
  coat: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M20 6l12 6 12-6 14 10-4 18-6-2v30H18V32l-6 2-4-18z"/><path d="M32 12v48" stroke="#3a2240" stroke-width="3"/><path d="M24 40h6M34 40h6" stroke="#3a2240" stroke-width="3"/></svg>`,
  scarf: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M10 20c14-8 30-8 44 0l-4 8c-12-6-24-6-36 0zM40 26l8 30-8 2-6-28z"/><path d="M42 50l6-1M41 46l6-1" stroke="#3a2240" stroke-width="1.6"/></svg>`,
  towel: (c) => `<svg viewBox="0 0 64 64"><path fill="${c}" stroke="#3a2240" stroke-width="3" stroke-linejoin="round" d="M12 12h40l-4 40H16z"/><path d="M14 20h36M15 44h34" stroke="#4fb6ff" stroke-width="3"/></svg>`,
  hat: (c) => `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="40" rx="28" ry="9" fill="${c}" stroke="#3a2240" stroke-width="3"/><path fill="${c}" stroke="#3a2240" stroke-width="3" d="M18 38c0-14 6-20 14-20s14 6 14 20"/><path d="M18 34c8 3 20 3 28 0" stroke="#ff4f9a" stroke-width="4" fill="none"/></svg>`
};
const OUTFIT_CLOTHES = {
  teacher: [['top', '#fdf6ff'], ['skirt', '#2b2833']],
  cozy: [['cardigan', '#eadbc3'], ['skirt', '#2b2833']],
  weekend: [['top', '#8fb6e2'], ['skirt', '#f4b6c8']],
  yukata: [['robe', '#3f5aa6'], ['scarf', '#f4a6c6']],
  winter: [['coat', '#c95b5b'], ['scarf', '#f3efe8']]
};
let roomUsed = false; // the first curtain of the session is the long one
async function changingRoom(from, done) {
  const f = $('fitting');
  if (!f || document.hidden) { await preload(spriteSrc()); renderSprite(); return done(); }
  stopSpeech(); hideChoices();
  // the first change this session gets the full curtain; repeat changes take about 0.6s
  const quick = roomUsed; roomUsed = true;
  document.body.classList.add('changing');
  const toss = f.querySelector('.ft-toss'); toss.innerHTML = '';
  f.className = quick ? 'quick' : ''; await sleep(40);
  f.classList.add('closed'); sfx('curtain');
  await sleep(quick ? 180 : 560);
  await preload(spriteSrc()); renderSprite(); setExpr('blush');
  if (quick) {
    // quick path: no clothes toss, the curtain just opens again
    f.classList.remove('closed'); f.classList.add('opening'); sfx('curtain'); sfx('heart');
    await sleep(380);
    document.body.classList.remove('changing');
    setTimeout(() => { if (f.classList.contains('opening')) f.classList.add('hidden'); }, 4000);
    return done();
  }
  f.classList.add('rustle'); sfx('rustle');
  aside(peekLine());
  const pieces = OUTFIT_CLOTHES[from] || (String(from).startsWith('swim') ? [['towel', '#ffffff'], ['hat', '#ecd193']] : OUTFIT_CLOTHES.teacher);
  pieces.forEach(([kind, color], i) => {
    const el = document.createElement('i'); el.className = 'ft-cloth';
    el.innerHTML = CLOTH[kind](color);
    el.style.setProperty('--dx', (i % 2 ? 1 : -1) * (13 + Math.random() * 6) + 'vh');
    el.style.setProperty('--rot', ((i % 2 ? 1 : -1) * (140 + Math.random() * 160)).toFixed(0) + 'deg');
    el.style.animationDelay = (.25 + i * .6) + 's';
    toss.appendChild(el); setTimeout(() => sfx('toss'), 250 + i * 600);
  });
  await sleep(450 + pieces.length * 600 + 650);
  if (Math.random() < .5) { aside(peekLine()); await sleep(700); }
  f.classList.remove('rustle', 'closed'); f.classList.add('opening'); sfx('curtain'); sfx('heart');
  await sleep(450);
  document.body.classList.remove('changing');
  setTimeout(() => { if (f.classList.contains('opening')) f.classList.add('hidden'); }, 4000);
  done();
}

// ---------------------------------------------------------------- study timer
const TM = Object.assign({ mode: 'pomo', focus: 25, brk: 5, rounds: 4, phase: 'idle', round: 1, endsAt: 0, startedAt: 0, pausedLeft: 0, paused: false, blocks: 0, minutes: 0, yen: 0, bond: 0 }, load('timer', {}));
const saveTM = () => store('timer', TM);
const fmtMS = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const running = () => TM.phase !== 'idle';
function phaseLen() { return (TM.phase === 'break' ? TM.brk : TM.focus) * 60000; }
function leftMs() { return TM.paused ? TM.pausedLeft : TM.endsAt - Date.now(); }
function elapsedMs() { return TM.paused ? TM.pausedLeft : Date.now() - TM.startedAt; }
function focusReward(min) {
  // yen and bond for focused minutes, up to 4 rewarded hours a day
  const d = load('focusDay', { date: '', min: 0 }); if (d.date !== dateStr()) { d.date = dateStr(); d.min = 0; }
  const paid = Math.max(0, Math.min(min, 240 - d.min)); d.min += min; store('focusDay', d);
  return { yen: paid * 6, bond: Math.floor(paid / 5) };
}
function payFocus(min) {
  const r = focusReward(min);
  S.stats.focusMin = (S.stats.focusMin || 0) + min;
  if (min >= 25) S.stats.focusSessions = (S.stats.focusSessions || 0) + 1;
  save.stats();
  TM.blocks++; TM.minutes += min; TM.yen += r.yen; TM.bond += r.bond; saveTM();
  if (r.yen) addYen(r.yen); if (r.bond) addBond(r.bond, false);
  renderMissionDot();
}
function startTimer() {
  Object.assign(TM, { phase: 'focus', round: 1, paused: false, blocks: 0, minutes: 0, yen: 0, bond: 0, startedAt: Date.now(), endsAt: Date.now() + TM.focus * 60000 });
  saveTM(); closeModals(true); sfx('chime');
  const resume = onNextFn;
  showLine(L('focusStart'), { expr: pick(['wink', 'smug']), onNext: resume || null });
  renderTimer();
}
function pauseTimer() {
  if (!running()) return;
  if (TM.paused) { TM.paused = false; if (TM.mode === 'free') TM.startedAt = Date.now() - TM.pausedLeft; else TM.endsAt = Date.now() + TM.pausedLeft; }
  else { TM.pausedLeft = TM.mode === 'free' ? elapsedMs() : leftMs(); TM.paused = true; }
  saveTM(); sfx('click'); renderTimer();
}
async function stopTimer(completed = false) {
  if (!running()) return;
  if (TM.mode === 'free') { const min = Math.floor(elapsedMs() / 60000); if (min >= 5) payFocus(min); }
  const sum = { ...TM }; TM.phase = 'idle'; TM.paused = false; saveTM(); renderTimer(); closeModals(true);
  document.title = BASE_TITLE;
  if (!sum.blocks) { aside(completed ? 'Done~' : pick(["Giving up already? I'll pretend I didn't see that~", "Stopping early? Fine. Next time, stay with me longer."])); return; }
  const grade = TM.mode === 'free' ? (sum.minutes >= 50 ? 'S' : sum.minutes >= 25 ? 'A' : 'B') : (sum.blocks >= sum.rounds ? 'S' : sum.blocks >= sum.rounds / 2 ? 'A' : 'B');
  await showResults({ kicker: 'Focus session', title: TM.mode === 'free' ? 'Stopwatch study' : `${sum.blocks} × ${sum.focus}-minute focus`, grade,
    rows: [['Focused', `${sum.minutes} min`], ['Yen earned', fmtYen(sum.yen)], ['Bond', `+${sum.bond}`], ['Bond level', `${tierOf()} · ${BOND_TIERS[tierOf()].name}`]] });
  shy(); heartsUp(5);
  const resume = onNextFn;
  showLine(pick(["You actually stayed focused the whole time. That's… really attractive, you know~", "Look at you, all disciplined. Come here, you earned some attention.", "Good work, %n. I like watching you get serious."]), { expr: 'blush', onNext: resume || null });
}
function timerTick() {
  if (document.body.classList.contains('on-title')) return;
  if (!running() || TM.paused) return renderTimer();
  if (TM.mode === 'pomo' && leftMs() <= 0) {
    if (TM.phase === 'focus') {
      payFocus(TM.focus); sfx('chime'); emote('sparkle');
      if (TM.round >= TM.rounds) return stopTimer(true);
      TM.phase = 'break'; TM.endsAt = Date.now() + TM.brk * 60000; saveTM();
      aside(L('focusDone')); toast(`Break · ${TM.brk} min`); document.title = 'Break time · Senpai Study Lounge';
    } else {
      TM.phase = 'focus'; TM.round++; TM.endsAt = Date.now() + TM.focus * 60000; saveTM();
      sfx('chime'); aside(L('breakOver')); toast(`Round ${TM.round} · focus`); document.title = 'Focus · Senpai Study Lounge';
    }
  }
  renderTimer();
}
function renderTimer() {
  const on = running(), free = TM.mode === 'free';
  const left = free ? elapsedMs() : leftMs(), frac = free ? (elapsedMs() % 3600000) / 3600000 : 1 - Math.max(0, left) / phaseLen();
  const phase = !on ? (free ? 'Stopwatch' : 'Focus') : TM.paused ? 'Paused' : TM.phase === 'break' ? 'Break' : 'Focus';
  const time = on ? fmtMS(left) : free ? '00:00' : fmtMS(TM.focus * 60000);
  $('timerChip').classList.toggle('hidden', !on);
  $('timerChip').classList.toggle('brk', TM.phase === 'break'); $('timerChip').classList.toggle('paused', !!TM.paused);
  $('tcPhase').textContent = phase; $('tcTime').textContent = time;
  if (on) document.title = `${time} · ${phase} · ${BASE_TITLE}`;
  $('tcArc').style.strokeDashoffset = (97.4 * (1 - (on ? frac : 0))).toFixed(1);
  $('tmPhase').textContent = phase; $('tmTime').textContent = time;
  $('tmArc').style.strokeDashoffset = (326.7 * (1 - (on ? frac : 0))).toFixed(1);
  $('tmArc').classList.toggle('brk', TM.phase === 'break');
  $('tmRound').textContent = free ? (on ? `${Math.floor(elapsedMs() / 60000)} min so far` : 'Counts up until you stop') : `Round ${on ? TM.round : 1} of ${TM.rounds}`;
  $('tmSetup').classList.toggle('hidden', on);
  $('tmPomoOpts').classList.toggle('hidden', free);
  $('tmStart').classList.toggle('hidden', on); $('tmStart').textContent = free ? 'Start stopwatch' : 'Start focusing';
  $('tmPause').classList.toggle('hidden', !on); $('tmPause').textContent = TM.paused ? 'Resume' : 'Pause';
  $('tmStop').classList.toggle('hidden', !on);
  document.querySelectorAll('[data-tmode]').forEach(b => { b.classList.toggle('on', b.dataset.tmode === TM.mode); b.disabled = on; });
  [['tmFocus', 'focus'], ['tmBreak', 'brk'], ['tmRounds', 'rounds']].forEach(([id, k]) => $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === TM[k])));
  $('tmNote').textContent = free ? 'Stop whenever you like. Every 5 minutes counts, and she pays out at the end.' : `Each finished ${TM.focus}-minute block pays ${fmtYen(TM.focus * 6)} and +${Math.floor(TM.focus / 5)} bond. She stays quiet while you work.`;
  tmSync();
  $('tmStats').innerHTML = `<div class="stat"><b>${S.stats.focusMin || 0}</b><span>minutes focused</span></div><div class="stat"><b>${S.stats.focusSessions || 0}</b><span>25-min sessions</span></div>`;
}
function openTimer() { renderTimer(); openModal('timerModal'); if (!running()) aside(pick(["Ooh, serious mode? I like that look on you~", "Want me to keep you on track? I can be strict~"])); }
$('btnTimer').onclick = openTimer;
$('timerChip').onclick = openTimer;
$('tmStart').onclick = startTimer;
$('tmPause').onclick = pauseTimer;
$('tmStop').onclick = () => stopTimer(false);
document.querySelectorAll('[data-tmode]').forEach(b => b.onclick = () => { if (running()) return; TM.mode = b.dataset.tmode; saveTM(); sfx('click'); renderTimer(); });
[['tmFocus', 'focus'], ['tmBreak', 'brk'], ['tmRounds', 'rounds']].forEach(([id, k]) => $(id).onclick = (e) => { const b = e.target.closest('button'); if (!b || running()) return; TM[k] = +b.dataset.v; saveTM(); sfx('click'); renderTimer(); });
// ticks only while a session runs (renderTimer starts/stops it)
let tmIv = 0;
function tmSync() { if (running() && !tmIv) tmIv = setInterval(timerTick, 500); else if (!running() && tmIv) { clearInterval(tmIv); tmIv = 0; } }
tmSync();
// she stays quiet while you focus (main.js checks this before her idle aside)
function timerFocusing() { return running() && TM.phase === 'focus' && !TM.paused; }

// ---------------------------------------------------------------- daily missions
function mDay() {
  let d = load('missions', null);
  const keys = ['correct', 'lessons', 'focusSessions', 'gifts'];
  if (!d || d.date !== dateStr()) { d = { date: dateStr(), base: Object.fromEntries(keys.map(k => [k, S.stats[k] || 0])), claimed: [], bonus: false }; store('missions', d); }
  return d;
}
function mProgress(m, d = mDay()) { return Math.min(m.goal, (S.stats[m.stat] || 0) - (d.base[m.stat] || 0)); }
function claimable(d = mDay()) { return MISSIONS.filter(m => !d.claimed.includes(m.id) && mProgress(m, d) >= m.goal).length + (!d.bonus && d.claimed.length === MISSIONS.length ? 1 : 0); }
function renderMissionDot() { const n = claimable() + (typeof retentionDot === 'function' ? retentionDot() : 0); $('missionDot').classList.toggle('hidden', !n); }
function renderMissions() {
  const d = mDay();
  $('missionList').innerHTML = MISSIONS.map(m => {
    const p = mProgress(m, d), done = p >= m.goal, got = d.claimed.includes(m.id);
    return `<li class="${got ? 'got' : done ? 'ready' : ''}"><div class="ms-main"><b>${esc(m.label)}</b><div class="ms-bar"><i style="width:${Math.round(100 * p / m.goal)}%"></i></div><small>${p} / ${m.goal}</small></div>
      <div class="ms-side">${YEN(m.yen)}${got ? '<span class="ms-done">Claimed</span>' : `<button type="button" class="btn-primary sm" data-claim="${m.id}" ${done ? '' : 'disabled'}>Claim</button>`}</div></li>`;
  }).join('');
  const all = d.claimed.length === MISSIONS.length;
  $('missionBonus').innerHTML = `<div><b>Clear every mission</b><small>Bonus ${fmtYen(MISSION_BONUS.yen)} and +${MISSION_BONUS.bond} bond</small></div>${d.bonus ? '<span class="ms-done">Claimed</span>' : `<button type="button" class="btn-primary sm" data-claim="bonus" ${all ? '' : 'disabled'}>Claim</button>`}`;
  renderMissionDot();
}
$('btnMissions').onclick = () => { renderMissions(); openModal('missionModal'); aside(pick(["Checking your to-do list? Responsible~", "Missions! Do them all and I'll be very pleased."])); };
$('missionModal').onclick = (e) => {
  const b = e.target.closest('[data-claim]'); if (!b) return;
  const d = mDay();
  if (b.dataset.claim === 'bonus') { if (d.bonus) return; d.bonus = true; store('missions', d); addYen(MISSION_BONUS.yen); addBond(MISSION_BONUS.bond); heartsUp(6); aside(pick(LINES.mission)); }
  else { const m = MISSIONS.find(x => x.id === b.dataset.claim); if (!m || d.claimed.includes(m.id) || mProgress(m, d) < m.goal) return; d.claimed.push(m.id); store('missions', d); addYen(m.yen); }
  renderMissions();
};

// ---------------------------------------------------------------- intro: name → age check → major
function askAge(then) {
  showLine({ aoi: "Before we get any closer… how old are you? Senpai has rules, you know~", rin: "Before we go on. How old are you? I have rules about who I tutor.", mio: "Ah, wait! Before we get closer, how old are you? There are rules, okay~" }[S.tutor], { expr: 'wink' });
  askInline({ placeholder: 'Your age', button: 'Tell her', maxLength: 3, onSubmit: (v) => {
    const n = parseInt(v, 10);
    if (!(n >= 1 && n <= 120)) return aside('A real number, please~', { voice: false });
    hideChoices();
    if (n < 18) { store('ageBlocked', true); return showAgeBlock(); }
    S.ageOk = true; store('ageOk', true);
    showLine(n >= 25 ? "Mm, a little more mature. I like that~" : "Perfect. Just checking~ Now I don't have to hold back.", { expr: 'smug', onNext: then });
  } });
  const inp = $('choices').querySelector('input'); if (inp) { inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = '1'; inp.max = '120'; }
}
function setMajor(m, then) {
  S.major = m.replace(/\s+/g, ' ').trim().slice(0, 40); store('major', S.major); hideChoices();
  const line = /undecided|not sure|idk/i.test(S.major) ? "Undecided? Good. That means I still get to be a bad influence on you~" : pick(MAJOR_LINES);
  showLine(line, { expr: 'impressed', onNext: () => giftMajorOutfit(then) });
}
// once per player: Aoi gives an outfit that fits their major and changes into it
// Rin and Momo get theirs too; quiet grant, it appears in their wardrobes
function grantMajorWear() {
  const o = S.major && majorOutfitFor(S.major); if (!o) return;
  const k = majorKeyFor(S.major);
  const w = 'rin-major-' + majorWearKey('rin', k); if (!S.rinOwned.includes(w)) { S.rinOwned.push(w); store('rinOwned', S.rinOwned); }
  const m = 'mio-major-' + majorWearKey('mio', k); if (!S.mioOwned.includes(m)) { S.mioOwned.push(m); store('mioOwned', S.mioOwned); }
}
grantMajorWear(); // existing players
function giftMajorOutfit(then) {
  grantMajorWear();
  if (load('majorGift', '')) return then();
  const o = majorOutfitFor(S.major); if (!o) return then();
  store('majorGift', o.id);
  if (!S.owned.includes(o.id)) { S.owned.push(o.id); save.owned(); }
  hideChoices(); emote('sparkle'); sfx('rustle'); shy();
  showLine(o.gift, { expr: 'blush', onNext: () => {
    if (isSwim(S.outfit)) { store('landOutfit', o.id); renderWardrobe(); return showLine("I'll change into it once we leave the beach. Promise~", { expr: 'wink', onNext: then }); }
    const from = S.outfit;
    S.outfit = o.id; save.outfit(); store('landOutfit', o.id); renderWardrobe();
    changingRoom(from, () => { shy(); heartsUp(3); setExpr('blush'); showLine(o.reveal, { expr: 'blush', onNext: then }); });
  } });
}
function askMajor(then) {
  showLine("And what are you studying? Your major, I mean. I want to know what kind of nerd I'm dealing with~", { expr: 'smug' });
  askInline({ placeholder: 'Your major', button: "That's it", maxLength: 40, onSubmit: (v) => setMajor(v, then),
    extra: MAJOR_CHIPS.map(m => ({ label: m, onClick: () => setMajor(m, then) })) });
  $('choices').classList.add('chips');
}
function showAgeBlock() {
  stopSpeech(); hideChoices(); closeModals(true);
  $('ageBlock').classList.remove('hidden');
}

// starter pick: choose your tutor before the intro; hovering a card plays her hello line
const STARTER_TAG = { aoi: 'Confident, flirty and brilliant. Every right answer gets a reaction.', rin: 'Dry, precise and hard to impress. Earn her praise the honest way.', mio: 'Bubbly and warm. She turns every chapter into a favorite book.' };
const STARTER_TINT = { aoi: '#b98cff', rin: '#ff6b81', mio: '#ffb347' };
function pickStarter(then) {
  const el = document.createElement('div'); el.id = 'starter';
  el.innerHTML = `<h2>Choose your tutor</h2><div class="st-row">${Object.entries(TUTORS).map(([id, T], i) => `<button type="button" class="st-card" data-id="${id}" style="--i:${i};--c:${STARTER_TINT[id]}"><img src="${T.sprite || 'sprites/aoi-smug.webp'}" alt=""><span class="st-plate"><strong>${esc(T.name)}</strong><small>${esc(T.jp)}</small><em>${esc(STARTER_TAG[id])}</em></span></button>`).join('')}</div><p>You can switch later in Settings. Each tutor keeps her own bond.</p>`;
  const say = (id) => { if (S.tutor !== id) { stopSpeech(); S.tutor = id; } speak(TUTORS[id].hello); };
  el.addEventListener('mouseover', (e) => { const c = e.target.closest('.st-card'); if (c && c.dataset.id !== el.dataset.on) { el.dataset.on = c.dataset.id; say(c.dataset.id); } });
  el.addEventListener('focusin', (e) => { const c = e.target.closest('.st-card'); if (c && c.dataset.id !== el.dataset.on) { el.dataset.on = c.dataset.id; say(c.dataset.id); } });
  el.addEventListener('click', (e) => { const c = e.target.closest('.st-card'); if (!c || el.dataset.done) return; el.dataset.done = '1';
    stopSpeech(); sfx('select'); S.tutor = 'aoi'; if (c.dataset.id === 'aoi') { store('tutor', 'aoi'); renderTutor(); renderSprite(); renderHud(); } else setTutor(c.dataset.id);
    // fade the picker out before the intro starts; reduced motion skips the wait
    el.classList.add('out'); setTimeout(() => { el.remove(); then(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420); });
  document.body.appendChild(el);
}
function playIntro() {
  if (!load('starterPicked', false)) return pickStarter(() => { store('starterPicked', true); playIntro(); });
  const IL = TUTORS[S.tutor].intro || INTRO_LINES;
  setExpr('smug');
  playScript(IL.slice(0, -1), () => {
    showLine(IL[IL.length - 1].text, { expr: 'smug' });
    askInline({ placeholder: 'Your name', button: "That's me", maxLength: 24, onSubmit: (name) => {
      S.name = name.replace(/\s+/g, ' ').slice(0, 24); store('playerName', S.name);
      hideChoices(); shy();
      showLine(TUTORS[S.tutor].named(S.name), { expr: 'blush', onNext: () => askAge(() => askMajor(() => {
        S.introDone = true; store('introDone', true);
        playScript([{ text: STREAK_LINES.first, expr: 'wink', run: () => setTimeout(() => toast('Day 1 · streak started'), 300) }],
          () => { showLine(`So, ${S.name}, what are we studying today?`, { expr: 'smug' }); offerStudy(); });
      })) });
    } });
  });
}
function welcomeBack(ci) {
  if (S.ageOk && S.major) return load('majorGift', '') ? greetBack(ci)
    : showLine(`Oh, ${nm()}~ I almost forgot. I got you something… well, for me to wear. For you.`, { expr: 'smug', onNext: () => giftMajorOutfit(() => greetBack(ci)) });
  showLine(`Hey, ${nm()}~ Before we start… I realized I never asked you a couple of things.`, { expr: 'smug', onNext: () => {
    const major = () => S.major ? greetBack(ci) : askMajor(() => greetBack(ci));
    S.ageOk ? major() : askAge(major);
  } });
}
if (load('ageBlocked', false)) showAgeBlock();

// settings: change your major
$('btnSettings').addEventListener('click', () => { $('setMajor').value = S.major || ''; });
$('setMajorForm').onsubmit = (e) => { e.preventDefault(); const v = $('setMajor').value.trim(); if (!v) return; S.major = v.slice(0, 40); store('major', S.major); grantMajorWear(); toast(`Major saved: ${S.major}`); aside(`${S.major}? Okay, I'll keep that in mind~`); };

// ---------------------------------------------------------------- head pats, cheek pokes
let lastTouchBond = 0;
$('charWrap').onclick = (e) => {
  const r = $('charWrap').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (Math.abs(x - .5) > .22) return; // empty space beside her
  if (['check', 'quiz', 'busy'].includes(S.mode)) { emote('heart'); return aside(pick(['Focus on the question~', "I'm right here. Answer first~", 'Later~ Question first.']), { voice: false }); }
  const resume = onNextFn;
  let kind = 'body';
  if (y < .135 && Math.abs(x - .5) < .12) kind = 'headpat';
  else if (y < .215 && Math.abs(x - .5) < .1) kind = 'cheek';
  if (kind === 'headpat') { emote('heart'); shy(); sfx('heart'); $('charWrap').classList.remove('pat'); void $('charWrap').offsetWidth; $('charWrap').classList.add('pat'); heartsUp(2); }
  else if (kind === 'cheek') { emote(pick(['blush', 'anger'])); sfx('select'); }
  else { emote(pick(['q', 'sweat', 'blush'])); }
  if (kind !== 'body' && Date.now() - lastTouchBond > 60000) { addBond(1, false); lastTouchBond = Date.now(); }
  showLine(L(kind), { expr: kind === 'headpat' ? 'blush' : kind === 'cheek' ? pick(['pout', 'laughing']) : pick(['wink', 'smug', 'blush']), onNext: resume || null });
};

renderTimer(); renderMissionDot();
