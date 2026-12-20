/* Senpai Study Lounge — v19 lessons: every upload or topic becomes a saved lesson in "My Lessons",
   split into parts by how complex it is, each part ending in a Kahoot-style quiz, plus a final quiz.
   Loaded after study.js (and before story.js / tidy.js). Reuses teach.js: board, playSeg, askCheck,
   runLesson, slideBatch, DECK, deckDB, buildPractice. */
'use strict';

// ---------------------------------------------------------------- storage
// index  ssl_lessons : [{ id, title, subject, kind, created, opened, deckId, slideCount, parts:[{title,summary,from,to,status,best,points,seg}], final:{status,best,points}, done, reward }]
// content ssl_lc_<id> : { source, summary, parts:{ [k]: { segments, quiz } }, slides:{ [i]: {lines,points,check} }, flashcards, quizzes, teachBack }
const LX = { index: load('lessons', null), cur: load('lxCur', null) };
function lxSaveIndex() { store('lessons', LX.index); }
function lxContent(id) { return load('lc_' + id, null) || { parts: {}, slides: {} }; }
function lxPutContent(id, c) {
  try { localStorage.setItem('ssl_lc_' + id, JSON.stringify(c)); return true; }
  catch (e) {
    // out of space: drop the source text of the oldest lessons, then try again
    for (const l of [...LX.index].reverse()) { if (l.id === id) continue; const o = load('lc_' + l.id, null); if (o && o.source) { o.source = ''; try { localStorage.setItem('ssl_lc_' + l.id, JSON.stringify(o)); } catch (e2) {} } }
    try { localStorage.setItem('ssl_lc_' + id, JSON.stringify(c)); return true; } catch (e3) { toast('Storage is full. Delete an old lesson to make room~'); return false; }
  }
}
const lxFind = (id) => (LX.index || []).find(l => l.id === id);
function lxSetCur(c) { LX.cur = c; store('lxCur', c); }

