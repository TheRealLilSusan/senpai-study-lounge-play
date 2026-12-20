/* Senpai Study Lounge — v17 tidy-up: optional menus can be put away, and the whiteboard stays below the top-right menu.
   Menus that are only suggestions call showChoices(items, { optional: true }) (core.js); story and quiz-answer
   choices never do, so they can't be put away. */
'use strict';

// the "Options" pill next to Auto / Log / Hide brings a put-away menu back
const optPill = document.createElement('button');
optPill.type = 'button'; optPill.id = 'qOpts'; optPill.className = 'qb opts hidden';
optPill.innerHTML = '<span aria-hidden="true">☰</span> Options';
optPill.title = 'Show her suggestions again';
$('quick').insertBefore(optPill, $('quick').firstChild);
optPill.onclick = (e) => { e.stopPropagation(); unparkChoices(); };

function parkChoices() {
  const box = $('choices');
  if (!box.classList.contains('opt') || box.classList.contains('hidden')) return;
  TIDY.parked = box._items;
  box.classList.add('hidden'); document.body.classList.remove('choosing');
  optPill.classList.remove('hidden');
  sfx('close'); boardPad();
}
function unparkChoices() {
  const items = TIDY.parked; if (!items) return;
  showChoices(items, { optional: true });
  sfx('open');
}

// clicking the classroom (not a button, not the dialogue) or pressing Esc puts an optional menu away
$('stage').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, input, textarea, #board')) return;
  parkChoices();
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (document.querySelector('.modal:not(.hidden), .drawer:not(.hidden)')) return;
  parkChoices();
});
addEventListener('resize', () => requestAnimationFrame(boardPad));

// v18: keep the whiteboard below the top-right menu, whatever height that menu ends up
function boardTop() {
  const tr = $('topRight'); if (!tr) return;
  document.body.style.setProperty('--board-top', Math.ceil(tr.getBoundingClientRect().bottom + 12) + 'px');
}
if (window.ResizeObserver && $('topRight')) new ResizeObserver(boardTop).observe($('topRight'));
addEventListener('resize', boardTop); boardTop();
