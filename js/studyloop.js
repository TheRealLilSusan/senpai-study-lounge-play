/* Senpai Study Lounge — study loop polish.
   1. XP tally on every results screen: the XP this session earned counts up, a grade bonus is added,
      and a study-rank bar fills (with a RANK UP pop when it rolls over).
   2. Boss quiz: a harder round for a finished lesson. Less time per question, no hints, 3 hearts,
      a boss HP bar, critical hits for fast answers, and the current tutor cheering you on.
   Hooks (all guarded with typeof where they are called): sessReset → onSessReset, showResults → resultsExtra,
   renderLessons → bossButton. Data lives in data.js: XP_RANK_*, XP_GRADE_BONUS, BOSS, BOSS_CHEERS. */
const STUDYLOOP = (() => {
  // ---------------------------------------------------------------- XP tally + study rank
  let xp0 = null, timers = [];
  const rankNeed = (r) => XP_RANK_BASE + XP_RANK_STEP * (r - 1);
  function rankOf(xp) {
    let r = 1, left = Math.max(0, xp);
    while (left >= rankNeed(r)) { left -= rankNeed(r); r++; }
    return { r, into: left, need: rankNeed(r), pct: left / rankNeed(r) };
  }
  function onSessReset() { xp0 = S.xp; }
  function clearTimers() { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; }

  function resultsExtra(el, grade) {
    clearTimers();
    const old = $('slXp'); if (old) old.remove();
    const start = xp0 == null ? S.xp : xp0;
    const earned = Math.max(0, S.xp - start);
    const bonus = SESS.total > 0 && XP_GRADE_BONUS[grade] ? XP_GRADE_BONUS[grade] : 0;
    if (bonus) addXp(bonus);
    xp0 = S.xp; // consumed: a results screen with no sessReset before it starts from here
    const total = earned + bonus;
    if (total <= 0) return;
    const a = rankOf(S.xp - total), b = rankOf(S.xp);
    const box = document.createElement('div');
    box.id = 'slXp'; box.className = 'sl-xp';
    const parts = [earned ? `answers +${earned}` : '', bonus ? `grade ${grade} bonus +${bonus}` : ''].filter(Boolean).join(' · ');
    box.innerHTML = `<div class="sl-xp-top"><span class="sl-xp-k">XP</span><b class="sl-xp-n">+0</b></div>
      <small class="sl-xp-parts">${esc(parts)}</small>
      <div class="sl-rank"><span class="sl-rank-lv">Study rank <b>${a.r}</b></span><div class="sl-rank-bar"><i style="width:${Math.round(a.pct * 100)}%"></i></div><span class="sl-rank-up" aria-live="polite"></span></div>`;
    const go = $('resGo'); go.parentNode.insertBefore(box, go);
    go.addEventListener('click', clearTimers, { once: true }); // leaving the results must not leave the count-up / rank sounds running
    const n = box.querySelector('.sl-xp-n'), bar = box.querySelector('.sl-rank-bar i'), lv = box.querySelector('.sl-rank-lv b'), up = box.querySelector('.sl-rank-up');
    // count up once the grade stamp has landed
    timers.push(setTimeout(() => {
      const steps = 24; let k = 0;
      const iv = setInterval(() => {
        k++; n.textContent = '+' + Math.round(total * Math.min(1, k / steps));
        if (k >= steps) { clearInterval(iv); box.classList.add('done'); sfx('coin'); fillBar(); }
      }, 35);
      timers.push(iv);
    }, 900));
    function fillBar() {
      if (b.r === a.r) { bar.style.width = Math.round(b.pct * 100) + '%'; return; }
      bar.style.width = '100%';
      timers.push(setTimeout(() => {
        bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; bar.style.transition = '';
        lv.textContent = b.r; up.textContent = b.r - a.r > 1 ? `RANK UP ×${b.r - a.r}!` : 'RANK UP!';
        box.classList.add('ranked'); sfx('levelup');
        if (typeof juiceShake === 'function') juiceShake(1);
        const r = lv.getBoundingClientRect();
        if (typeof juiceBurst === 'function') juiceBurst(r.left + r.width / 2, r.top + r.height / 2, { n: 16, cols: ['#ffe07a', '#ff9fca', '#fff'] });
        timers.push(setTimeout(() => { bar.style.width = Math.round(b.pct * 100) + '%'; }, 60));
      }, 520));
    }
  }

  // ---------------------------------------------------------------- boss quiz
  const wins = () => { const w = load('bossWins', {}); return w && typeof w === 'object' ? w : {}; };
  const cheerLine = (key) => pick(((BOSS_CHEERS[S.tutor] || BOSS_CHEERS.aoi)[key]) || ['']);
  function bossButton(l, allDone) {
    const w = wins()[l.id];
    return `<button type="button" class="btn sm sl-boss-btn ${w ? 'won' : ''}" data-sl-boss ${allDone ? '' : 'disabled title="Finish every part to unlock"'}>⚔ Boss quiz${w ? ' ✓' : ''}</button>`;
  }
  $('lxModal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sl-boss]');
    if (b && !b.disabled && typeof lxView !== 'undefined' && lxView) startBoss(lxView);
  });

  function bossPool(id) {
    const c = lxContent(id);
    const all = [];
    Object.keys(c.parts || {}).forEach(k => ((c.parts[k] || {}).quiz || []).forEach(q => { if (q && q.question) all.push(q); }));
    return all.sort(() => Math.random() - .5).slice(0, BOSS.questions);
  }

  function startBoss(id) {
    const entry = lxFind(id); if (!entry) return;
    const qs = bossPool(id);
    closeModals(); hideChoices(); stopSpeech();
    if (qs.length < 3) { showLine("This lesson doesn't have enough questions for a boss yet~ Replay a part first.", { expr: 'pout' }); return; }
    sessReset(); S.mode = 'quiz';
    const st = { i: 0, hp: qs.length, max: qs.length, lives: BOSS.lives, right: 0, crits: 0, answered: 0 };
    let iv = null, t0 = 0, limit = 14, done = false;
    const body = () => $('boardBody');
    const heartsHtml = () => Array.from({ length: BOSS.lives }, (_, k) => `<span class="${k < st.lives ? '' : 'lost'}">♥</span>`).join('');
    const arena = () => `<div class="sl-arena"><span class="sl-boss-name">⚔ ${esc(entry.title)}</span>
      <div class="sl-hp" role="img" aria-label="Boss health ${st.hp} of ${st.max}"><i style="width:${Math.round(100 * st.hp / st.max)}%"></i><b>${st.hp} / ${st.max}</b></div>
      <span class="sl-hearts" aria-label="${st.lives} hearts left">${heartsHtml()}</span></div>`;

    function ask() {
      if (st.lives <= 0) return end(false);
      if (st.i >= qs.length) return end(true);
      const q = qs[st.i]; done = false;
      limit = Math.max(6, Math.round(kqTime(q) * BOSS.timeScale));
      board.show('Boss quiz', `${st.i + 1} / ${qs.length}`); hideChoices();
      const typeLabel = q.type === 'tf' ? 'True or false' : q.type === 'type' ? 'Type the answer' : 'Multiple choice';
      let answers = '';
      if (q.type === 'type') answers = `<form class="kq-type" autocomplete="off"><input type="text" maxlength="60" placeholder="Type your answer…" aria-label="Your answer"><button type="submit" class="btn-primary">Strike</button></form>`;
      else {
        const order = q.options.map((_, k) => k); if (q.type !== 'tf') order.sort(() => Math.random() - .5);
        answers = `<div class="kq-tiles ${q.type === 'tf' ? 'two' : ''}">${order.map((k, n) => { const sh = q.type === 'tf' ? KQ_SHAPES[n === 0 ? 1 : 0] : KQ_SHAPES[n % 4]; return `<button type="button" class="kq-tile ${sh.c}" data-k="${k}" style="animation-delay:${.05 * n}s">${sh.svg}<span>${esc(q.options[k])}</span></button>`; }).join('')}</div>`;
      }
      body().innerHTML = `<div class="kq sl-boss">${arena()}<div class="kq-top"><span class="kq-kind">${typeLabel}</span><span class="kq-pts">${limit}s · no hints</span></div>
        <div class="kq-q">${esc(q.question)}</div><div class="kq-bar"><i></i></div>${answers}<div class="kq-flash" aria-live="polite"></div></div>`;
      showLine(q.question, { expr: 'smug', speakIt: true });
      sfx('whoosh');
      body().querySelectorAll('.kq-tile').forEach(b => b.onclick = () => strike(q, +b.dataset.k, b));
      const form = body().querySelector('.kq-type');
      if (form) { const inp = form.querySelector('input'); setTimeout(() => inp.focus(), 60); form.onsubmit = (e) => { e.preventDefault(); if (inp.value.trim()) strike(q, inp.value, null); }; }
      t0 = performance.now();
      clearInterval(iv);
      const bar = body().querySelector('.kq-bar i');
      iv = setInterval(() => {
        if (done) return clearInterval(iv);
        const left = 1 - (performance.now() - t0) / (limit * 1000);
        if (bar) { bar.style.transform = `scaleX(${Math.max(0, left)})`; bar.classList.toggle('low', left < .25); }
        if (left <= 0) { clearInterval(iv); strike(q, null, null, true); }
      }, 50);
    }

    function strike(q, val, btn, timeout = false) {
      if (done) return; done = true; clearInterval(iv);
      const el = (performance.now() - t0) / 1000;
      const ok = !timeout && (q.type === 'type' ? kqTypedOk(q, val) : val === +q.answerIdx);
      body().querySelectorAll('.kq-tile').forEach(t => { t.disabled = true; const k = +t.dataset.k; if (k === +q.answerIdx) t.classList.add('right'); else if (t === btn) t.classList.add('wrong'); else t.classList.add('dim'); });
      const inp = body().querySelector('.kq-type input'); if (inp) { inp.disabled = true; body().querySelector('.kq-type button').disabled = true; }
      S.stats.answered++; if (ok) S.stats.correct++; save.stats();
      SESS.total++; if (ok) SESS.right++; st.answered++;
      if (typeof onAnswer === 'function') onAnswer(ok, btn); // juice.js: burst + combo
      sfx(ok ? 'correct' : 'wrong');
      st.i++;
      const fl = body().querySelector('.kq-flash');
      const arenaEl = body().querySelector('.sl-arena');
      if (ok) {
        const crit = el < limit * BOSS.critFrac;
        st.right++; st.hp--; if (crit) st.crits++;
        addYen(qPay('boss|' + q.question, crit ? 90 : 60)); addBond(2); addXp(crit ? 10 : 8);
        fl.innerHTML = `<b>${crit ? 'Critical hit!' : 'Hit!'}</b><span>Boss ${st.hp} / ${st.max}</span>`;
        fl.className = 'kq-flash on good' + (crit ? ' sl-crit' : '');
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => fl.classList.remove('on'), 1700); // no keyframes under reduced motion: hide it ourselves
        const hp = arenaEl.querySelector('.sl-hp');
        hp.querySelector('i').style.width = Math.round(100 * st.hp / st.max) + '%'; hp.querySelector('b').textContent = `${st.hp} / ${st.max}`;
        hp.classList.remove('sl-hit'); void hp.offsetWidth; hp.classList.add('sl-hit');
        if (typeof juiceShake === 'function') juiceShake(crit ? 2 : 1);
        const r = hp.getBoundingClientRect();
        if (typeof juiceBurst === 'function') juiceBurst(r.left + r.width * (st.hp / st.max), r.top + r.height / 2, { n: crit ? 22 : 12, cols: crit ? ['#ffe07a', '#ff9f1a', '#fff'] : ['#ff9fca', '#fff'] });
        hop(); emote(crit ? 'sparkle' : pick(['sparkle', 'heart']));
        showLine(cheerLine(crit ? 'crit' : 'hit'), { expr: pick(['impressed', 'laughing', 'wink']), onNext: ask });
      } else {
        st.lives--;
        if (q.type !== 'type') noteMistake(q); // feeds the spaced-repetition review deck
        const ansText = q.type === 'type' ? q.answer : q.options[+q.answerIdx];
        fl.innerHTML = `<b>${timeout ? "Time's up!" : 'Blocked!'}</b><span>Answer: ${esc(ansText)}</span>`;
        fl.className = 'kq-flash on bad';
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => fl.classList.remove('on'), 1700); // no keyframes under reduced motion: hide it ourselves
        const h = arenaEl.querySelector('.sl-hearts'); h.innerHTML = heartsHtml();
        const lost = h.children[st.lives]; if (lost) lost.classList.add('sl-pop');
        if (typeof juiceShake === 'function') juiceShake(1);
        emote('sweat');
        showLine(`${timeout ? 'Too slow~ ' : ''}${whyOf(q) || L('wrong')}`, { expr: timeout ? 'pout' : 'explaining', onNext: ask });
        if (st.lives > 0) setTimeout(() => aside(cheerLine(st.lives === 1 ? 'last' : 'miss'), { voice: false }), 500);
      }
    }

    function end(won) {
      clearInterval(iv); done = true; S.mode = 'idle';
      const w = wins(), first = won && !w[entry.id];
      if (won) {
        addYen(first ? BOSS.yen : Math.round(BOSS.yen * REPLAY_RATE)); addBond(BOSS.bond); // replays pay a quarter addXp(BOSS.xp);
        w[entry.id] = { ts: Date.now(), best: Math.max((w[entry.id] || {}).best || 0, st.right) }; store('bossWins', w);
        if (first) { S.tickets = (S.tickets || 0) + 1; if (typeof saveTix === 'function') saveTix(); else store('tickets', S.tickets); }
        sfx('levelup'); hop(); emote('party'); heartsUp(6);
        if (typeof juiceShake === 'function') juiceShake(2);
        const r = $('board').getBoundingClientRect();
        if (typeof juiceBurst === 'function') juiceBurst(r.left + r.width / 2, r.top + r.height / 2, { n: 34, cols: ['#ffe07a', '#ff9fca', '#9fd5ff', '#fff'], dist: 160 });
      } else { emote('sweat'); }
      board.show('Boss quiz', won ? 'Cleared' : 'Defeated');
      board.text(`<div class="kq-end sl-end ${won ? 'won' : 'lost'}"><small>${esc(entry.title)}</small><b>${won ? 'BOSS DEFEATED' : 'YOU WERE DEFEATED'}</b><em>${st.right} / ${st.answered} correct · ${st.crits} critical · ${st.lives} ♥ left</em></div>`);
      showLine(cheerLine(won ? 'win' : 'lose'), { expr: won ? 'laughing' : 'pout', onNext: async () => {
        const rows = [['Correct', `${st.right} / ${st.answered}`], ['Hearts left', `${st.lives} / ${BOSS.lives}`], ['Critical hits', `${st.crits}`], ['Yen earned', fmtYen(SESS.yen)], ['Bond', `+${SESS.bond}`]];
        if (first) rows.push(['Gacha ticket', '+1 (first clear)']);
        if (won && typeof crystalAward === 'function') { const c = crystalAward({ id: entry.id + ':boss', pct: 100 * st.right / Math.max(1, st.answered), total: st.answered, first }); if (c) rows.push(c); } // crystal shards (extras.js)
        await showResults({ kicker: won ? 'Boss defeated' : 'Boss quiz', title: entry.title, grade: won ? gradeOf(st.right / Math.max(1, st.answered)) : 'C', rows });
        afterReward(() => openLessons(entry.id));
      } });
    }

    board.show('Boss quiz', entry.title);
    body().innerHTML = `<div class="kq sl-boss sl-intro">${arena()}<div class="kq-q">A boss blocks the way!</div><div class="sl-rules">${qs.length} questions · ${BOSS.lives} hearts · less time · no hints</div></div>`;
    sfx('thunder'); if (typeof juiceShake === 'function') juiceShake(2);
    showLine(cheerLine('start'), { expr: 'smug', onNext: ask });
  }

  return { onSessReset, resultsExtra, bossButton, startBoss, rankOf };
})();
function onSessReset() { STUDYLOOP.onSessReset(); }
function resultsExtra(el, grade) { STUDYLOOP.resultsExtra(el, grade); }
function bossButton(l, allDone) { return STUDYLOOP.bossButton(l, allDone); }
