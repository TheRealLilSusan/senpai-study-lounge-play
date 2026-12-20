/* Senpai Study Lounge — better teaching: "I don't get it" re-explains, hints, a spaced-repetition
   mistake deck, and a library of past lessons. Loaded after teach.js; uses systems.js helpers at runtime. */
'use strict';

// ---------------------------------------------------------------- hint (crosses out one wrong answer)
function hintChoice(q, order, onUsed) {
  return { tag: '?', label: 'Hint, please~', hint: true, onClick: (btn) => {
    const kids = [...$('choices').children];
    const wrong = order.map((k, n) => ({ k, n })).filter(o => o.k !== +q.answerIdx && kids[o.n] && !kids[o.n].disabled);
    const o = pick(wrong);
    if (o) { kids[o.n].disabled = true; kids[o.n].classList.add('struck'); }
    btn.remove(); onUsed(); sfx('select');
    S.stats.hints = (S.stats.hints || 0) + 1; save.stats();
    aside(pick(["Mm, fine. It's definitely not that one~", "One hint. It's not that. You owe me~", "I'll cross one out for you. Just this once.", "Not that one. The rest is up to you, cutie."]));
  } };
}

// ---------------------------------------------------------------- mistake deck (Leitner boxes)
S.review = load('review', []); if (!Array.isArray(S.review)) S.review = []; // hand-edited or corrupt save
const REVIEW_GAPS = [1, 3, 7, 14]; // days until it comes back after each correct answer
const today = () => dayNum(dateStr());
const saveReview = () => { store('review', S.review.slice(-200)); refreshStudyBadge(); };
function noteMistake(q) {
  if (!validQ(q)) return;
  const key = String(q.question).slice(0, 160);
  const r = S.review.find(x => x.key === key);
  if (r) { r.box = 0; r.due = today(); }
  else S.review.push({ key, q: { question: q.question, options: q.options, answerIdx: +q.answerIdx, explanation: q.explanation || '' }, src: (S.lecture && S.lecture.title) || '', box: 0, due: today() });
  saveReview();
}
function reviewDue() { const t = today(); return S.review.filter(r => r.due <= t); }
// badge on the Study button: mistake cards due now; refreshed every minute so a new day updates it
function refreshStudyBadge() { const n = reviewDue().length, b = $('studyBadge'); if (!b) return; b.textContent = n; b.classList.toggle('hidden', !n); }
refreshStudyBadge(); setInterval(refreshStudyBadge, 60000);
function startReview() {
  const due = reviewDue().sort(() => Math.random() - .5).slice(0, 10);
  if (!due.length) { showLine("Nothing to review right now. Your mistakes are all fixed~ For now.", { expr: 'wink' }); return offerStudy(); }
  S.mode = 'quiz'; sessReset();
  let i = 0, score = 0;
  showLine(pick(["Mistake review. These are the ones that got you before. Not this time, right~?", "Let's fix your old mistakes. I kept them all. I keep everything about you~"]), { expr: 'smug', onNext: ask });
  function tally() { board.show('Mistake review', `${i} / ${due.length}`); board.text(`<div class="board-busy"><div><div style="font-size:1.6em">${score} ✓</div><div class="muted" style="font-size:.7em">${esc(due[Math.min(i, due.length - 1)].src || '')}</div></div></div>`); }
  function ask() {
    if (i >= due.length) return end();
    tally();
    const r = due[i], q = r.q, order = q.options.map((_, k) => k).sort(() => Math.random() - .5);
    let hinted = false;
    showLine(q.question, { expr: 'smug' });
    showChoices(order.map((k, n) => ({ tag: 'ABCD'[n], label: q.options[k], onClick: (btn) => {
      const all = [...$('choices').children]; all.forEach(c => c.disabled = true);
      const ok = k === +q.answerIdx; btn.classList.add(ok ? 'right' : 'wrong');
      if (!ok) all[order.indexOf(+q.answerIdx)]?.classList.add('right');
      S.stats.answered++; if (ok) { S.stats.correct++; score++; } save.stats();
      SESS.total++; if (ok) SESS.right++; sfx(ok ? 'correct' : 'wrong'); if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      if (ok) { r.box++; if (r.box > REVIEW_GAPS.length) S.review = S.review.filter(x => x !== r); else r.due = today() + REVIEW_GAPS[r.box - 1]; }
      else { r.box = 0; r.due = today() + 1; }
      saveReview(); i++;
      setTimeout(() => {
        hideChoices();
        if (ok) { emote('sparkle'); addYen(hinted ? 30 : 60); addBond(1); showLine(pick(["Fixed! See, you do learn~", "Got it this time. I'm proud of you.", ...tutorBandLines('correct')]), { expr: 'impressed', onNext: ask }); }
        else { emote('sweat'); playScript([{ text: "Mm, this one still gets you. We'll see it again tomorrow~", expr: 'sad' }, { text: whyOf(q), expr: 'explaining' }].filter(x => x.text), ask); }
      }, 650);
    } })).concat([hintChoice(q, order, () => { hinted = true; })]));
  }
  async function end() {
    S.mode = 'idle'; i = due.length; tally();
    showLine(score === due.length ? "Every single one fixed. You have no idea how attractive that is~" : `${score} of ${due.length} fixed. The rest come back later. I won't let you forget~`, { expr: score === due.length ? 'laughing' : 'wink', onNext: async () => {
      await showResults({ kicker: 'Mistake review', title: `${S.review.length} left in your deck`, grade: gradeOf(score / due.length), rows: [['Fixed', `${score} / ${due.length}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]] });
      afterReward(() => offerStudy());
    } });
  }
}

// ---------------------------------------------------------------- "I don't get it"
async function explainAgain() {
  if (S.mode !== 'lesson' || !S.lecture) return;
  const resume = onNextFn; if (!resume) return aside("Let me finish this sentence first~", { voice: false });
  onNextFn = null; stopSpeech(); S.mode = 'busy'; renderHelp();
  const L2 = S.lecture, i = S.progress.seg || 0;
  let topic = '', seg = null;
  if (L2.kind === 'slides') { const sl = typeof DECK !== 'undefined' && DECK && DECK.slides[i]; topic = [sl && sl.text, sl && sl.ai && sl.ai.lines.map(l => l.text).join(' ')].filter(Boolean).join(' | '); }
  else { seg = L2.segments[i]; topic = seg ? `${seg.heading}: ${(seg.points || []).join('; ')} | ${seg.lines.map(l => l.text).join(' ')}` : L2.title; }
  showLine(pick(["Lost you there? Okay, let me try it another way~", "Mm, that's on me. Different angle, then.", "No worries. Come closer, I'll make it click."]), { expr: 'thinking' });
  let lines = null;
  try {
    const r = await ai(`${personaText()}
The student said "I don't get it" during this part of the lesson "${L2.title}": """${String(topic).slice(0, 1800)}"""
Re-explain it a completely different way: plainer words, one concrete everyday analogy${S.major ? ` (connect it to ${S.major} if that fits)` : ''}, then one tiny worked example. 3-4 spoken lines. ${LINE_RULES}
Return ONLY JSON: {"lines":[{"text":"...","expr":"explaining"}]}`, { tier: 'default' });
    lines = (r.lines || []).filter(l => l && l.text).slice(0, 5).map(l => ({ text: String(l.text), expr: fixExpr(l.expr) }));
  } catch (e) {}
  if (!lines || !lines.length) lines = [{ text: seg && seg.points && seg.points.length ? `Okay, simplest version: ${seg.points.join('. ')}.` : "Okay, slowly this time. Watch the board and stop me whenever~", expr: 'explaining' }];
  S.stats.reexplains = (S.stats.reexplains || 0) + 1; save.stats();
  playScript([...lines, { text: pick(["Better? Okay, back to where we were~", "Clicked? Good. Let's keep going.", "There. Never be shy about asking me, okay?"]), expr: 'wink' }], () => { S.mode = 'lesson'; renderHelp(); resume(); });
}
$('qHelp').onclick = explainAgain;

// ---------------------------------------------------------------- old lesson library
// pre-v19 saves kept finished lessons here; lessons.js moves them into My Lessons on first load
S.library = load('library', []); if (!Array.isArray(S.library)) S.library = [];
