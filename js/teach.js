/* Senpai Study Lounge — teaching: lessons she builds, slides on the whiteboard, check questions,
   quizzes, flashcards, teach-back and chat. */
'use strict';

const EXPRS = ['smug', 'explaining', 'wink', 'blush', 'impressed', 'pout', 'thinking', 'laughing'];
const fixExpr = (e) => EXPRS.includes(e) ? e : 'explaining';

// ---------------------------------------------------------------- whiteboard
const board = {
  show(title, count = '') { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); $('boardTitle').textContent = title; $('boardCount').textContent = count; },
  hide() { $('board').classList.add('hidden'); document.body.classList.remove('board-on'); },
  busy(text, pct = null) {
    $('boardBody').innerHTML = `<div class="board-busy"><div><span class="pen">✎</span> ${esc(text)}${pct == null ? '' : `<div class="prog"><i style="width:${Math.round(pct * 100)}%"></i></div>`}</div></div>`;
  },
  progress(pct) { const i = $('boardBody').querySelector('.prog i'); if (i) i.style.width = Math.round(clamp(pct, 0, 1) * 100) + '%'; },
  points(points, note) {
    $('boardBody').innerHTML = `<ul>${(points || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>${note ? `<div class="bk-note">${esc(note)}</div>` : ''}`;
  },
  reveal(n) { let added = false; $('boardBody').querySelectorAll('li').forEach((li, i) => { const on = i < n; if (on && !li.classList.contains('on')) added = true; li.classList.toggle('on', on); }); if (added && n < 99) sfx('chalk'); },
  slide(url, points) {
    $('boardBody').innerHTML = `<div class="slide-wrap"><img alt="Lecture slide" src="${esc(url)}"></div>`;
    const img = $('boardBody').querySelector('img');
    img.onclick = () => { $('lightImg').src = url; $('lightbox').classList.remove('hidden'); };
  },
  text(html) { $('boardBody').innerHTML = html; }
};

// ---------------------------------------------------------------- persona for prompts
function personaText() {
  const T = TUTORS[S.tutor], t = tierOf(), b = band(), p = currentPeriod();
  const base = T.base(nm());
  const closeness = T.close(BOND_TIERS[t].name)[b];
  const major = S.major ? ` They're studying ${S.major}; tie examples to it when it fits, and tease them about it now and then.` : '';
  return `${base} ${closeness}${major} ${T.tone(p.label.toLowerCase())}` + ' ' + ACCURACY_RULE;
}
// every prompt puts accuracy first
const ACCURACY_RULE = 'Accuracy comes first: every fact, number, name and definition you teach must be correct. If the student\'s material is wrong or unclear, teach the correct version and say so briefly. Never invent figures, dates, quotes or sources. Flirt in the framing, never in the facts.';
const LINE_RULES = `Spoken lines: natural speech in character, 1-2 sentences each, under 220 characters, no markdown, no bullet symbols, no emoji. Write maths in words when you say it out loud. Expressions: one of ${EXPRS.join(', ')}.`;
const MCQ_SHAPE = `{"question":"...","options":["A","B","C","D"],"answerIdx":0,"explanation":"ONE short sentence, in character, giving the reason the right answer is right"}`;
const whyOf = (q) => (q && q.explanation ? `Why: ${String(q.explanation).trim()}` : ''); // wrong-answer line: the reason, labelled

function normalizeLesson(L, kind) {
  const segs = (L.segments || []).filter(s => s && (s.lines || []).length).map(s => ({
    heading: String(s.heading || '').slice(0, 60), points: (s.points || []).map(String).slice(0, 5), note: s.note ? String(s.note) : '',
    lines: s.lines.map(l => ({ text: String(l.text || l), expr: fixExpr(l.expr) })).filter(l => l.text),
    check: validQ(s.check) ? s.check : null, predict: validQ(s.predict) ? s.predict : null, slide: s.slide ?? null
  }));
  return { v: 2, id: 'L' + Date.now(), kind, title: String(L.title || 'Lesson').slice(0, 60), subject: L.subject || '', summary: L.summary || '', segments: segs, quizzes: L.quizzes || null, flashcards: L.flashcards || null, teachBack: L.teachBack || '' };
}
function validQ(q) { return q && q.question && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(+q.answerIdx) && +q.answerIdx < q.options.length; }