// one deck per lesson: slides are no longer wiped when a new deck is uploaded
deckDB.put = async function (id, blobs) { try { const db = await this.open(); await new Promise((res, rej) => { const tx = db.transaction('d', 'readwrite'); tx.objectStore('d').put(blobs, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {} };
deckDB.del = async function (id) { try { const db = await this.open(); await new Promise((res) => { const tx = db.transaction('d', 'readwrite'); tx.objectStore('d').delete(id); tx.oncomplete = res; tx.onerror = res; }); } catch (e) {} };

// ---------------------------------------------------------------- migration: old library + current lesson → lessons
function lxMcFromOld(quizzes) {
  const all = [].concat((quizzes || {})['1'] || [], (quizzes || {})['2'] || [], (quizzes || {})['3'] || []).filter(validQ);
  return all.slice(0, 8).map(q => ({ type: 'mc', question: q.question, options: q.options, answerIdx: +q.answerIdx, explanation: q.explanation || '' }));
}
(function migrate() {
  if (LX.index) return;
  LX.index = [];
  const olds = [...(S.library || [])];
  if (S.lecture && S.lecture.id && !olds.some(l => l.id === S.lecture.id)) olds.unshift(S.lecture);
  for (const l of olds) {
    if (!l || !l.id || !(l.segments || []).length) continue;
    const slides = l.kind === 'slides';
    const isCur = S.lecture && S.lecture.id === l.id;
    const done = isCur ? !!S.progress.done : true;
    const n = slides ? (l.slideCount || l.segments.length) : l.segments.length;
    LX.index.push({ id: l.id, title: l.title || 'Lesson', subject: l.subject || '', kind: l.kind || 'notes', created: +String(l.id).slice(1) || Date.now(), opened: Date.now(), deckId: l.deckId || null, slideCount: slides ? n : 0,
      parts: [{ title: l.title || 'Part 1', summary: l.summary || '', from: 0, to: slides ? n - 1 : 0, status: done ? 'done' : 'doing', best: 0, points: 0, seg: isCur ? (S.progress.seg || 0) : 0 }],
      final: { status: 'new', best: 0, points: 0 }, done: false, reward: done });
    const c = { source: l.source || '', summary: l.summary || '', parts: {}, slides: {}, flashcards: l.flashcards || null, quizzes: l.quizzes || null, teachBack: l.teachBack || '' };
    if (slides) l.segments.forEach((s, i) => { if (s) c.slides[i] = { lines: s.lines, points: s.points, check: s.check }; });
    c.parts[0] = { segments: slides ? null : l.segments, quiz: lxMcFromOld(l.quizzes) };
    lxPutContent(l.id, c);
    if (isCur && !done) lxSetCur({ id: l.id, part: 0 });
  }
  lxSaveIndex();
})();

// ---------------------------------------------------------------- planning a lesson into parts (one AI call)
async function lxOutline(material, kind) {
  const isTopic = kind === 'topic';
  const mat = String(material).slice(0, 30000);
  const r = await ai(`You are planning a study lesson for a university student.
${isTopic ? `Topic: "${mat}"` : 'Their study material is below.'}
Split it into PARTS a student can finish in about 5 to 8 minutes each, in a sensible teaching order.
- A narrow topic or short material (one main idea, or under about 1,500 words): exactly 1 part.
- Broader material: 2 to 8 parts, each one coherent sub-topic. Never split in the middle of an idea.
Each part: "title" (under 40 chars, says what it covers) and "focus" (1-2 sentences: exactly what this part teaches).
Return ONLY JSON: {"title":"short lesson title","subject":"field","summary":"2 sentences on what the lesson covers","parts":[{"title":"...","focus":"..."}]}
${isTopic ? '' : `MATERIAL:\n"""\n${mat}\n"""`}`, { tier: 'quick' });
  const parts = (r.parts || []).filter(p => p && p.title).slice(0, 8).map(p => ({ title: String(p.title).slice(0, 60), summary: String(p.focus || p.summary || '').slice(0, 300) }));
  return { title: String(r.title || (isTopic ? mat : 'My notes')).slice(0, 60), subject: String(r.subject || ''), summary: String(r.summary || ''), parts: parts.length ? parts : [{ title: String(r.title || 'Lesson').slice(0, 60), summary: '' }] };
}
async function lxSlideOutline(slides, name) {
  const n = slides.length;
  const chunk = (size) => { const out = []; for (let f = 0; f < n; f += size) out.push({ title: `Slides ${f + 1}–${Math.min(n, f + size)}`, summary: '', from: f, to: Math.min(n, f + size) - 1 }); return out; };
  if (n <= 8) return { title: name, subject: '', summary: '', parts: [{ title: name, summary: '', from: 0, to: n - 1 }] };
  const hasText = slides.filter(s => s.text && s.text.length > 20).length > n / 3;
  if (!hasText) return { title: name, subject: '', summary: '', parts: chunk(6) };
  try {
    const r = await ai(`A student uploaded ${n} lecture slides ("${name}"). Split the deck into PARTS of about 4 to 8 consecutive slides, cutting where the topic changes. Every slide belongs to exactly one part, in order, starting at slide 1 and ending at slide ${n}. Give each part a title under 40 chars that says what it covers, and a 1-sentence focus.
Return ONLY JSON: {"title":"short deck title","subject":"field","summary":"2 sentences on what the deck covers","parts":[{"title":"...","focus":"...","from":1,"to":6}]}
SLIDES:
${slides.map((s, i) => `${i + 1}: ${(s.text || '(image only)').slice(0, 260)}`).join('\n')}`, { tier: 'quick' });
    let parts = (r.parts || []).map(p => ({ title: String(p.title || '').slice(0, 60), summary: String(p.focus || ''), from: (+p.from || 0) - 1, to: (+p.to || 0) - 1 })).filter(p => p.title && p.to >= p.from);
    // repair: contiguous, full coverage, sane sizes
    let next = 0; const fixed = [];
    for (const p of parts) { if (p.to < next) continue; const from = next, to = Math.min(n - 1, Math.max(p.to, from)); if (to - from > 11) { for (let f = from; f <= to; f += 8) fixed.push({ title: fixed.length && f > from ? `${p.title} (cont.)` : p.title, summary: p.summary, from: f, to: Math.min(to, f + 7) }); } else fixed.push({ ...p, from, to }); next = to + 1; if (next >= n) break; }
    if (next < n) fixed.push({ title: `Slides ${next + 1}–${n}`, summary: '', from: next, to: n - 1 });
    if (!fixed.length) throw new Error('no parts');
    return { title: String(r.title || name).slice(0, 60), subject: String(r.subject || ''), summary: String(r.summary || ''), parts: fixed };
  } catch (e) {
    if (e && e.code === 'not_granted') throw e;
    return { title: name, subject: '', summary: '', parts: chunk(6) };
  }
}

// AI unreachable (offline / not allowed yet): one tap to run the same step again
function retryChoices(fn) { showChoices([{ tag: '↻', label: 'Try again', onClick: () => { hideChoices(); fn(); } }, { tag: '←', label: 'Back', onClick: () => { hideChoices(); offerStudy(); } }]); }

// ---------------------------------------------------------------- new lessons from topics / notes
async function teachFrom(material, kind) {
  closeModals(); hideChoices(); stopSpeech();
  S.mode = 'busy';
  board.show('Planning your lesson', ''); board.busy(kind === 'topic' ? `Planning a lesson on “${String(material).slice(0, 60)}”` : 'Reading your notes…', .05);
  showLine(L('thinking'), { expr: 'thinking' });
  const creep = setInterval(() => { const i = $('boardBody').querySelector('.prog i'); if (i) i.style.width = Math.min(90, (parseFloat(i.style.width) || 5) + 4) + '%'; }, 500);
  let plan;
  try { plan = await lxOutline(material, kind); }
  catch (e) {
    clearInterval(creep);
    if (e && e.code === 'unavailable') { // review fix: off claude.ai, teach the offline lesson instead of a dead end
      const off = offlineLesson(material);
      plan = { title: off.title, subject: '', summary: '', offline: true, parts: [{ title: off.title, summary: '' }] };
    } else {
    S.mode = 'idle'; board.hide(); showLine(e && e.code === 'not_granted' ? "I need your permission to think properly~ When it asks, tap “Allow use of Claude”, then try again." : e && e.code === 'unavailable' ? "I can't reach my notes right now… check your connection and try again?" : "Ugh, my notes got all scrambled… try that again for me?", { expr: 'pout' }); return retryChoices(() => teachFrom(material, kind));
  } }
  clearInterval(creep);
  const id = 'L' + Date.now();
  const entry = { id, title: plan.title, subject: plan.subject, kind: kind === 'topic' ? 'topic' : 'notes', created: Date.now(), opened: Date.now(), deckId: null, slideCount: 0,
    parts: plan.parts.map(p => ({ title: p.title, summary: p.summary, from: 0, to: 0, status: 'new', best: 0, points: 0, seg: 0 })), final: { status: 'new', best: 0, points: 0 }, done: false, reward: false };
  LX.index.unshift(entry); lxSaveIndex();
  lxPutContent(id, { source: kind === 'topic' ? '' : String(material).slice(0, 30000), topic: kind === 'topic' ? String(material).slice(0, 200) : '', summary: plan.summary, parts: {}, slides: {}, offline: !!plan.offline });
  lxAnnounce(entry);
}

// ---------------------------------------------------------------- new lessons from slides
async function startDeck(slides, name) {
  const id = 'D' + Date.now();
  DECK = { id, slides: slides.map(s => ({ ...s, url: URL.createObjectURL(s.blob) })), batches: {} };
  deckDB.put(id, slides.map(s => ({ blob: s.blob, text: s.text })));
  S.stats.slides++; save.stats();
  board.show(name, `${slides.length} slides`); board.slide(DECK.slides[0].url);
  showLine(`${slides.length} slides. Let me look through them and plan how to teach this~`, { expr: 'thinking' });
  let plan;
  try { plan = await lxSlideOutline(slides, name); }
  catch (e) { S.mode = 'idle'; showLine("I need your permission to read these~ Tap “Allow use of Claude” when it asks, then upload again.", { expr: 'pout' }); return offerStudy(); }
  const entry = { id, title: plan.title, subject: plan.subject, kind: 'slides', created: Date.now(), opened: Date.now(), deckId: id, slideCount: slides.length,
    parts: plan.parts.map(p => ({ title: p.title, summary: p.summary, from: p.from, to: p.to, status: 'new', best: 0, points: 0, seg: p.from })), final: { status: 'new', best: 0, points: 0 }, done: false, reward: false };
  LX.index.unshift(entry); lxSaveIndex();
  lxPutContent(id, { source: slides.map((s, i) => `Slide ${i + 1}: ${s.text}`).join('\n').slice(0, 20000), summary: plan.summary, parts: {}, slides: {} });
  lxAnnounce(entry);
}

function lxAnnounce(entry) {
  S.mode = 'idle';
  const n = entry.parts.length;
  board.show(entry.title, n === 1 ? '1 part' : `${n} parts`);
  board.points(entry.parts.map((p, k) => `${k + 1}. ${p.title}`), n > 1 ? 'Each part ends with a quick quiz~' : 'A quick quiz at the end~'); board.reveal(99);
  hop(); emote('sparkle'); sfx('chime');
  const say = n === 1 ? `Okay, “${entry.title}”. Short and sweet, one part, then I quiz you~` : `“${entry.title}”. I split it into ${n} parts so it's easier to swallow. One at a time, and a quiz after each~`;
  showLine(say, { expr: 'smug' });
  showChoices([
    { tag: '▶', label: `Start part 1: ${entry.parts[0].title}`, onClick: () => { hideChoices(); startPart(entry.id, 0); } },
    { tag: '❐', label: 'See the lesson plan', onClick: () => { hideChoices(); openLessons(entry.id); } }
  ]);
}

// ---------------------------------------------------------------- building a part (cached)
const lxPartPrompt = (entry, c, k) => {
  const p = entry.parts[k];
  const plan = entry.parts.map((q, j) => `${j + 1}. ${q.title}${q.summary ? ` (${q.summary})` : ''}`).join('\n');
  return `${personaText()}

TASK: Teach one part of a lesson. The lesson "${entry.title}" is split into ${entry.parts.length} part(s):
${plan}
Teach ONLY part ${k + 1}: "${p.title}". ${p.summary}${entry.parts.length > 1 ? ' Assume the earlier parts were already taught (a one-line callback is fine); do not teach later parts.' : ''}
${c.topic ? `The student asked to learn: "${c.topic}". Teach it the way a top university tutor would.` : 'Do NOT read the material back or paraphrase it line by line. Explain the why and the how, use analogies and concrete examples, connect the ideas, fill in what the notes assume, flag common mistakes and what exams like to test.'}
Structure: 3 to 6 segments that build on each other, one idea per segment, ending with a short recap of this part. Also give "recap": exactly 3 key points of this part, each one short sentence under 80 chars.
Each segment has: "heading" (whiteboard title, under 40 chars), "points" (2-4 things she writes on the whiteboard: terms, formulas, arrows, each under 60 chars), "lines" (2-4 spoken lines, each {"text","expr"}), optional "note" (one exam tip under 90 chars, or omit).
Add a "check" question after about every second segment (at least 1): multiple choice that tests understanding, not trivia. Other segments have "check": null.
Predict first: give the 1st segment and about every third segment after it a "predict" question the student answers BEFORE she explains (multiple choice, makes them guess something the segment then explains; the explanation field says why the answer is right). Other segments have "predict": null.
If the part involves problems, calculations or procedures, make one segment a fully worked example (every step on the whiteboard points), and give the next segment a check that is a near-identical problem for the student to solve.
${LINE_RULES}
Return ONLY JSON: {"segments":[{"heading":"...","points":["..."],"note":"...","lines":[{"text":"...","expr":"explaining"}],"check":${MCQ_SHAPE},"predict":${MCQ_SHAPE}}]${',"recap":["key point 1","key point 2","key point 3"]'}${k === entry.parts.length - 1 ? ',"teachBack":"one question asking the student to explain the key idea of the whole lesson in their own words"' : ''}}
${c.source ? `\nSTUDENT MATERIAL:\n"""\n${c.source.slice(0, 30000)}\n"""` : ''}`;
};
async function lxBuildPart(entry, c, k) {
  if (c.offline) { const off = offlineLesson(c.source || c.topic || entry.title); return { segments: off.segments }; }
  const r = await ai(lxPartPrompt(entry, c, k), { tier: 'default' });
  const norm = normalizeLesson(r, entry.kind);
  if (r.teachBack) c.teachBack = String(r.teachBack);
  const recap = (Array.isArray(r.recap) ? r.recap : []).map(x => String(x).trim().slice(0, 100)).filter(Boolean).slice(0, 3);
  return { segments: norm.segments, recap };
}

// ---------------------------------------------------------------- quiz questions: multiple choice, true/false, type the answer
const QZ_SHAPE = `{"questions":[{"type":"mc","question":"...","options":["...","...","...","..."],"answerIdx":0,"explanation":"..."},{"type":"tf","question":"a statement","answer":true,"explanation":"..."},{"type":"type","question":"...","answer":"one word, number or short term","accept":["other correct spellings"],"explanation":"..."}]}`;
function normQuiz(list) {
  return (list || []).map(q => {
    if (!q || !q.question) return null;
    const t = q.type === 'tf' || q.type === 'type' ? q.type : 'mc';
    if (t === 'tf') { const ans = q.answer === true || q.answer === 'true' || q.answer === 'True' || +q.answerIdx === 0 && q.answer === undefined; return { type: 'tf', question: String(q.question), options: ['True', 'False'], answerIdx: ans ? 0 : 1, explanation: String(q.explanation || '') }; }
    if (t === 'type') { const a = String(q.answer || '').trim(); if (!a || a.length > 40) return null; return { type: 'type', question: String(q.question), answer: a, accept: (q.accept || []).map(String).slice(0, 6), explanation: String(q.explanation || '') }; }
    if (!validQ(q)) return null;
    return { type: 'mc', question: String(q.question), options: q.options.map(String).slice(0, 4), answerIdx: Math.min(+q.answerIdx, 3), explanation: String(q.explanation || '') };
  }).filter(Boolean).filter(q => q.type !== 'mc' || q.answerIdx < q.options.length);
}
async function lxBuildQuiz(entry, c, k, taught) {
  const p = entry.parts[k];
  const r = await ai(`Write a Kahoot-style quiz for part ${k + 1} ("${p.title}") of the lesson "${entry.title}".
6 to 8 questions that test real understanding of what was taught in this part (not trivia, not page numbers).
Mix: mostly multiple choice ("mc": 4 options, exactly one correct, plausible distractors of similar length), 1 or 2 true/false ("tf": a clear statement that is definitely true or definitely false), and at most 1 "type" question whose answer is a single word, number or short term (give "answer" and up to 4 "accept" alternatives such as abbreviations or spellings).
Each question has an "explanation": ONE short sentence (under 130 chars) that says why the right answer is right, in ${explainVoice()}. Every fact must be correct. Questions under 140 characters, options under 70.
Return ONLY JSON: ${QZ_SHAPE}
WHAT WAS TAUGHT:
"""
${String(taught).slice(0, 12000)}
"""`, { tier: 'quick' });
  return normQuiz(r.questions);
}
function segText(segs) { return (segs || []).filter(Boolean).map(s => `${s.heading || ''}: ${(s.points || []).join('; ')}. ${(s.lines || []).map(l => l.text).join(' ')}`).join('\n'); }

// ---------------------------------------------------------------- running a part
const PART = { id: null, k: 0, quizP: null };
function lxLecture(entry, c, k) {
  // the object teach.js / study.js expect in S.lecture
  const base = { v: 2, id: entry.id, title: entry.title, subject: entry.subject, summary: c.summary || '', teachBack: c.teachBack || '', quizzes: c.quizzes || null, flashcards: c.flashcards || null, source: c.source || '', summaries: [] };
  if (entry.kind === 'slides') { const segs = []; for (const i in c.slides) segs[i] = { heading: `Slide ${+i + 1}`, points: c.slides[i].points || [], lines: c.slides[i].lines || [], check: c.slides[i].check || null, slide: +i }; return { ...base, kind: 'slides', deckId: entry.deckId, slideCount: entry.slideCount, segments: segs }; }
  return { ...base, kind: entry.kind, segments: ((c.parts[k] || {}).segments) || [] };
}
async function startPart(id, k, { fresh = false } = {}) {
  const entry = lxFind(id); if (!entry) return offerStudy();
  closeModals(); hideChoices(); stopSpeech();
  const c = lxContent(id), p = entry.parts[k];
  entry.opened = Date.now(); if (p.status === 'new') p.status = 'doing'; lxSaveIndex();
  lxSetCur({ id, part: k }); PART.id = id; PART.k = k; PART.quizP = null;
  sessReset();
  const resumeAt = fresh || p.status === 'done' ? null : p.seg;
  if (entry.kind === 'slides') {
    S.lecture = lxLecture(entry, c, k); S.progress = { seg: resumeAt != null ? Math.max(p.from, Math.min(p.to, resumeAt)) : p.from };
    save.lesson();
    if (!DECK || DECK.id !== entry.deckId) { if (!(await restoreDeck())) { S.mode = 'idle'; showLine("I can't find those slides anymore… upload the deck again for me?", { expr: 'sad' }); return offerStudy(); } }
    lxPartQuiz(entry, k); // written in the background from the slide text
    lxIntro(entry, k, () => runSlides(S.progress.seg));
    return;
  }
  // topic / notes: build this part once, then cache it
  if (!(c.parts[k] && (c.parts[k].segments || []).length)) {
    S.mode = 'busy';
    board.show(`Part ${k + 1}: ${p.title}`, ''); board.busy(`Getting part ${k + 1} ready…`, .08);
    showLine(pick(['Give me a moment, I want to explain this one properly~', 'Hang on, planning how to make this click for you…', 'One sec. Writing this part just for you~']), { expr: 'thinking' });
    const creep = setInterval(() => { const i = $('boardBody').querySelector('.prog i'); if (i) i.style.width = Math.min(92, (parseFloat(i.style.width) || 8) + 3) + '%'; }, 500);
    try { const built = await lxBuildPart(entry, c, k); c.parts[k] = { ...(c.parts[k] || {}), segments: built.segments, recap: built.recap || [] }; lxPutContent(id, c); }
    catch (e) { clearInterval(creep); S.mode = 'idle'; showLine(e && e.code === 'not_granted' ? "I need your permission to think properly~ Tap “Allow use of Claude”, then try again." : "Ugh, I lost my notes for that part… try again for me?", { expr: 'pout' }); return retryChoices(() => startPart(id, k)); }
    clearInterval(creep);
  }
  S.lecture = lxLecture(entry, c, k);
  const segN = S.lecture.segments.length;
  S.progress = { seg: resumeAt != null ? Math.min(resumeAt, Math.max(0, segN - 1)) : 0 };
  save.lesson();
  lxPartQuiz(entry, k);
  lxIntro(entry, k, () => runLesson(S.progress.seg));
}
function lxIntro(entry, k, go) {
  const p = entry.parts[k], n = entry.parts.length;
  S.mode = 'idle';
  board.show(n > 1 ? `Part ${k + 1} of ${n}` : entry.title, '');
  board.text(`<div class="lx-cover"><small>${esc(entry.title)}</small><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}<div class="lx-cover-steps"><span>Learn</span><i></i><span>Quick checks</span><i></i><span>Quiz</span></div></div>`);
  const resumed = S.progress.seg > (entry.kind === 'slides' ? p.from : 0);
  const say = resumed ? pick([`Back to “${p.title}”. Picking up right where we stopped~`, `Okay, where were we… “${p.title}”. Let's go.`]) : n > 1 ? pick([`Part ${k + 1}: ${p.title}. Eyes on the board~`, `Part ${k + 1}. ${p.title}. Stay close and keep up~`]) : pick([`${p.title}. Eyes on the board~`, `Okay, ${p.title}. I made this one just for you~`]);
  hop();
  showLine(say, { expr: 'smug', onNext: () => { S.mode = 'lesson'; go(); } });
}
// hooks the lesson loop in teach.js calls: is this a part of a saved lesson, and where does it end?
function lxInPart() { return !!(PART.id && S.lecture && S.lecture.id === PART.id); }
// slides parts stop at the end of their range (runSlides)
function lxSlidePartOver(i) {
  if (!lxInPart()) return false;
  const entry = lxFind(PART.id), p = entry && entry.parts[PART.k];
  return !!(p && entry.kind === 'slides' && i > p.to);
}
// the per-part dots in the top pill (lessonDots); returns false when this isn't a part, so the plain dots show
function lxPartDots(i) {
  const entry = PART.id && lxFind(PART.id);
  if (!entry || !S.lecture || S.lecture.id !== entry.id) return false;
  const p = entry.parts[PART.k];
  $('lessonPill').classList.remove('hidden');
  $('lpTitle').textContent = entry.parts.length > 1 ? `${entry.title} · Part ${PART.k + 1}/${entry.parts.length}` : entry.title;
  const from = entry.kind === 'slides' ? p.from : 0, n = entry.kind === 'slides' ? p.to - p.from + 1 : S.lecture.segments.length, at = i - from;
  $('lpDots').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < at ? 'done' : k === at ? 'now' : ''}"></i>`).join('');
  return true;
}

// keep the part's place and the cached slide explanations in the lesson (called by save.lesson in core.js)
function lxKeepPlace() {
  const L2 = S.lecture; if (!L2 || !PART.id || L2.id !== PART.id) return;
  const entry = lxFind(PART.id); if (!entry) return;
  const p = entry.parts[PART.k];
  if (S.mode === 'lesson' || S.mode === 'check') p.seg = S.progress.seg || 0;
  const c = lxContent(entry.id);
  let changed = false;
  if (entry.kind === 'slides') (L2.segments || []).forEach((s, i) => { if (s && s.lines && s.lines.length && !c.slides[i]) { c.slides[i] = { lines: s.lines, points: s.points || [], check: s.check || null }; changed = true; } });
  if (L2.flashcards && !c.flashcards) { c.flashcards = L2.flashcards; changed = true; }
  if (L2.quizzes && !c.quizzes) { c.quizzes = L2.quizzes; changed = true; }
  if (changed) lxPutContent(entry.id, c);
  lxSaveIndex();
}

function lxPartQuiz(entry, k) {
  const c = lxContent(entry.id);
  if (c.parts[k] && (c.parts[k].quiz || []).length) { PART.quizP = Promise.resolve(c.parts[k].quiz); return; }
  if (c.offline) { PART.quizP = Promise.resolve([]); return; }
  let taught;
  if (entry.kind === 'slides') { const p = entry.parts[k]; taught = (c.source || '').split('\n').filter(l => { const m = l.match(/^Slide (\d+):/); return m && +m[1] - 1 >= p.from && +m[1] - 1 <= p.to; }).join('\n'); if (taught.replace(/Slide \d+:\s*/g, '').trim().length < 60) taught = null; }
  else taught = segText((c.parts[k] || {}).segments);
  const go = (txt) => lxBuildQuiz(entry, c, k, txt).then(q => { const c2 = lxContent(entry.id); c2.parts[k] = { ...(c2.parts[k] || {}), quiz: q }; lxPutContent(entry.id, c2); return q; });
  // image-only slides: wait until she has read them, then write the quiz from her explanations
  PART.quizP = taught ? go(taught).catch(() => []) : null;
}
async function lxQuizFor(entry, k) {
  if (PART.quizP) { const q = await PART.quizP; if (q && q.length) return q; }
  const c = lxContent(entry.id);
  if (c.parts[k] && (c.parts[k].quiz || []).length) return c.parts[k].quiz;
  if (c.offline) return [];
  let taught = entry.kind === 'slides' ? (() => { const p = entry.parts[k], out = []; for (let i = p.from; i <= p.to; i++) { const s = c.slides[i] || (S.lecture.segments || [])[i]; if (s) out.push(`Slide ${i + 1}: ${(s.points || []).join('; ')} ${(s.lines || []).map(l => l.text).join(' ')}`); } return out.join('\n'); })() : segText((c.parts[k] || {}).segments);
  try { return await lxBuildQuiz(entry, c, k, taught).then(q => { const c2 = lxContent(entry.id); c2.parts[k] = { ...(c2.parts[k] || {}), quiz: q }; lxPutContent(entry.id, c2); return q; }); } catch (e) { return []; }
}

async function finishPart() {
  const entry = lxFind(PART.id), k = PART.k; if (!entry) return offerStudy();
  const p = entry.parts[k];
  S.mode = 'busy'; lessonDots(9999);
  const checkRight = SESS.right, checkTotal = SESS.total;
  board.show(`Part ${k + 1} done`, ''); board.busy('Writing your quiz…', .4);
  showLine(pick(["That's the whole part. Now let's see what stuck~ Quiz time.", "Done with the teaching. Now prove you were listening to me~", "Okay, pencils down. Quiz time, and I'm watching~"]), { expr: 'smug' });
  const qs = await Promise.race([lxQuizFor(entry, k), new Promise(r => setTimeout(() => r([]), 60000))]);
  if (!qs.length && !checkTotal && !lxContent(entry.id).offline) { // AI failed: don't mark done or show 0/0
    S.mode = 'idle'; board.hide(); PART.quizP = null;
    showLine("I couldn't write your quiz… check your connection and try again?", { expr: 'pout' });
    return showChoices([{ tag: '↻', label: 'Try the quiz again', onClick: () => { hideChoices(); finishPart(); } }, { tag: '❐', label: 'Lesson plan', onClick: () => { hideChoices(); openLessons(entry.id); } }]);
  }
  if (!qs.length) {
    lxPartDone(entry, k, null, { checkRight, checkTotal });
    return;
  }
  const res = await kahoot(qs.slice(0, 8), { title: entry.parts.length > 1 ? `Part ${k + 1} quiz` : 'Lesson quiz', sub: p.title });
  lxPartDone(entry, k, res, { checkRight, checkTotal });
}
async function lxPartDone(entry, k, res, { checkRight, checkTotal }) {
  const p = entry.parts[k], first = p.status !== 'done', c = lxContent(entry.id);
  // AI-unavailable fallback or no questions: nothing to grade, nothing to pay
  const graded = !c.offline && !!(res || checkTotal);
  const lessonGraded = !c.offline && graded && entry.parts.every((_, j) => { const x = c.parts[j] || {}; return (x.quiz || []).length || (x.segments || []).some(s => s && s.check); });
  p.status = 'done'; p.seg = entry.kind === 'slides' ? p.from : 0;
  if (res) { p.best = Math.max(p.best || 0, res.pct); p.points = Math.max(p.points || 0, res.points); }
  if (first && graded) { addYen(150); addBond(6); }
  const allDone = entry.parts.every(x => x.status === 'done');
  const lessonFirst = allDone && !entry.reward;
  if (lessonFirst && lessonGraded) { entry.reward = true; S.stats.lessons++; save.stats(); addYen(200); addBond(10); }
  lxSaveIndex();
  if (k + 1 < entry.parts.length) lxSetCur({ id: entry.id, part: k + 1 }); else lxSetCur({ id: entry.id, part: -1 });
  S.progress = { seg: 0, done: true }; save.lessonOnly();
  const cry = res && typeof crystalAward === 'function' ? crystalAward({ id: entry.id + ':' + k, pct: res.pct, total: res.total, first }) : null;
  const rows = res
    ? [['Score', res.points.toLocaleString('en-US')], ['Accuracy', `${res.right} / ${res.total} (${Math.round(res.pct)}%)`], ['Best streak', `${res.bestStreak}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]]
    : [['Check questions', `${checkRight} / ${checkTotal}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]];
  if (res) {
    const say = res.pct >= 99 ? L('perfect') : res.pct >= 60 ? pick([`${res.right} out of ${res.total}. Not bad at all~`, `${res.right} of ${res.total}. You were actually listening to me~`]) : `${res.right} out of ${res.total}… we'll go over it again. Together~`;
    if (res.pct >= 99) { hop(); emote('party'); heartsUp(6); }
    showLine(say, { expr: res.pct >= 99 ? 'laughing' : res.pct >= 60 ? 'wink' : 'pout' });
  }
  if (cry) rows.push(cry);
  await showResults({ kicker: entry.parts.length > 1 ? `Part ${k + 1} of ${entry.parts.length} complete` : 'Lesson complete', title: p.title, grade: graded ? gradeOf(res ? res.pct / 100 : checkRight / checkTotal) : '—', rows });
  // 3 key points from the same AI call that wrote the part (older cached parts: first segment headings)
  const cp = c.parts[k] || {}, pts = (cp.recap && cp.recap.length ? cp.recap : entry.kind === 'slides' ? [] : (cp.segments || []).map(x => x && x.heading).filter(Boolean).slice(0, 3));
  if (pts.length) { board.show('Key points', ''); board.points(pts); board.reveal(99); await new Promise(r => showLine(pick(['Three things to keep. If you remember only these, you still win~', 'The short version. Remember these three, okay?']), { expr: 'explaining', onNext: r })); board.hide(); }
  afterReward(() => lxAfterPart(entry, k, allDone, lessonFirst));
}
function lxAfterPart(entry, k, allDone, lessonFirst) {
  S.mode = 'idle';
  lessonDots(9999);
  const items = [];
  if (k + 1 < entry.parts.length) {
    const nx = entry.parts[k + 1];
    showLine(pick([`Next up: ${nx.title}. Keep going while it's fresh~`, `Ready for part ${k + 2}? I'll go easy on you. Maybe~`]), { expr: 'smug' });
    items.push({ tag: '▶', label: `Part ${k + 2}: ${nx.title}`, onClick: () => { hideChoices(); startPart(entry.id, k + 1); } });
  } else if (allDone && entry.parts.length > 1) {
    showLine(lessonFirst ? `That's every part of “${entry.title}”. One more thing: the final quiz, everything mixed~` : 'All parts done. Want the final quiz?', { expr: 'impressed' });
    items.push({ tag: '★', label: 'Final quiz (all parts)', onClick: () => { hideChoices(); startFinal(entry.id); } });
  } else showLine(L('lessonDone'), { expr: 'impressed' });
  items.push({ tag: '↺', label: `Replay part ${k + 1}`, onClick: () => { hideChoices(); startPart(entry.id, k, { fresh: true }); } });
  items.push({ tag: '❐', label: 'Lesson plan', onClick: () => { hideChoices(); openLessons(entry.id); } });
  if (reviewDue().length) items.push({ tag: '↺', label: `Review my mistakes (${reviewDue().length} due)`, onClick: () => { hideChoices(); startReview(); } });
  showChoices(items);
}
async function startFinal(id) {
  const entry = lxFind(id); if (!entry) return;
  closeModals(); hideChoices(); stopSpeech();
  const c = lxContent(id);
  const pools = entry.parts.map((_, k) => ((c.parts[k] || {}).quiz || []).slice().sort(() => Math.random() - .5));
  const per = Math.max(2, Math.ceil(12 / Math.max(1, pools.length)));
  let qs = []; pools.forEach(pl => qs.push(...pl.slice(0, per)));
  qs = qs.sort(() => Math.random() - .5).slice(0, 12);
  if (!qs.length) { showLine("I don't have questions for this one yet~ Play the parts first.", { expr: 'pout' }); return openLessons(id); }
  sessReset(); lxSetCur({ id, part: -1 }); PART.id = null;
  $('lpTitle').textContent = `${entry.title} · Final quiz`; $('lpDots').innerHTML = ''; $('lessonPill').classList.remove('hidden');
  showLine(pick(["Final quiz. Everything we covered, all mixed up. Show me what you've got~", "The big one. Every part, no mercy. Ready~?"]), { expr: 'smug' });
  const res = await kahoot(qs, { title: 'Final quiz', sub: entry.title });
  const first = entry.final.status !== 'done';
  entry.final.status = 'done'; entry.final.best = Math.max(entry.final.best || 0, res.pct); entry.final.points = Math.max(entry.final.points || 0, res.points);
  if (res.pct >= 80) entry.done = true;
  if (first) { addYen(250); addBond(8); }
  lxSaveIndex();
  showLine(res.pct >= 99 ? L('perfect') : res.pct >= 80 ? "You actually know this now. I'm a little proud of you~" : `${res.right} out of ${res.total}. Replay the parts that tripped you up, then come back to me~`, { expr: res.pct >= 80 ? 'laughing' : 'pout' });
  if (res.pct >= 99) { hop(); emote('party'); heartsUp(8); }
  await showResults({ kicker: 'Final quiz', title: entry.title, grade: gradeOf(res.pct / 100), rows: [...(() => { const c = typeof crystalAward === 'function' ? crystalAward({ id: entry.id + ':final', pct: res.pct, total: res.total, first }) : null; return c ? [c] : []; })(), ['Score', res.points.toLocaleString('en-US')], ['Accuracy', `${res.right} / ${res.total} (${Math.round(res.pct)}%)`], ['Best streak', `${res.bestStreak}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]] });
  afterReward(() => openLessons(id));
}

// ---------------------------------------------------------------- the Kahoot-style quiz
const KQ_SHAPES = [
  { c: 'red', svg: '<svg viewBox="0 0 24 24"><path d="M12 3 22 20H2z"/></svg>' },
  { c: 'blue', svg: '<svg viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12z"/></svg>' },
  { c: 'gold', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>' },
  { c: 'green', svg: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>' }
];
const kqTime = (q) => q.type === 'tf' ? 12 : q.type === 'type' ? 35 : 20;
function kqNorm(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.+\-/ ]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function kqTypedOk(q, v) {
  const got = kqNorm(v); if (!got) return false;
  return [q.answer, ...(q.accept || [])].some(a => { const want = kqNorm(a); if (!want) return false; if (got === want) return true; const gn = parseFloat(got), wn = parseFloat(want); if (!isNaN(gn) && !isNaN(wn) && /^[-\d.]+$/.test(want)) return Math.abs(gn - wn) < 1e-9; return want.length >= 5 && lev(got, want) <= (want.length >= 9 ? 2 : 1); });
}
function kahoot(qs, { title, sub }) {
  return new Promise(resolve => {
    S.mode = 'quiz';
    const st = { i: 0, points: 0, right: 0, streak: 0, bestStreak: 0 };
    let timer = null, t0 = 0, limit = 20, answered = false;
    const body = () => $('boardBody');
    function header() { board.show(title, `${st.i + 1} / ${qs.length}`); }
    function ask() {
      if (st.i >= qs.length) return end();
      const q = qs[st.i]; answered = false; limit = kqTime(q);
      header(); hideChoices();
      const typeLabel = q.type === 'tf' ? 'True or false' : q.type === 'type' ? 'Type the answer' : 'Multiple choice';
      let answers = '';
      if (q.type === 'type') answers = `<form class="kq-type" autocomplete="off"><input type="text" maxlength="60" placeholder="Type your answer…" aria-label="Your answer"><button type="submit" class="btn-primary">Answer</button></form>`;
      else {
        const order = q.options.map((_, k) => k); if (q.type === 'mc') order.sort(() => Math.random() - .5);
        q._order = order;
        answers = `<div class="kq-tiles ${q.type === 'tf' ? 'two' : ''}">${order.map((k, n) => { const sh = q.type === 'tf' ? KQ_SHAPES[n === 0 ? 1 : 0] : KQ_SHAPES[n]; return `<button type="button" class="kq-tile ${sh.c}" data-k="${k}" style="animation-delay:${.05 * n}s">${sh.svg}<span>${esc(q.options[k])}</span></button>`; }).join('')}</div>`;
      }
      body().innerHTML = `<div class="kq"><div class="kq-top"><span class="kq-kind">${typeLabel}</span><span class="kq-pts">${st.points.toLocaleString('en-US')} pts${st.streak > 1 ? ` · <b>🔥 ${st.streak}</b>` : ''}</span></div>
        <div class="kq-q">${esc(q.question)}</div><div class="kq-bar"><i></i></div>${answers}<div class="kq-flash" aria-live="polite"></div></div>`;
      showLine(q.question, { expr: 'smug', speakIt: true });
      sfx('whoosh');
      const tiles = body().querySelectorAll('.kq-tile');
      tiles.forEach(b => b.onclick = () => pickAns(q, +b.dataset.k, b));
      const form = body().querySelector('.kq-type');
      if (form) { const inp = form.querySelector('input'); setTimeout(() => inp.focus(), 60); form.onsubmit = (e) => { e.preventDefault(); if (inp.value.trim()) pickAns(q, inp.value, null); }; }
      t0 = performance.now(); tick();
    }
    function tick() {
      cancelAnimationFrame(timer);
      const bar = body().querySelector('.kq-bar i');
      const step = () => {
        if (answered) return;
        const left = 1 - (performance.now() - t0) / (limit * 1000);
        if (bar) { bar.style.transform = `scaleX(${Math.max(0, left)})`; bar.classList.toggle('low', left < .25); }
        if (left <= 0) return pickAns(qs[st.i], null, null, true);
        timer = requestAnimationFrame(step);
      };
      timer = requestAnimationFrame(step);
    }
    function pickAns(q, val, btn, timeout = false) {
      if (answered) return; answered = true; cancelAnimationFrame(timer);
      const el = (performance.now() - t0) / 1000;
      let ok = false;
      if (timeout) ok = false;
      else if (q.type === 'type') ok = kqTypedOk(q, val);
      else ok = val === +q.answerIdx;
      // tiles: dim the rest, mark right and wrong
      body().querySelectorAll('.kq-tile').forEach(t => { t.disabled = true; const k = +t.dataset.k; if (k === +q.answerIdx) t.classList.add('right'); else if (t === btn) t.classList.add('wrong'); else t.classList.add('dim'); });
      const inp = body().querySelector('.kq-type input'); if (inp) { inp.disabled = true; body().querySelector('.kq-type button').disabled = true; }
      let gain = 0;
      if (ok) {
        st.right++; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak);
        gain = Math.round(1000 * (1 - Math.min(1, el / limit) / 2)) + Math.min(500, (st.streak - 1) * 100);
        st.points += gain;
        addYen(qPay(q, 60 + Math.round(40 * (1 - Math.min(1, el / limit))))); addBond(2); addXp(6); // replays pay a quarter (data.js qPay)
      } else { st.streak = 0; if (q.type !== 'type') noteMistake(q); }
      S.stats.answered++; if (ok) S.stats.correct++; save.stats();
      SESS.total++; if (ok) SESS.right++; if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      sfx(ok ? 'correct' : 'wrong');
      const fl = body().querySelector('.kq-flash');
      const ansText = q.type === 'type' ? q.answer : q.options[+q.answerIdx];
      fl.innerHTML = ok ? `<b>Correct!</b><span>+${gain.toLocaleString('en-US')}${st.streak > 1 ? ` · streak ${st.streak}` : ''}</span>` : `<b>${timeout ? "Time's up!" : 'Not quite'}</b><span>Answer: ${esc(ansText)}</span>`;
      fl.className = 'kq-flash on ' + (ok ? 'good' : 'bad');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => fl.classList.remove('on'), 1700); // no keyframes under reduced motion: hide it ourselves
      const pts = body().querySelector('.kq-pts'); if (pts) pts.innerHTML = `${st.points.toLocaleString('en-US')} pts${st.streak > 1 ? ` · <b>🔥 ${st.streak}</b>` : ''}`;
      st.i++;
      if (ok) { hop(); emote(pick(['sparkle', 'heart'])); showLine(st.streak >= 3 ? pick([`${st.streak} in a row… okay, now you're showing off~`, `Streak of ${st.streak}. Keep that up and I might reward you~`]) : L('correct'), { expr: pick(['impressed', 'laughing', 'wink']), onNext: ask }); }
      else { emote('sweat'); showLine(`${timeout ? "Too slow~ " : ''}${whyOf(q) || L('wrong')}`, { expr: timeout ? 'pout' : 'explaining', onNext: ask }); }
    }
    function end() {
      cancelAnimationFrame(timer);
      const pct = qs.length ? 100 * st.right / qs.length : 0;
      if (pct >= 99) { addYen(qPay('perfect|' + qs.map(x => x.question).join('|'), 250)); addBond(8); }
      board.show(title, 'Done'); board.text(`<div class="kq-end"><small>${esc(sub || '')}</small><b>${st.points.toLocaleString('en-US')}</b><span>points</span><em>${st.right} / ${qs.length} correct · best streak ${st.bestStreak}</em></div>`);
      S.mode = 'idle';
      resolve({ points: st.points, right: st.right, total: qs.length, pct, bestStreak: st.bestStreak });
    }
    ask();
  });
}

// ---------------------------------------------------------------- My Lessons folder + lesson screen
let lxView = null, lxDelArm = null;
function openLessons(id = null) {
  stopSpeech(); hideChoices();
  lxView = id; lxDelArm = null; renderLessons(); openModal('lxModal');
  if (!id) aside(pick(["All our lessons together~ I remember every one.", "Pick one. I'll teach it again as many times as you want~"]), { voice: false });
}
const KIND_ICON = { slides: '▭', notes: '▤', topic: '✎' };
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString(); };
function lessonStats(l) { const done = l.parts.filter(p => p.status === 'done').length, scored = l.parts.filter(p => p.best > 0); return { done, total: l.parts.length, avg: scored.length ? Math.round(scored.reduce((a, p) => a + p.best, 0) / scored.length) : null }; }
function renderLessons() {
  const box = $('lxBody'), head = $('lxTitle');
  const list = (LX.index || []).slice().sort((a, b) => (b.opened || 0) - (a.opened || 0));
  if (!lxView) {
    head.textContent = 'My Lessons';
    $('lxBack').classList.add('hidden');
    if (!list.length) { box.innerHTML = `<div class="lx-empty"><b>No lessons yet</b><p class="muted">Start from whatever you have. Every lesson gets saved here so you can come back to it.</p><div class="lx-start"><button type="button" class="btn-primary sm" data-lx-new="topic">Teach me a topic</button><button type="button" class="btn sm" data-lx-new="notes">Teach me my notes</button><button type="button" class="btn sm" data-lx-new="slides">Go through my slides</button></div></div>`; return; }
    box.innerHTML = `<div class="lx-grid"><button type="button" class="lx-card lx-new" data-lx-new><span class="lx-plus">+</span><b>New lesson</b><small>Topic, notes or slides</small></button>${list.map(l => {
      const s = lessonStats(l), pct = Math.round(100 * s.done / s.total);
      return `<button type="button" class="lx-card" data-lx-open="${esc(l.id)}"><span class="lx-kind k-${esc(l.kind)}">${KIND_ICON[l.kind] || '✎'}</span>${l.done ? '<span class="lx-badge">✓ Mastered</span>' : ''}<b>${esc(l.title)}</b><small>${esc(l.subject || (l.kind === 'slides' ? `${l.slideCount} slides` : l.kind === 'topic' ? 'Topic' : 'Notes'))} · ${ago(l.opened || l.created)}</small><span class="lx-prog"><i style="width:${pct}%"></i></span><span class="lx-meta">${s.done}/${s.total} part${s.total > 1 ? 's' : ''}${s.avg != null ? ` · best ${s.avg}%` : ''}</span></button>`;
    }).join('')}</div>`;
    return;
  }
  const l = lxFind(lxView); if (!l) { lxView = null; return renderLessons(); }
  const c = lxContent(l.id), s = lessonStats(l);
  head.textContent = l.title; $('lxBack').classList.remove('hidden');
  const nextIdx = l.parts.findIndex(p => p.status !== 'done');
  const rows = l.parts.map((p, k) => {
    const locked = k > 0 && l.parts[k - 1].status !== 'done' && p.status === 'new';
    const st = p.status === 'done' ? `<span class="lx-st done">✓ Done</span>` : p.status === 'doing' ? `<span class="lx-st doing">In progress</span>` : locked ? `<span class="lx-st lock">🔒 Locked</span>` : `<span class="lx-st new">Not started</span>`;
    const btn = locked ? '' : `<button type="button" class="${p.status === 'done' ? 'btn sm' : 'btn-primary sm'}" data-lx-part="${k}">${p.status === 'done' ? 'Replay' : p.status === 'doing' ? 'Continue' : 'Start'}</button>`;
    const range = l.kind === 'slides' ? `<small class="muted">Slides ${p.from + 1}–${p.to + 1}</small>` : '';
    return `<li class="lx-part ${locked ? 'locked' : ''} ${k === nextIdx ? 'next' : ''}"><span class="lx-num">${k + 1}</span><div class="lx-pt"><b>${esc(p.title)}</b>${range}${p.summary ? `<small>${esc(p.summary)}</small>` : ''}</div>${st}<span class="lx-best">${p.best ? `${Math.round(p.best)}%` : '—'}</span>${btn}</li>`;
  }).join('');
  const allDone = s.done === s.total;
  const finalRow = l.parts.length > 1 ? `<li class="lx-part final ${allDone ? '' : 'locked'}"><span class="lx-num">★</span><div class="lx-pt"><b>Final quiz</b><small>Questions from every part, mixed</small></div>${l.final.status === 'done' ? '<span class="lx-st done">✓ Done</span>' : allDone ? '<span class="lx-st new">Ready</span>' : '<span class="lx-st lock">🔒 Finish all parts</span>'}<span class="lx-best">${l.final.best ? `${Math.round(l.final.best)}%` : '—'}</span>${allDone ? `<button type="button" class="${l.final.status === 'done' ? 'btn sm' : 'btn-primary sm'}" data-lx-final>${l.final.status === 'done' ? 'Retake' : 'Start'}</button>` : ''}</li>` : '';
  box.innerHTML = `<div class="lx-head"><span class="lx-kind k-${esc(l.kind)}">${KIND_ICON[l.kind] || '✎'}</span><div><small>${esc(l.subject || '')}${l.kind === 'slides' ? ` · ${l.slideCount} slides` : ''} · ${s.done}/${s.total} parts done</small>${c.summary ? `<p>${esc(c.summary)}</p>` : ''}</div></div>
    <ol class="lx-parts">${rows}${finalRow}</ol>
    <div class="lx-extra"><span class="muted small">Practice</span>
      <button type="button" class="btn sm" data-lx-cards ${s.done ? '' : 'disabled'}>▤ Flashcards</button>
      <button type="button" class="btn sm" data-lx-cheat ${s.done ? '' : 'disabled'}>✎ Cheat sheet</button>
      ${c.teachBack && allDone ? '<button type="button" class="btn sm" data-lx-tb>✎ Teach it back</button>' : ''}
      ${reviewDue().length ? `<button type="button" class="btn sm" data-lx-review>↺ Mistakes (${reviewDue().length})</button>` : ''}
      ${typeof bossButton === 'function' ? bossButton(l, allDone) : ''}
      <span style="flex:1"></span><button type="button" class="btn sm danger" data-lx-del>${lxDelArm === l.id ? 'Tap again to delete' : 'Delete lesson'}</button></div>`;
}
function lxPractice(id, what) {
  const entry = lxFind(id); if (!entry) return;
  closeModals();
  const c = lxContent(id);
  const all = entry.kind === 'slides' ? Object.values(c.slides || {}).map((s, i) => ({ heading: `Slide ${i + 1}`, points: s.points || [], lines: s.lines || [] })) : entry.parts.flatMap((_, k) => ((c.parts[k] || {}).segments) || []);
  S.lecture = { v: 2, id, kind: entry.kind === 'slides' ? 'notes' : entry.kind, title: entry.title, subject: entry.subject, summary: c.summary || '', segments: all, quizzes: c.quizzes || null, flashcards: c.flashcards || null, teachBack: c.teachBack || '', source: c.source || segText(all) };
  S.progress = { seg: 0, done: true }; PART.id = id; PART.k = 0; practicePromise = null;
  save.lessonOnly();
  if (what === 'cards') startCards(); else teachBack(c.teachBack);
}
async function lxDelete(id) {
  const l = lxFind(id); if (!l) return;
  if (l.deckId) deckDB.del(l.deckId);
  try { localStorage.removeItem('ssl_lc_' + id); } catch (e) {}
  LX.index = LX.index.filter(x => x.id !== id); lxSaveIndex();
  if (LX.cur && LX.cur.id === id) lxSetCur(null);
  if (S.lecture && S.lecture.id === id) { S.lecture = null; S.progress = { seg: 0 }; store('lesson2', null); store('lessonProgress', S.progress); $('lessonPill').classList.add('hidden'); }
  S.library = (S.library || []).filter(x => x.id !== id); store('library', S.library);
  toast('Lesson deleted');
}
$('lxModal').addEventListener('click', (e) => {
  const t = e.target;
  const nw = t.closest('[data-lx-new]'); if (nw) { closeModals(); return openStudy(nw.dataset.lxNew || 'topic'); }
  const o = t.closest('[data-lx-open]'); if (o) { lxView = o.dataset.lxOpen; lxDelArm = null; sfx('select'); return renderLessons(); }
  if (t.closest('#lxBack')) { lxView = null; sfx('close'); return renderLessons(); }
  const p = t.closest('[data-lx-part]'); if (p) { const k = +p.dataset.lxPart, l = lxFind(lxView); return startPart(lxView, k, { fresh: l && l.parts[k].status === 'done' }); }
  if (t.closest('[data-lx-final]')) return startFinal(lxView);
  if (t.closest('[data-lx-cards]')) return lxPractice(lxView, 'cards');
  if (t.closest('[data-lx-cheat]')) return lxCheat(lxView);
  if (t.closest('[data-lx-tb]')) return lxPractice(lxView, 'tb');
  if (t.closest('[data-lx-review]')) { closeModals(); return startReview(); }
  if (t.closest('[data-lx-del]')) { if (lxDelArm === lxView) { lxDelete(lxView); lxView = null; } else lxDelArm = lxView; sfx('click'); return renderLessons(); }
});

// ---------------------------------------------------------------- cheat sheet (upgrade phase 6, Dec 14): one screen per lesson
// built from what she wrote on the whiteboard in the parts already played (headings + points), no AI call, nothing stored twice
function lxCheat(id) {
  const entry = lxFind(id); if (!entry) return;
  const c = lxContent(id), groups = [];
  entry.parts.forEach((p, k) => {
    if (p.status !== 'done') return;
    let segs = [];
    if (entry.kind === 'slides') { for (let i = p.from; i <= p.to; i++) { const s = (c.slides || {})[i]; if (s && (s.points || []).length) segs.push({ heading: `Slide ${i + 1}`, points: s.points }); } }
    else segs = ((c.parts[k] || {}).segments || []).filter(s => s && (s.points || []).length);
    if (segs.length) groups.push({ title: p.title, segs });
  });
  if (!groups.length) return toast('Finish a part first, then your cheat sheet fills in~');
  closeModals(); hideChoices(); stopSpeech(); S.mode = 'idle';
  board.show('Cheat sheet', entry.title);
  board.text(`<div class="lx-cheat">${groups.map(g => `<section><h4>${esc(g.title)}</h4>${g.segs.map(s => `<p><b>${esc(s.heading || '')}</b> ${s.points.map(esc).join(' · ')}</p>`).join('')}</section>`).join('')}</div>`);
  sfx('chalk');
  showLine(pick(['Everything that matters, on one page. Screenshot it before the exam~', 'Your cheat sheet. Read it once tonight and once tomorrow morning.', "One page. If it's not here, you don't need it yet~"]), { expr: 'wink', onNext: () => { board.hide(); openLessons(id); } });
}

// ---------------------------------------------------------------- menus point at the folder
function lxCurrent() { const c = LX.cur; if (!c) return null; const l = lxFind(c.id); return l && c.part >= 0 && l.parts[c.part] ? { l, k: c.part } : null; }
function offerStudy() {
  S.mode = 'idle'; renderHelp();
  const items = [], cur = lxCurrent(), due = reviewDue().length;
  if (cur) { const p = cur.l.parts[cur.k]; items.push({ tag: '▶', label: `${p.status === 'doing' ? 'Continue' : 'Start'} “${cur.l.title}”${cur.l.parts.length > 1 ? ` · part ${cur.k + 1}` : ''}`, onClick: () => { hideChoices(); startPart(cur.l.id, cur.k); } }); }
  if (due) items.push({ tag: '↺', label: `Review my mistakes (${due} due)`, onClick: () => { hideChoices(); startReview(); } });
  items.push({ tag: '✎', label: 'Teach me a topic', onClick: () => { hideChoices(); openStudy('topic'); } });
  items.push({ tag: '▤', label: 'Teach me my notes', onClick: () => { hideChoices(); openStudy('notes'); } });
  items.push({ tag: '▭', label: 'Go through my lecture slides', onClick: () => { hideChoices(); openStudy('slides'); } });
  if ((LX.index || []).length) items.push({ tag: '❐', label: `My lessons (${LX.index.length})`, onClick: () => { hideChoices(); openLessons(); } });
  showChoices(items, { optional: true });
}
function offerAfterLesson() {
  // after flashcards / teach-back: back to that lesson's plan
  S.mode = 'idle'; renderHelp();
  if (S.lecture && lxFind(S.lecture.id)) return openLessons(S.lecture.id);
  return offerStudy();
}
// the home bar (main.js): Lessons opens the folder; Quiz and Cards act on the lesson you're on
function lessonBarAct(a) {
  stopSpeech(); hideChoices();
  const cur = lxCurrent(), id = (cur && cur.l.id) || (LX.cur && LX.cur.id) || (S.lecture && lxFind(S.lecture.id) && S.lecture.id);
  if (a === 'lesson' || !id) return id || (LX.index || []).length ? openLessons(a === 'lesson' ? null : id) : openStudy();
  if (a === 'quiz') return openLessons(id);
  return lxPractice(id, 'cards');
}
// a reload in the middle of a part: put PART back so finishing it lands in the quiz
(function restorePart() {
  const cur = LX.cur; if (!cur || cur.part < 0 || !S.lecture || S.lecture.id !== cur.id) return;
  PART.id = cur.id; PART.k = cur.part;
})();

