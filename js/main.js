/* Senpai Study Lounge — boot, loading screen, title, intro, menus, study panel, settings. */
'use strict';

// ---------------------------------------------------------------- modals & drawers
function openModal(id) { closeModals(true); $(id).classList.remove('hidden'); sfx('open'); }
function closeModals(quiet) {
  const open = document.querySelectorAll('.modal:not(.hidden), .drawer:not(.hidden)');
  if (open.length && !quiet) sfx('close');
  open.forEach(m => m.classList.add('hidden'));
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeModals();
  if (e.target.classList && e.target.classList.contains('modal')) closeModals();
});

// ---------------------------------------------------------------- study panel
const TOPIC_IDEAS = ['Krebs cycle', 'T-cell activation', 'ANOVA', 'Action potentials', "Bayes' theorem", 'Supply and demand'];
// New saves (no playerName/introDone yet) get the flag once, at boot; existing saves never do.
const NO_TOPIC_IDEAS = (() => { if (load('noTopicIdeas', false)) return true; if (load('playerName', null) == null && !load('introDone', false)) { store('noTopicIdeas', true); return true; } return false; })();
function openStudy(tab = 'topic') {
  setStudyTab(tab); openModal('studyModal'); aside('study', { voice: false });
  $('topicSuggest').style.display = NO_TOPIC_IDEAS ? 'none' : '';
  $('topicSuggest').innerHTML = NO_TOPIC_IDEAS ? '' : TOPIC_IDEAS.map(t => `<button type="button" data-topic="${esc(t)}">${esc(t)}</button>`).join('');
  setTimeout(() => (tab === 'notes' ? $('notesInput') : $('topicInput')).focus(), 80);
}
function setStudyTab(tab) {
  document.querySelectorAll('#studyModal [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('#studyModal [data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== tab));
}
document.querySelectorAll('#studyModal [data-tab]').forEach(b => b.onclick = () => setStudyTab(b.dataset.tab));
$('topicSuggest').onclick = (e) => { const b = e.target.closest('[data-topic]'); if (b) teachFrom(b.dataset.topic, 'topic'); };
$('topicForm').onsubmit = (e) => { e.preventDefault(); const v = $('topicInput').value.trim(); if (v) { $('topicInput').value = ''; teachFrom(v, 'topic'); } };
$('notesInput').oninput = () => { $('notesCount').textContent = `${$('notesInput').value.length.toLocaleString()} characters`; };
$('notesGo').onclick = () => { const v = $('notesInput').value.trim(); if (v.length < 20) return toast('Paste a bit more for her to work with~'); $('notesInput').value = ''; teachFrom(v, v.length < 200 && !/\n/.test(v) ? 'topic' : 'notes'); };
$('fileInput').onchange = (e) => { const f = e.target.files; if (f && f.length) handleFiles(f); e.target.value = ''; };
async function handleFiles(files) {
  const list = [...files];
  const txt = list.find(f => /\.(txt|md)$/i.test(f.name) || f.type === 'text/plain');
  if (txt && list.length === 1) { const t = await txt.text(); return teachFrom(t, 'notes'); }
  handleSlideFiles(list);
}
// drag slides anywhere onto the game
let dragDepth = 0;
const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; $('dropOverlay').classList.remove('hidden'); $('dropzone').classList.add('over'); });
addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('dropOverlay').classList.add('hidden'); $('dropzone').classList.remove('over'); } });
addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth = 0; $('dropOverlay').classList.add('hidden'); $('dropzone').classList.remove('over'); if (!$('title').classList.contains('hidden')) return; handleFiles(e.dataTransfer.files); });