async function buildPractice(lesson, sourceText) {
  const ctx = sourceText ? String(sourceText).slice(0, 20000) : lesson.segments.map(s => `${s.heading}: ${s.points.join('; ')}. ${s.lines.map(l => l.text).join(' ')}`).join('\n');
  const prompt = `Write practice material for a student studying "${lesson.title}".
Quizzes at 3 levels: "1" = recall (4 questions), "2" = application (4), "3" = tricky exam-style (4). Multiple choice, 4 options, one correct, plausible distractors, short explanation for each in ${explainVoice()}.
Flashcards: 8 to 12, front = term or question (short), back = clear answer under 160 chars.
Return ONLY JSON: {"quizzes":{"1":[${MCQ_SHAPE}],"2":[],"3":[]},"flashcards":[{"front":"...","back":"..."}]}
MATERIAL:
"""
${ctx}
"""`;
  const r = await ai(prompt, { tier: 'quick' });
  const qz = {}; ['1', '2', '3'].forEach(k => { qz[k] = ((r.quizzes || {})[k] || []).filter(validQ); });
  return { quizzes: qz, flashcards: (r.flashcards || []).filter(c => c && c.front && c.back) };
}

// offline fallback (outside claude.ai): split notes into small segments
function offlineLesson(material) {
  const sents = String(material).replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(s => s.length > 20).slice(0, 40);
  const segs = [];
  for (let i = 0; i < sents.length; i += 3) {
    const part = sents.slice(i, i + 3);
    segs.push({ heading: part[0].slice(0, 38), points: part.map(s => s.slice(0, 58)), lines: part.map(t => ({ text: t, expr: 'explaining' })), check: null });
  }
  if (!segs.length) segs.push({ heading: String(material).slice(0, 38), points: [String(material).slice(0, 58)], lines: [{ text: "I can only really teach this on claude.ai, where I can think it through properly~", expr: 'pout' }], check: null });
  return { v: 2, id: 'L' + Date.now(), kind: 'notes', title: segs[0].heading, segments: segs, quizzes: { 1: [], 2: [], 3: [] }, flashcards: [], teachBack: '' };
}

// ---------------------------------------------------------------- practice questions (lessons.js starts lessons: teachFrom, startDeck)
let practicePromise = null;
function practiceFor(lesson, source) {
  if (lesson.quizzes && lesson.flashcards) return;
  practicePromise = buildPractice(lesson, source).then(p => {
    if (S.lecture && S.lecture.id === lesson.id) { S.lecture.quizzes = p.quizzes; S.lecture.flashcards = p.flashcards; save.lesson(); }
  }).catch(() => {});
}

// ---------------------------------------------------------------- the lesson loop
function lessonDots(i) {
  if (lxPartDots(i)) return; // a part of a saved lesson shows its own dots (lessons.js)
  const L2 = S.lecture; if (!L2) return $('lessonPill').classList.add('hidden');
  $('lessonPill').classList.remove('hidden'); $('lpTitle').textContent = L2.title;
  const n = L2.kind === 'slides' ? (L2.slideCount || L2.segments.length) : L2.segments.length;
  if (n > 30) { $('lpDots').innerHTML = `<small class="muted">${Math.min(i + 1, n)} / ${n}</small>`; return; }
  $('lpDots').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
}
async function runLesson(i) {
  const lesson = S.lecture; if (!lesson) return offerStudy();
  S.mode = 'lesson';
  if (lesson.kind === 'slides') return runSlides(i);
  if (i >= lesson.segments.length) return reaskMissed(() => finishLesson()); // missed checks come back once before the lesson ends
  S.progress.seg = i; save.lesson(); lessonDots(i);
  const seg = lesson.segments[i];
  jaPrefetch([...(seg.lines || []), ...((lesson.segments[i + 1] || {}).lines || [])].map(l => l.text));
  board.show(seg.heading || lesson.title, `${i + 1} / ${lesson.segments.length}`);
  board.points(seg.points, seg.note); board.reveal(0);
  const guess = seg.predict ? await askPredict(seg.predict) : null; // upgrade phase 6: guess first, then she explains
  await playSeg(seg, i === 0 ? 0 : 0);
  if (guess) await revealPredict(seg.predict, guess);
  if (seg.check) await askCheck(seg.check);
  runLesson(i + 1);
}
function playSeg(seg) {
  return new Promise(res => {
    const lines = seg.lines, pts = (seg.points || []).length;
    let k = 0;
    const next = () => {
      if (k >= lines.length) { board.reveal(99); return res(); }
      // reveal the board points as she talks through them
      board.reveal(Math.ceil(((k + 1) / lines.length) * pts));
      const l = lines[k++];
      showLine(l.text, { expr: l.expr, onNext: next });
    };
    next();
  });
}
function askCheck(q) {
  return new Promise(res => {
    S.mode = 'check';
    const order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    showLine(`${L('checkIntro')} ${q.question}`, { expr: 'smug' });
    let hinted = false;
    showChoices(order.map((k, n) => ({
      tag: 'ABCD'[n] || String(n + 1), label: q.options[k],
      onClick: (btn) => {
        const all = [...$('choices').children]; all.forEach(c => c.disabled = true);
        const ok = k === +q.answerIdx;
        btn.classList.add(ok ? 'right' : 'wrong');
        if (!ok) all[order.indexOf(+q.answerIdx)]?.classList.add('right');
        S.stats.answered++; if (ok) S.stats.correct++; save.stats();
        SESS.total++; if (ok) SESS.right++; sfx(ok ? 'correct' : 'wrong'); if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
        setTimeout(() => {
          hideChoices();
          if (ok) {
            hop(); emote(pick(['sparkle', 'heart'])); addYen(qPay(q, hinted ? 50 : 100)); addBond(hinted ? 2 : 3); addXp(10); // replays pay a quarter (data.js qPay)
            showLine(L('correct'), { expr: pick(['impressed', 'laughing', 'wink']), onNext: () => { S.mode = 'lesson'; res(true); } });
          } else {
            emote('sweat'); noteMistake(q); if (!q._again) (SESS.missed = SESS.missed || []).push(q);
            playScript([{ text: L('wrong'), expr: 'pout' }, { text: whyOf(q) || 'Let me explain that one again.', expr: 'explaining' }], () => { S.mode = 'lesson'; res(false); });
          }
        }, 700);
      }
    })).concat([hintChoice(q, order, () => { hinted = true; })]));
  });
}

