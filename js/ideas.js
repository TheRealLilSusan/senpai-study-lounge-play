/* Village ideas approved by owner (Dec 18-19): keyboard quiz answers, hover reaction, favourite gift per girl, focus mode.
   Lines approved by owner Dec 19. */
(() => {
  const today = () => new Date().toDateString();

  // 1) Keyboard quiz: keys 1-4 pick the answer tiles (numbers drawn by css/ideas.css)
  addEventListener('keydown', (e) => {
    if (S.mode !== 'quiz' || /INPUT|TEXTAREA/.test(document.activeElement.tagName) || e.repeat) return;
    const t = document.querySelectorAll('#boardBody .kq-tile')[+e.key - 1];
    if (t && !t.disabled) { e.preventDefault(); t.click(); }
  });

  // 2) Hover reaction: rest the mouse on her for 2 s, at most 3 times a day
  const HOVER = {
    aoi: ["Eyes on the board, kouhai~", "Staring again? …I don't mind.", "You're cute when you get distracted~"],
    rin: ["Focus. …You can look later.", "Is there something on my face?", "Hmph. Pay attention to the lesson."],
    mio: ["Ehehe, you're staring~", "Hi hi! Did you need something?", "If you keep looking I'll get shy!"],
  };
  let hoverT = null;
  const wrap = $('charWrap');
  wrap.addEventListener('pointerenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => {
    const h = load('hoverDay', { d: '', n: 0 }); if (h.d !== today()) { h.d = today(); h.n = 0; }
    if (h.n >= 3 || S.mode !== 'idle' || document.querySelector('.modal:not(.hidden), #giftFx')) return;
    h.n++; store('hoverDay', h); setExpr('blush'); aside(pick(HOVER[S.tutor] || HOVER.aoi));
  }, 2000); });
  wrap.addEventListener('pointerleave', () => clearTimeout(hoverT));

  // 3) Favourite gift per girl: double bond and a special line
  const FAV = { aoi: 'melonpan', rin: 'coffee', mio: 'plush' };
  const FAV_LINE = {
    aoi: "M-melon pan?! You remembered it's my favourite… I'm keeping you forever~",
    rin: "Canned coffee. …You noticed what I drink. That's annoyingly sweet.",
    mio: "A kitty!! How did you know?! I'm hugging it all night~",
  };
  let favHit = false;
  const gb = giftBond;
  giftBond = function (g) { const fav = g && FAV[S.tutor] === g.id; if (giving) favHit = fav; return gb(g) * (fav ? 2 : 1); };
  // the gift list also calls giftBond to show +bond, so only a real give may arm the favourite line
  let giving = false; const gg = giveGift;
  giveGift = function (...a) { giving = true; try { return gg.apply(this, a); } finally { giving = false; } };
  const ab = addBond;
  addBond = function (...a) { const r = ab.apply(this, a); if (favHit) { favHit = false; store('favFound_' + S.tutor, 1); setTimeout(() => aside(FAV_LINE[S.tutor]), 2600); } return r; };
  window.giftIsFav = (id) => FAV[S.tutor] === id && !!load('favFound_' + S.tutor, 0);

  // 4) Focus mode: during a Pomodoro focus block the HUD and menu slide away and the room dims; F toggles it
  let focusOn = load('focusMode', 1);
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'f' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && timerFocusing()) { focusOn = focusOn ? 0 : 1; store('focusMode', focusOn); toast(focusOn ? 'Focus mode on (F to toggle)' : 'Focus mode off'); } });
  setInterval(() => document.body.classList.toggle('focus-mode', !!focusOn && timerFocusing()), 1000);
})();