// ---------------------------------------------------------------- menu
document.querySelectorAll('#menu [data-act]').forEach(b => b.onclick = () => {
  const a = b.dataset.act;
  if (a === 'study') return openStudy();
  if (a === 'lesson' || a === 'quiz' || a === 'cards') return lessonBarAct(a); // lessons.js
  if (a === 'bond') return openBond();
  if (a === 'shop') return openShop('gifts');
  if (a === 'wardrobe') return openScene('wardrobe');
  if (a === 'scene') return openScene('scene');
  if (a === 'log') return openLog();
  if (a === 'hide') { document.body.classList.add('ui-hidden'); $('unhide').classList.remove('hidden'); aside('hide'); }
});
$('unhide').onclick = () => { document.body.classList.remove('ui-hidden'); $('unhide').classList.add('hidden'); };
$('bondCard').onclick = openBond;
$('yenChip').onclick = () => openShop('gifts');
$('streakChip').onclick = openCalendar;
$('btnCalendar').onclick = openCalendar;
$('btnShop').onclick = () => openShop('gifts');
$('btnSettings').onclick = openSettings;
$('calPrev').onclick = () => { calOffset--; renderCalendar(); };
$('calNext').onclick = () => { calOffset++; renderCalendar(); };
document.querySelectorAll('[data-shop]').forEach(b => b.onclick = () => { shopTab = b.dataset.shop; renderShop(); });
// one pull at a time: fast double-clicks used to charge and stack two packs
let pulling = false; const pullOnce = (f) => { if (pulling) return; pulling = true; Promise.resolve(f()).finally(() => { pulling = false; }); };
$('shopGrid').onclick = (e) => {
  const gp = e.target.closest('[data-gpull]'); if (gp) return pullOnce(() => giftPull(+gp.dataset.gpull));
  const gv = e.target.closest('[data-give]'); if (gv) return giveGift(gv.dataset.give);
  const o = e.target.closest('[data-buy-outfit]'); if (o) return buyOutfit(o.dataset.buyOutfit);
  { const gc = e.target.closest('[data-gacha]'); if (gc) return pullOnce(() => shopPull(+gc.dataset.gacha || 1)); }
  const w = e.target.closest('[data-wear]'); if (w) { closeModals(); wearOutfit(w.dataset.wear); }
};
$('sceneDrawer').onclick = (e) => {
  const w = e.target.closest('[data-wear]'); if (w) return wearOutfit(w.dataset.wear);
  const l = e.target.closest('[data-loc]'); if (l && !l.disabled) return setLocation(l.dataset.loc);
  const t = e.target.closest('[data-time]'); if (t) return setTimeMode(t.dataset.time);
  const s = e.target.closest('[data-shop-tab]'); if (s) return openShop('outfits');
};
function openLog() {
  $('logList').innerHTML = S.log.slice(-80).reverse().map(l => `<p><b>${esc(l.who)}</b><br>${esc(l.text)}</p>`).join('') || '<p class="muted">Nothing yet.</p>';
  openModal('logDrawer'); aside('log', { voice: false });
}
$('lightbox').onclick = () => $('lightbox').classList.add('hidden');

// ---------------------------------------------------------------- study tutor (Aoi / Rin)
function renderTutor() {
  const T = TUTORS[S.tutor];
  $('charImg').alt = T.name + '-senpai';
  document.querySelector('#nameplate .np-jp').textContent = T.jp;
  document.querySelector('#nameplate .np-en').textContent = T.en;
  document.querySelector('.bc-kicker').textContent = 'Bond with ' + T.name;
  $('bondTitle').textContent = 'You & ' + T.name;
  $('chatInput').placeholder = (innerWidth < 640 ? 'Chat with ' + T.name + '…' : 'Talk to ' + T.name + ' or ask anything about the lesson…');
  $('chatInput').setAttribute('aria-label', 'Talk to ' + T.name);
  document.querySelectorAll('#setTutor [data-tutor]').forEach(b => b.classList.toggle('on', b.dataset.tutor === S.tutor));
  $('stickerLabel').textContent = 'Sticker outline on ' + T.name;
  $('dropName').textContent = 'Drop your slides for ' + T.name;
  $('tutorNote').textContent = isAoi() ? '' : isMio() ? "Momo's looks come from the Beach and Nightwear gachas. Her bond is separate." : "Rin has her own wardrobe, swimsuit and nightwear gachas. Her bond is separate from Aoi's.";
}
function setTutor(id) {
  if (!TUTORS[id] || id === S.tutor) return;
  stopSpeech(); hideChoices(); spriteOverride = null; chatHistory.length = 0;
  const prev = S.tutor;
  S.tutor = id; store('tutor', id);
  renderTutor(); renderSprite(); renderHud(); renderWardrobe();
  toast(`Studying with ${TUTORS[id].name}`);
  if (typeof onTutorSwitch === 'function') onTutorSwitch(prev, id);
}
$('setTutor').onclick = (e) => { const b = e.target.closest('[data-tutor]'); if (b) setTutor(b.dataset.tutor); };
renderTutor();