// ---------------------------------------------------------------- upgrade phase 6 (Dec 14): guess first, missed questions come back
// a prediction question before she explains: no grade, no yen; the guess is answered right after the segment
function askPredict(q) {
  return new Promise(res => {
    const order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    showLine(pick([`Before I explain, take a guess~ ${q.question}`, `Guess first, no pressure: ${q.question}`, `Quick, what's your gut say? ${q.question}`]), { expr: 'thinking' });
    showChoices(order.map((k, n) => ({ tag: 'ABCD'[n] || String(n + 1), label: q.options[k], onClick: () => { hideChoices(); sfx('select'); res({ k }); } }))
      .concat([{ tag: '?', label: 'No idea yet', onClick: () => { hideChoices(); res({ k: -1 }); } }]));
  });
}
function revealPredict(q, guess) {
  return new Promise(res => {
    const right = guess.k === +q.answerIdx, ans = q.options[+q.answerIdx];
    if (right) { emote('sparkle'); sfx('correct'); }
    const say = guess.k < 0 ? `So, the answer to my guessing question: ${ans}. ${q.explanation || ''}` : right ? `Your guess was right: ${ans}. ${q.explanation || ''}` : `You guessed "${q.options[guess.k]}", but it's ${ans}. ${q.explanation || ''}`;
    showLine(say.trim(), { expr: right ? 'impressed' : 'explaining', onNext: res });
  });
}
// every check missed in this lesson is asked once more at the end, options reshuffled (counts toward the grade like any check)
async function reaskMissed(done) {
  const miss = (SESS.missed || []).splice(0);
  if (!miss.length) return done();
  board.show('Second chance', `${miss.length} to retry`);
  await new Promise(r => showLine(pick([`Before we wrap up: ${miss.length === 1 ? 'one question' : miss.length + ' questions'} you missed. Let's try ${miss.length === 1 ? 'it' : 'them'} again~`, 'Second chance on the ones that tripped you up. Ready?']), { expr: 'smug', onNext: r }));
  for (const q of miss) await askCheck({ ...q, _again: true });
  done();
}

async function finishLesson() {
  if (lxInPart()) return finishPart(); // the end of a part of a saved lesson is its quiz (lessons.js)
  const lesson = S.lecture; S.mode = 'idle';
  lessonDots(lesson.segments.length);
  board.show('Recap', ''); board.points(lesson.segments.map(s => s.heading).filter(Boolean).slice(0, 8)); board.reveal(99);
  // rewards are paid by lessons.js (graded parts only); this legacy path only marks the lesson done
  if (!S.progress.done) { S.progress.done = true; save.lesson(); }
  emote('party'); heartsUp(5);
  showLine(L('lessonDone'), { expr: 'impressed', onNext: async () => {
    const pct = SESS.total ? SESS.right / SESS.total : 1;
    await showResults({ kicker: 'Lesson complete', title: lesson.title, grade: SESS.total ? gradeOf(pct) : '—', rows: [['Check questions', `${SESS.right} / ${SESS.total}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`], ['Bond level', `${tierOf()} · ${BOND_TIERS[tierOf()].name}`]] });
    afterReward(() => offerAfterLesson());
  } });
}

// ---------------------------------------------------------------- teach-back (she grades your explanation)
function teachBack(question) {
  S.mode = 'check';
  showLine(`Okay, switch roles. ${question} Teach me~`, { expr: 'smug' });
  askInline({ placeholder: 'Explain it in your own words…', button: 'Teach her', multiline: true, maxLength: 1500, onSubmit: async (ans) => {
    hideChoices(); showLine(pick(['Mm, let me think about that…', 'Hmm, okay, grading you now~', "Let's see how you did…"]), { expr: 'thinking' });
    let r;
    try {
      r = await ai(`${personaText()}
The student is explaining the key idea of the lesson "${S.lecture.title}" back to you. The question was: "${question}".
Their answer: """${ans.slice(0, 1500)}"""
Grade their understanding 0-3 (0 = wrong, 1 = shaky, 2 = good, 3 = excellent). Reply in character in 2-4 short spoken sentences: praise what's right, fix anything wrong or missing clearly. ${LINE_RULES}
Return ONLY JSON: {"score":2,"reply":"...","expr":"impressed"}`, { tier: 'default' });
    } catch (e) { r = { score: 2, reply: "I can't grade properly outside claude.ai, but I could tell you tried~", expr: 'wink' }; }
    const sc = clamp(+r.score || 0, 0, 3);
    if (sc >= 2) { hop(); emote('heart'); }
    addYen([20, 60, 140, 240][sc]); addBond([0, 2, 5, 9][sc]);
    S.mode = 'idle';
    showLine(r.reply || L('correct'), { expr: fixExpr(r.expr), onNext: () => afterReward(() => offerAfterLesson()) });
  }, extra: [{ tag: '›', label: 'Skip', onClick: () => { hideChoices(); S.mode = 'idle'; offerAfterLesson(); } }] });
}