// ---------------------------------------------------------------- settings
function openSettings() {
  $('setVoice').checked = S.voiceOn; $('setSpeed').value = S.speed; $('setSpeedVal').textContent = Number(S.speed).toFixed(2) + 'x';
  $('setAuto').checked = S.auto; $('setSticker').checked = document.body.classList.contains('sticker'); $('setIdle').checked = !document.body.classList.contains('idle-off'); $('setText').value = S.textSpeed; $('setTextVal').textContent = S.textSpeed < 16 ? 'Slow' : S.textSpeed < 30 ? 'Normal' : 'Fast';
  $('setReset').textContent = 'Start a new game'; resetArmed = false;
  $('setMusic').value = AUDIO.prefs.music; $('setSfx').value = AUDIO.prefs.sfx;
  renderVoiceUi(); renderDev(); renderTutor(); openModal('settingsDrawer'); aside('settings');
}
function setVoice(on) { S.voiceOn = on; store('voiceOn', on); if (!on) stopSpeech(); renderVoiceUi(); }
$('voicePill').onclick = () => { setVoice(!S.voiceOn); if (!S.voiceOn) { toast('Voice off'); setTimeout(() => aside('voiceOff', { voice: false }), 200); } else toast('Voice on'); };
$('setVoice').onchange = (e) => setVoice(e.target.checked);
$('setSpeed').oninput = (e) => { S.speed = +e.target.value; $('setSpeedVal').textContent = S.speed.toFixed(2) + 'x'; store('voicePrefs_airy85', { aoi: { voice: 'airy', speed: S.speed } }); };
$('setTest').onclick = () => { const was = S.voiceOn; S.voiceOn = true; speak(L('tap')); S.voiceOn = was; };
$('setAuto').onchange = (e) => { setAuto(e.target.checked); };
function setSticker(on) { store('stickerOutline', on); document.body.classList.toggle('sticker', on); }
$('setSticker').onchange = (e) => setSticker(e.target.checked);
function setIdle(on) { store('idleMotion', on); document.body.classList.toggle('idle-off', !on); }
$('setIdle').onchange = (e) => setIdle(e.target.checked);
setIdle(load('idleMotion', true));
// the sticker SVG filter delays LCP (496 -> 180 ms); turn it on after first paint
addEventListener('load', () => requestAnimationFrame(() => setSticker(load('stickerOutline', true))));
function setAuto(on) { S.auto = on; store('autoAdvance', on); $('qAuto').classList.toggle('on', on); if (on && !typing && onNextFn && !speaking) setTimeout(() => S.auto && advance(), 600); }
$('setMusic').oninput = (e) => { AUDIO.prefs.music = +e.target.value; AUDIO.apply(); AUDIO.save(); };
$('setSfx').oninput = (e) => { AUDIO.prefs.sfx = +e.target.value; AUDIO.apply(); AUDIO.save(); sfx('click'); };
$('qAuto').onclick = (e) => { e.stopPropagation(); setAuto(!S.auto); toast(S.auto ? 'Auto on' : 'Auto off', 1200); };
$('qLog').onclick = (e) => { e.stopPropagation(); openLog(); };
$('qHide').onclick = (e) => { e.stopPropagation(); document.body.classList.add('ui-hidden'); $('unhide').classList.remove('hidden'); aside('hide'); };
$('setText').oninput = (e) => { S.textSpeed = +e.target.value; store('textSpeed', S.textSpeed); $('setTextVal').textContent = S.textSpeed < 16 ? 'Slow' : S.textSpeed < 30 ? 'Normal' : 'Fast'; };
$('setTitle').onclick = () => { closeModals(); stopSpeech(); hideChoices(); loadScene(() => showTitle()); };
let resetArmed = false;
$('setReset').onclick = () => {
  if (!resetArmed) { resetArmed = true; $('setReset').textContent = 'Tap again to erase all progress'; return; }
  try { Object.keys(localStorage).filter(k => k.startsWith('ssl_') && k !== 'ssl_voicePrefs_airy85').forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.reload();
};

// ---------------------------------------------------------------- dev mode
function renderDev() {
  const on = load('devMode', false);
  $('setDev').checked = on; $('devTools').classList.toggle('hidden', !on);
  const t = tierOf();
  $('devTiers').innerHTML = BOND_TIERS.map((x, i) => `<button type="button" class="${i === t ? 'on' : ''}" data-dev-tier="${i}" title="${esc(x.name)}">${i}</button>`).join('');
}
function devRefresh(msg) { renderHud(); renderWardrobe(); renderDev(); if (msg) toast(msg); }
$('setDev').onchange = (e) => { store('devMode', e.target.checked); renderDev(); };
$('devAll').onclick = () => {
  ['aoi', 'rin', 'mio'].forEach(t => { S.bond[t] = Math.max(S.bond[t] || 0, BOND_TIERS[BOND_TIERS.length - 1].at); }); save.bond();
  S.yen = Math.max(S.yen, 99999); save.yen();
  // every girl's every outfit: shop, majors, swim, nightwear, valentine (lists that load later are guarded)
  const ids = (...ls) => ls.flatMap(l => (l || []).map(x => x.id)), add = (arr, xs) => [...new Set([...arr, ...xs])];
  const L = (n) => { try { return eval(n); } catch (e) { return []; } }; // top-level consts aren't on window
  S.owned = add(S.owned, ids(OUTFITS, MAJOR_OUTFITS)); save.owned();
  S.swims = add(S.swims, ids(SWIMSUITS)); store('swimsuitsSeen', S.swims);
  S.nights = add(S.nights || [], ids(L('NIGHTWEAR'), L('AOI_VAL'))); store('nights', S.nights);
  S.rinOwned = add(S.rinOwned, ids(L('RIN_WEAR'), L('RIN_MAJOR'))); store('rinOwned', S.rinOwned);
  S.rinNights = add(S.rinNights, ids(L('RIN_WEAR'))); store('rinNights', S.rinNights);
  S.mioOwned = add(S.mioOwned, ids(L('MIO_SWIMSUITS'), L('MIO_NIGHTWEAR'), L('MIO_VAL'), L('MIO_MAJOR'))); store('mioOwned', S.mioOwned);
  S.beachSeen = true; store('beachSeen', true); S.rinBeachSeen = true; store('rinBeachSeen', true); S.mioBeachSeen = true; store('mioBeachSeen', true);
  GIFTS.forEach(g => { S.giftInv[g.id] = Math.max(S.giftInv[g.id] || 0, 3); }); store('giftInv', S.giftInv);
  store('giftsPulled', GIFTS.map(g => g.id));
  OUTFITS.forEach(o => { if (!S.hintsGiven.includes(o.id)) S.hintsGiven.push(o.id); }); store('outfitHints', S.hintsGiven);
  Object.keys(BANNER_POLAROIDS).forEach(k => { polaOf(k).have = [...Array(polaNeed(k)).keys()]; }); polaSave();
  pendingTiers = [];
  devRefresh('Dev mode: everything unlocked');
};
$('devTiers').onclick = (e) => {
  const b = e.target.closest('[data-dev-tier]'); if (!b) return;
  const t = +b.dataset.devTier; S.bond[S.tutor] = BOND_TIERS[t].at; save.bond(); pendingTiers = [];
  devRefresh(`Bond set to Lv ${t} · ${BOND_TIERS[t].name}`);
};
$('devYen').onclick = () => { addYen(10000); devRefresh(); };
$('devStreak').onclick = () => {
  const today = dayNum(dateStr());
  for (let k = 0; k < 7; k++) { const d = new Date((today - k) * 864e5); const s2 = d.toISOString().slice(0, 10); if (!S.days.includes(s2)) S.days.push(s2); }
  S.days.sort(); store('checkinDays', S.days); S.bestStreak = Math.max(S.bestStreak, streakNow()); store('bestStreak', S.bestStreak);
  devRefresh(`Streak: ${streakNow()} days`);
};
const devPlay = (fn) => { closeModals(); stopSpeech(); hideChoices(); fn(); };
$('devLevel').onclick = () => devPlay(() => { pendingTiers.push(Math.max(1, tierOf())); playLevelUp(() => offerStudy()); });
$('devBeach').onclick = () => devPlay(() => beachEpisode(() => offerStudy(), { pull: true })); // owner Dec 19: Rin/Momo pull too
$('devGacha').onclick = () => devPlay(() => { S.beachSeen = true; store('beachSeen', true); addYen(GACHA_PRICE); shopPull(); });
$('devScene5').onclick = () => devPlay(() => playStoryScene(5, () => offerStudy()));
$('devScene6').onclick = () => devPlay(() => playStoryScene(6, () => offerStudy()));

// ---------------------------------------------------------------- dialogue input
$('dlg').onclick = (e) => { if (e.target.closest('#chatForm')) return; advance(); };
$('dlg').onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target === $('dlg')) { e.preventDefault(); advance(); } };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const hadModal = !!document.querySelector('.modal:not(.hidden), .drawer:not(.hidden)') || !$('lightbox').classList.contains('hidden');
    closeModals(); $('lightbox').classList.add('hidden');
    if (hadModal) return e.stopImmediatePropagation(); // Esc closes the sheet only; don't also park the choice menu (tidy.js)
  }
  const typingField = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  // answer keys: A-D match the choice tag, 1-9 pick by position
  if (!typingField && !e.ctrlKey && !e.metaKey && !e.altKey && !$('choices').classList.contains('hidden') && $('lightbox').classList.contains('hidden') && $('levelUp').classList.contains('hidden') && !document.querySelector('.modal:not(.hidden), .drawer:not(.hidden)')) {
    // keep struck choices in the list so positions match what's on screen; skip the hint button
    const btns = [...$('choices').querySelectorAll('button.choice')].filter(x => x.querySelector('.tag')?.textContent !== '?');
    const k = e.key.toUpperCase(), b = /^[1-9]$/.test(k) ? btns[k - 1] : btns.find(x => x.querySelector('.tag')?.textContent === k);
    if (b) { e.preventDefault(); if (!b.disabled && !e.repeat) b.click(); return; }
  }
  const onBtn = /^(BUTTON|A|SELECT|SUMMARY)$/.test(document.activeElement?.tagName || ''); // Enter/Space on a focused button must press it, not advance the line
  if (!typingField && !onBtn && !e.defaultPrevented && (e.key === ' ' || e.key === 'Enter') && $('title').classList.contains('hidden') && document.querySelector('.modal:not(.hidden), .drawer:not(.hidden)') == null && $('levelUp').classList.contains('hidden')) { e.preventDefault(); advance(); }
});
$('chatForm').onsubmit = (e) => { e.preventDefault(); const v = $('chatInput').value.trim(); if (!v) return; $('chatInput').value = ''; chat(v); };
let lastTapBond = 0;
$('charWrap').onclick = () => {
  if (S.mode === 'check' || S.mode === 'quiz' || S.mode === 'busy') { emote('heart'); return aside(pick(['Focus on the question~', "I'm right here. Answer first~", 'Later~ Question first.']), { voice: false }); }
  const resume = onNextFn;
  emote(pick(['q', 'heart', 'blush']));
  if (Date.now() - lastTapBond > 60000) { addBond(1, false); lastTapBond = Date.now(); }
  showLine(L('tap'), { expr: pick(['blush', 'laughing', 'wink']), onNext: resume || null });
};