// ---------------------------------------------------------------- quiz
async function ensurePractice() {
  const L2 = S.lecture; if (!L2) return false;
  if (L2.quizzes && L2.flashcards) return true;
  board.show('Writing your quiz', ''); board.busy('Writing questions for you…', .3);
  showLine("Give me a second, I'm writing your questions~", { expr: 'thinking' });
  if (!practicePromise) practiceFor(L2, L2.source || null);
  try { await practicePromise; } catch (e) {}
  return !!(S.lecture.quizzes && S.lecture.flashcards);
}
async function startQuiz(level) {
  if (!(await ensurePractice())) { showLine("I couldn't write a quiz for this one… try a new lesson?", { expr: 'pout' }); return offerStudy(); }
  const QZ = S.lecture.quizzes;
  let qs = level === 'mix' ? [].concat(QZ['1'] || [], QZ['2'] || [], QZ['3'] || []).sort(() => Math.random() - .5).slice(0, 8) : (QZ[level] || []).slice();
  if (!qs.length) return showLine('No questions at that level yet~', { expr: 'pout' });
  S.mode = 'quiz'; sessReset();
  let i = 0, score = 0;
  const label = level === 'mix' ? 'Mixed quiz' : `Quiz · Level ${level}`;
  const tally = () => { board.show(label, `${i} / ${qs.length}`); board.text(`<div class="board-busy"><div><div style="font-size:1.6em">${score} ✓</div><div class="muted" style="font-size:.7em">out of ${i} so far</div></div></div>`); };
  const ask = () => {
    if (i >= qs.length) return end();
    tally();
    const q = qs[i];
    const order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    showLine(`Question ${i + 1}: ${q.question}`, { expr: 'smug' });
    let hinted = false;
    showChoices(order.map((k, n) => ({ tag: 'ABCD'[n], label: q.options[k], onClick: (btn) => {
      const all = [...$('choices').children]; all.forEach(c => c.disabled = true);
      const ok = k === +q.answerIdx; btn.classList.add(ok ? 'right' : 'wrong');
      if (!ok) all[order.indexOf(+q.answerIdx)]?.classList.add('right');
      S.stats.answered++; if (ok) { S.stats.correct++; score++; } save.stats();
      SESS.total++; if (ok) SESS.right++; sfx(ok ? 'correct' : 'wrong'); if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      i++;
      setTimeout(() => {
        hideChoices();
        if (ok) { emote('sparkle'); addYen(qPay(q, Math.round(10 * (5 + 2 * (+level || 2)) * (hinted ? .5 : 1)))); addBond(hinted ? 1 : 2); addXp(6); showLine(L('correct'), { expr: pick(['impressed', 'wink', 'laughing']), onNext: ask }); }
        else { emote('sweat'); noteMistake(q); playScript([{ text: L('wrong'), expr: 'pout' }, { text: whyOf(q), expr: 'explaining' }], ask); }
      }, 650);
    } })).concat([hintChoice(q, order, () => { hinted = true; })]));
  };
  const end = () => {
    S.mode = 'idle'; i = qs.length; tally();
    const perfect = score === qs.length;
    if (perfect) { hop(); emote('party'); addYen(qPay('perfect|' + qs.map(x => x.question).join('|'), 250)); addBond(8); }
    const say = perfect ? L('perfect') : score / qs.length >= .6 ? `${score} out of ${qs.length}. Not bad at all~` : `${score} out of ${qs.length}… we'll practise more. Together~`;
    showLine(say, { expr: perfect ? 'laughing' : score / qs.length >= .6 ? 'wink' : 'pout', onNext: async () => {
      await showResults({ kicker: 'Quiz results', title: label, grade: gradeOf(score / qs.length), rows: [['Correct', `${score} / ${qs.length}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]] });
      afterReward(() => offerAfterLesson());
    } });
  };
  ask();
}

// ---------------------------------------------------------------- flashcards (on the whiteboard)
async function startCards() {
  if (!(await ensurePractice()) || !(S.lecture.flashcards || []).length) { showLine("No flashcards yet~ Start a lesson first.", { expr: 'pout' }); return offerStudy(); }
  S.mode = 'cards';
  let deck = S.lecture.flashcards.map((c, k) => ({ ...c, k })).sort(() => Math.random() - .5), done = 0;
  const total = deck.length;
  const showCard = () => {
    if (!deck.length) {
      S.mode = 'idle'; addYen(qPay('cards|' + S.lecture.title + '|' + total, 100)); addBond(4);
      return showLine(`All ${total} cards, done. You're getting good at this~`, { expr: 'impressed', onNext: () => afterReward(() => offerAfterLesson()) });
    }
    const c = deck[0];
    board.show('Flashcards', `${done} / ${total} known`);
    board.text(`<div class="card3d" id="card"><div class="inner"><div class="face">${esc(c.front)}<small>tap to flip</small></div><div class="face back">${esc(c.back)}</div></div></div>`);
    const card = $('card'); let flipped = false;
    const flip = () => { sfx('whoosh'); flipped = !flipped; card.classList.toggle('flip', flipped); if (flipped) showLine(c.back, { expr: 'explaining' }); };
    card.onclick = flip;
    showLine(pick(['Do you know this one?', 'This one~', 'Think first, then flip.']), { expr: 'smug' });
    showChoices([
      { tag: '↻', label: 'Flip', onClick: flip },
      { tag: '✓', label: 'Got it', onClick: () => { deck.shift(); done++; addYen(qPay('card|' + c.front, 20)); emote('sparkle'); showCard(); } },
      { tag: '↺', label: 'Again later', onClick: () => { deck.push(deck.shift()); showCard(); } },
      { tag: '×', label: 'Stop', onClick: () => { hideChoices(); S.mode = 'idle'; offerAfterLesson(); } }
    ]);
  };
  showCard();
}

// ---------------------------------------------------------------- slides: read files → images + text
const SLIDE_MAX = 60;
function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function canvasBlob(c, q = .86) { return new Promise(r => c.toBlob(r, 'image/jpeg', q)); }
async function shrink(blob, max = 1024) {
  const bmp = await createImageBitmap(blob); const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return canvasBlob(c, .8);
}
async function readPdf(file, out, status) {
  await loadScript('lib/pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  for (let p = 1; p <= pdf.numPages && out.length < SLIDE_MAX; p++) {
    status(`Reading page ${p} of ${pdf.numPages}…`, p / pdf.numPages);
    const page = await pdf.getPage(p); const vp0 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: Math.min(2.2, 1500 / vp0.width) });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    const tc = await page.getTextContent();
    out.push({ blob: await canvasBlob(c), text: tc.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim() });
  }
}
function wrapText(g, text, x, y, maxW, lh, maxLines) {
  const words = text.split(/\s+/); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return y; } else line = t; }
  if (line) { g.fillText(line, x, y); y += lh; } return y;
}
async function readPptx(file, out, status) {
  await loadScript('lib/jszip.min.js');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/(\d+)\.xml/)[1] - +b.match(/(\d+)\.xml/)[1]);
  const dp = new DOMParser();
  for (let k = 0; k < names.length && out.length < SLIDE_MAX; k++) {
    status(`Reading slide ${k + 1} of ${names.length}…`, (k + 1) / names.length);
    const xml = dp.parseFromString(await zip.file(names[k]).async('string'), 'application/xml');
    const paras = [...xml.getElementsByTagName('a:p')].map(p => [...p.getElementsByTagName('a:t')].map(t => t.textContent).join('')).filter(s => s.trim());
    let img = null;
    const relName = names[k].replace('slides/', 'slides/_rels/') + '.rels';
    if (zip.file(relName)) {
      const rels = dp.parseFromString(await zip.file(relName).async('string'), 'application/xml');
      const tgt = [...rels.getElementsByTagName('Relationship')].map(r => r.getAttribute('Target')).find(t => /\.(png|jpe?g|gif|bmp|webp)$/i.test(t || ''));
      if (tgt) { const path = 'ppt/' + tgt.replace(/^\.\.\//, ''); const f = zip.file(path); if (f) { try { img = await createImageBitmap(await f.async('blob')); } catch (e) {} } }
    }
    // draw a clean slide card for the whiteboard
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1280, 720); g.fillStyle = '#e8457f'; g.fillRect(0, 0, 1280, 10);
    const textW = img ? 700 : 1160;
    g.fillStyle = '#1d1d2b'; g.font = 'bold 46px "M PLUS Rounded 1c", sans-serif';
    let y = wrapText(g, paras[0] || `Slide ${k + 1}`, 60, 90, textW, 54, 2) + 14;
    g.font = '28px "M PLUS Rounded 1c", sans-serif'; g.fillStyle = '#333a4d';
    for (const p of paras.slice(1, 12)) { if (y > 680) break; g.fillText('•', 62, y); y = wrapText(g, p, 92, y, textW - 32, 36, 3) + 6; }
    if (img) { const s = Math.min(440 / img.width, 560 / img.height); g.drawImage(img, 800 + (440 - img.width * s) / 2, 100 + (560 - img.height * s) / 2, img.width * s, img.height * s); }
    out.push({ blob: await canvasBlob(c), text: paras.join(' • ') });
  }
}
async function readImage(file, out) {
  const bmp = await createImageBitmap(file); const s = Math.min(1, 1600 / bmp.width);
  const c = document.createElement('canvas'); c.width = bmp.width * s; c.height = bmp.height * s;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  out.push({ blob: await canvasBlob(c), text: '' });
}

// tiny IndexedDB store so uploaded slides survive a reload
const deckDB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('ssl_decks', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async put(id, blobs) { try { const db = await this.open(); await new Promise((res, rej) => { const tx = db.transaction('d', 'readwrite'); tx.objectStore('d').clear(); tx.objectStore('d').put(blobs, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {} },
  async get(id) { try { const db = await this.open(); return await new Promise((res) => { const r = db.transaction('d').objectStore('d').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch (e) { return null; } }
};

let DECK = null; // { id, slides:[{blob,url,text,ai}] , batches:{} }
async function handleSlideFiles(files) {
  files = [...files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) || /\.pptx$/i.test(f.name) || /^image\//.test(f.type));
  if (!files.length) { toast('Send me a PDF, a .pptx or slide images~'); return; }
  closeModals(); hideChoices(); stopSpeech();
  S.mode = 'busy';
  board.show('Reading your slides', ''); board.busy('Opening your slides…', .02);
  aside('drop', { voice: false });
  showLine(pick(['Ooh, your lecture slides. Let me look through them~', 'Slides! Give me a moment to read them properly.', 'Let me see what your professor gave you~']), { expr: 'thinking' });
  const out = [];
  const status = (t, p) => { board.busy(t, p); $('slideStatus').textContent = t; };
  try {
    for (const f of files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
      if (out.length >= SLIDE_MAX) break;
      if (/\.pdf$/i.test(f.name) || /pdf$/i.test(f.type)) await readPdf(f, out, status);
      else if (/\.pptx$/i.test(f.name)) await readPptx(f, out, status);
      else await readImage(f, out);
    }
  } catch (e) {
    console.error(e); S.mode = 'idle'; board.hide();
    showLine("I couldn't open that file… is it a normal PDF or PowerPoint? Try again for me~", { expr: 'pout' });
    return offerStudy();
  }
  if (!out.length) { S.mode = 'idle'; board.hide(); showLine("There weren't any slides in there~", { expr: 'pout' }); return offerStudy(); }
  const name = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : `${files.length} files`;
  await startDeck(out, name);
}
const BATCH = 4;
function slideBatch(b) {
  if (DECK.batches[b]) return DECK.batches[b];
  const from = b * BATCH, to = Math.min(DECK.slides.length, from + BATCH);
  if (from >= DECK.slides.length) return Promise.resolve();
  const prev = (S.lecture.summaries || []).slice(-3).join(' ');
  DECK.batches[b] = (async () => {
    const imgs = [];
    for (let i = from; i < to; i++) imgs.push(await shrink(DECK.slides[i].blob, 1100));
    const texts = DECK.slides.slice(from, to).map((s, k) => `Slide ${from + k + 1} text: ${s.text ? s.text.slice(0, 1800) : '(no text, read the image)'}`).join('\n');
    const prompt = `${personaText()}

You are teaching from the student's lecture slides. Deck: "${S.lecture.title}", ${DECK.slides.length} slides. These are slides ${from + 1} to ${to}.${prev ? ` So far the deck covered: ${prev}` : ''}
${aiImages ? 'The slide images are attached in order. Look at each one, including diagrams, graphs, tables and formulas.' : ''}
For each slide, work out what it means and explain it like a brilliant tutor sitting next to the student: what the slide is really saying, why it matters, how it connects to earlier slides, decode any diagram, graph, table or formula, and give an example when it helps. Do NOT read the bullet points out loud or paraphrase them one by one. Title, agenda, outline, objectives and reference slides get one short line.
For each slide give 1-4 spoken lines and 0-3 key points to note (under 60 chars each). Add a check question on roughly one content slide in three (never a title slide), otherwise "check": null.
${LINE_RULES}
Return ONLY JSON: {${from === 0 ? '"deckTitle":"short title for the deck",' : ''}"slides":[{"n":${from + 1},"lines":[{"text":"...","expr":"explaining"}],"points":["..."],"check":${MCQ_SHAPE}}],"summary":"1-2 sentences on what these slides covered"}
${texts}`;
    const r = await ai(prompt, { tier: 'default', images: imgs });
    (r.slides || []).forEach((s, k) => {
      const idx = s.n ? s.n - 1 : from + k;
      if (idx < from || idx >= to) return;
      DECK.slides[idx].ai = { lines: (s.lines || []).map(l => ({ text: String(l.text || l), expr: fixExpr(l.expr) })).filter(l => l.text), points: (s.points || []).map(String), check: validQ(s.check) ? s.check : null };
    });
    for (let i = from; i < to; i++) if (!DECK.slides[i].ai || !DECK.slides[i].ai.lines.length) DECK.slides[i].ai = { lines: [{ text: DECK.slides[i].text ? 'This one is mostly reference. Take a look and keep it in mind~' : "Let's keep going~", expr: 'smug' }], points: [], check: null };
    if (r.deckTitle && from === 0) { S.lecture.title = String(r.deckTitle).slice(0, 60); }
    if (r.summary) S.lecture.summaries.push(String(r.summary));
    // keep the lesson text for chat context and resuming
    for (let i = from; i < to; i++) S.lecture.segments[i] = { heading: `Slide ${i + 1}`, points: DECK.slides[i].ai.points, lines: DECK.slides[i].ai.lines, check: DECK.slides[i].ai.check, slide: i };
    save.lesson();
  })();
  DECK.batches[b].catch(() => { delete DECK.batches[b]; });
  return DECK.batches[b];
}
async function runSlides(i) {
  if (lxSlidePartOver(i)) return reaskMissed(() => finishPart()); // a slides part stops at the end of its range (lessons.js)
  if (!DECK || DECK.id !== S.lecture.deckId) { if (!(await restoreDeck())) { S.lecture.kind = 'notes'; return runLesson(i); } }
  const n = DECK.slides.length;
  if (i >= n) return reaskMissed(() => finishLesson());
  S.mode = 'lesson'; S.progress.seg = i; save.lesson(); lessonDots(i);
  const sl = DECK.slides[i];
  board.show(S.lecture.title, `Slide ${i + 1} / ${n}`); board.slide(sl.url);
  const b = Math.floor(i / BATCH);
  slideBatch(b + 1); // read ahead while she talks
  if (!sl.ai) {
    showLine(pick(['Hang on, reading the next few slides~', 'One sec, these next ones need a closer look…']), { expr: 'thinking' });
    try { await slideBatch(b); } catch (e) { showLine("I lost my place… let's try that slide again.", { expr: 'pout', onNext: () => runSlides(i) }); return; }
  }
  const seg = { lines: sl.ai.lines, points: [] };
  jaPrefetch([...sl.ai.lines, ...((DECK.slides[i + 1] && DECK.slides[i + 1].ai && DECK.slides[i + 1].ai.lines) || [])].map(l => l.text));
  await playSeg(seg);
  if (sl.ai.check) await askCheck(sl.ai.check);
  runSlides(i + 1);
}
async function restoreDeck() {
  const L2 = S.lecture; if (!L2 || !L2.deckId) return false;
  const got = await deckDB.get(L2.deckId); if (!got || !got.length) return false;
  DECK = { id: L2.deckId, slides: got.map((s, i) => ({ blob: s.blob, text: s.text, url: URL.createObjectURL(s.blob), ai: L2.segments[i] ? { lines: L2.segments[i].lines, points: L2.segments[i].points, check: L2.segments[i].check } : null })), batches: {} };
  for (let b = 0; b * BATCH < DECK.slides.length; b++) { const from = b * BATCH; if (DECK.slides.slice(from, from + BATCH).every(s => s.ai)) DECK.batches[b] = Promise.resolve(); }
  return true;
}

// ---------------------------------------------------------------- chat (ask her anything, any time)
const chatHistory = [];
// no AI here (localhost or offline): one notice in the dialogue box instead of a reply to every message; the input stays usable
function chatOffline() {
  const el = $('chatOffline');
  el.textContent = `${TUTORS[S.tutor].name} can only chat on claude.ai. Lessons, quizzes and gacha still work here.`;
  el.classList.remove('hidden'); el.onclick = (e) => e.stopPropagation();
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 6000);
}
async function chat(text) {
  text = String(text).slice(0, 400); // maxlength can be bypassed by paste/script
  if (!AI) return chatOffline();
  const resume = onNextFn; const wasTyping = !!typing;
  if (wasTyping) finishTyping(lineToken);
  logLine(nm(), text);
  chatHistory.push({ role: 'user', content: text });
  setExpr('thinking');
  const L2 = S.lecture;
  const seg = L2 && L2.segments[S.progress.seg];
  const ctx = L2 ? `Current lesson: "${L2.title}". ${L2.summary || (L2.summaries || []).join(' ')}${seg ? ` Right now you are on: ${seg.heading}. ${(seg.points || []).join('; ')}. ${seg.lines.map(l => l.text).join(' ')}` : ''}` : 'No lesson yet.';
  const prompt = `${personaText()}
${ctx}
Recent conversation:
${chatHistory.slice(-8).map(m => `${m.role === 'user' ? nm() : TUTORS[S.tutor].name}: ${m.content}`).join('\n')}
Reply as ${TUTORS[S.tutor].name} to the student's last message. If it's a study question, answer it clearly and correctly like a great tutor (up to 5 short sentences). Otherwise 1-3 short sentences, flirty and in character. No markdown, no emoji.
End with exactly one mood tag from: ${EXPRS.map(e => '[' + e + ']').join(' ')}`;
  let reply = '', expr = 'smug';
  try {
    reply = await ai(prompt, { tier: 'default', json: false });
    const m = reply.match(/\[(\w+)\]\s*$/); if (m) { expr = fixExpr(m[1]); reply = reply.replace(/\[(\w+)\]\s*$/, '').trim(); }
  } catch (e) { reply = "Mm, my head's a little fuzzy. Ask me again?"; expr = 'pout'; }
  chatHistory.push({ role: 'assistant', content: reply });
  if (Date.now() - (window._chatBondAt || 0) > 45000) { addBond(1, false); window._chatBondAt = Date.now(); }
  const inLesson = resume && ['lesson', 'check', 'quiz', 'cards'].includes(S.mode);
  showLine(reply, { expr, onNext: resume ? () => {
    if (inLesson) showLine(L('resume'), { expr: 'smug', onNext: resume });
    else resume();
  } : null });
}