// idle: she notices when you go quiet
let lastAct = Date.now();
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, true));
setInterval(() => {
  if (!$('title').classList.contains('hidden') || speaking) return;
  if (Date.now() - lastAct > 120000) { lastAct = Date.now(); emote('q'); if (!timerFocusing()) aside('idle'); }
}, 15000);

// ---------------------------------------------------------------- title, intro, welcome back
function showTitle() {
  const back = !!(S.name && S.introDone);
  $('titleStart').textContent = back ? `Continue as ${S.name}` : 'Start';
  $('titleNew').classList.toggle('hidden', !back);
  const t = tierOf();
  $('titleMeta').innerHTML = back ? `<span>Bond Lv ${t} · ${esc(BOND_TIERS[t].name)}</span>${streakNow() > 0 ? `<span>${streakNow()}-day streak</span>` : ''}<span>${fmtYen(S.yen)}</span>` : '<span>Sound on: she talks</span>';
  const pt = $('title').querySelector('.t-petals'); // capped at 9, built once; CSS drives the fall
  if (pt && !pt.children.length) for (let i = 0; i < 9; i++) { const s = document.createElement('i'); s.style.cssText = `--x:${(i * 11 + (i % 3) * 4 + 3)}%;--s:${8 + (i * 5) % 7}px;--t:${11 + (i * 3) % 7}s;--d:${-(i * 1.9)}s;--w:${(i % 2 ? 1 : -1) * (40 + i * 6)}px`; pt.appendChild(s); }
  $('title').classList.remove('hidden'); document.body.classList.add('on-title');
}
$('titleStart').onclick = () => startGame();
$('titleNew').onclick = () => { if ($('titleNew').dataset.armed) { try { Object.keys(localStorage).filter(k => k.startsWith('ssl_') && k !== 'ssl_voicePrefs_airy85').forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); } else { $('titleNew').dataset.armed = '1'; $('titleNew').textContent = 'Tap again to erase progress'; } };

async function startGame() {
  AUDIO.init(); AUDIO.start(); sfx('select');
  speak(''); // unlock audio inside the click
  const ci = checkIn();
  $('title').classList.add('leaving');
  if (!(S.name && S.introDone)) $('menu').inert = true; // sweep3: no clicks while the first scene loads
  await loadScene(() => { $('title').classList.add('hidden'); $('title').classList.remove('leaving'); document.body.classList.remove('on-title'); renderHud(); renderScene(); }, [spriteSrc()]);
  const back = S.name && S.introDone;
  // menu stays inert until the intro (features.js playIntro) sets introDone; store() fires ssl:store
  if (!back) { $('menu').inert = true; const w = () => { if (S.introDone) { $('menu').inert = false; removeEventListener('ssl:store', w); } }; addEventListener('ssl:store', w); }
  if (ci && back) await showDaily(ci);
  back ? welcomeBack(ci) : playIntro(); // both in features.js
}
// the plain hello for a returning player; features.js welcomeBack asks anything missing first
function greetBack(ci) {
  const p = currentPeriod();
  const lines = [{ text: pick(S.tutor === 'mio' ? MIO_GREETS[p.key][0] : S.tutor === 'rin' ? RIN_GREETS[p.key][0] : TIME_GREETS[p.key][band()]).replace(/%n/g, nm()), expr: p.key === 'latenight' ? 'wink' : pick(['smug', 'wink']) }];
  if (ci) {
    if (ci.gap > 1) lines.push({ text: pick(STREAK_LINES.broken).replace(ci.gap === 2 ? '%d days' : '%d', ci.gap === 2 ? '1 day' : ci.gap - 1).replace(/%n/g, nm()), expr: 'sad' });
    else if (ci.streak > 1) lines.push({ text: pick(STREAK_LINES.continued).replace('%d', ci.streak), expr: 'laughing' });
    if (ci.milestone) lines.push({ text: STREAK_LINES.milestone[ci.milestone.d], expr: 'blush', run: () => { shy(); heartsUp(6); } });
  }
  const L2 = S.lecture;
  lines.push({ text: L2 && !S.progress.done && L2.segments.length ? `Want to pick up “${L2.title}” where we left off? Or something new~` : 'So… what are we studying today?', expr: 'smug' });
  playScript(lines.slice(0, -1), () => { const last = lines[lines.length - 1]; showLine(last.text, { expr: last.expr }); offerStudy(); });
}

// ---------------------------------------------------------------- clock
function tickClock() { renderClock(); if (S.timeMode === 'auto') renderScene(); dayWatch(); }
setInterval(tickClock, 20000);
// midnight rollover: a game left open past midnight gets the new day's check-in (streak + login reward), missions dot and shop state
// without a reload. The login card waits until she is idle and no sheet is open. (startGame does the check-in when you start from the title.)
let seenDay = dateStr(), pendingDaily = null;
function dayWatch() {
  if (!$('title').classList.contains('hidden') || !(S.name && S.introDone)) return;
  const d = dateStr();
  if (d !== seenDay) { seenDay = d; pendingDaily = checkIn() || pendingDaily; renderHud(); renderMissionDot(); if (!$('shopModal').classList.contains('hidden')) renderShop(); }
  if (pendingDaily && S.mode === 'idle' && $('daily').classList.contains('hidden') && !document.querySelector('.modal:not(.hidden), .drawer:not(.hidden)')) { const ci = pendingDaily; pendingDaily = null; showDaily(ci); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) dayWatch(); });

// ---------------------------------------------------------------- loading screen → title
(async function boot() {
  LD.start($('loading'));
  renderHud(); renderVoiceUi(); renderClock(); renderScene(); renderSprite();
  requestAnimationFrame(idleLoop);
  let tipI = 0; $('ldTip').textContent = LOADING_TIPS[0];
  const tipTimer = setInterval(() => { tipI = (tipI + 1) % LOADING_TIPS.length; $('ldTip').textContent = LOADING_TIPS[tipI]; }, 1800);
  const set = BACKGROUNDS[S.location] || BACKGROUNDS.classroom;
  const assets = [set[sceneTime()], spriteSrc()];
  // everything else (other expressions, other times of day, pack art) warms up in idle time after the title shows
  const extra = [...Object.values(EXPRESSIONS), ...Object.values(set), outfitObj().sprite, 'portrait.webp'].filter(Boolean);
  let done = 0; const total = assets.length + 1;
  const bump = () => { done++; const pct = Math.round(100 * done / total); $('ldFill').style.width = pct + '%'; $('ldPct').textContent = pct + '%'; ldFrame('loading', pct); };
  const t0 = performance.now();
  await Promise.all([...assets.map(a => preload(a).then(bump)), (document.fonts ? document.fonts.ready : Promise.resolve()).then(bump)]);
  const rep = !!S.introDone; // returning player: skip most of the fixed loading hold
  const wait = (rep ? 300 : 1400) - (performance.now() - t0); if (wait > 0) await sleep(wait);
  $('ldFill').style.width = '100%'; $('ldPct').textContent = '100%'; ldFrame('loading', 100);
  await sleep(rep ? 120 : 450);
  clearInterval(tipTimer);
  $('loading').classList.add('gone'); setTimeout(() => { LD.stop($('loading')); $('loading').remove(); }, 800);
  showTitle();
  setTimeout(() => extra.forEach(preload), 4000);
})();

$('qAuto').classList.toggle('on', !!S.auto);

// starter pick: mark the chosen card so the CSS can step it forward (features.js owns the handler)
document.addEventListener('click', (e) => { const c = e.target.closest?.('#starter .st-card'); if (c) c.classList.add('picked'); }, true);
