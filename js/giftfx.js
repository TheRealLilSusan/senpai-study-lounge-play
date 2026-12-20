/* Senpai Study Lounge — gift art + "receiving the present" animation.
   Gift icons: Gemini-drawn item art, one 4x3 sheet (gifts/gifts.webp, 320px cells) swapped into GIFT_ICONS, so the shop,
   collection, banner and gacha cards all show it with no other change.
   Giving a gift: the present drops into her hands, she hugs it (gifts/<girl>-hold.webp), opens it (gifts/<girl>-open.webp)
   and the gift rises out of the box with its rarity glow. Only in each girl's base look (the poses are drawn on that sprite);
   any other outfit gets the same drop + reveal without the pose change. It can't be skipped (owner, Dec 19): clicks and keys wait until it ends. */
(() => {
  const SHEET = 'gifts/gifts.webp', BOX = 'gifts/box.webp';
  const CELL = { milk: 0, cup: 1, bread: 2, pen: 3, ribbon: 4, cat: 5, book: 6, choco: 7, letter: 8, flower: 9, star: 10, heart: 11 };
  const cellOf = (g) => CELL[g.icon] != null ? CELL[g.icon] : 11;
  Object.keys(CELL).forEach(k => {
    const i = CELL[k], x = (i % 4) * 320, y = Math.floor(i / 4) * 320;
    GIFT_ICONS[k] = `<svg class="gift-art" x="0" y="0" width="64" height="64" viewBox="${x} ${y} 320 320"><image href="${SHEET}" width="1280" height="960"/></svg>`;
  });

  // sprite-space boxes (1280x1640 frame): where the present sits in the hold pose, and where the gift comes out of the open box
  const POSE = {
    aoi: { hold: 'gifts/aoi-hold.webp', open: 'gifts/aoi-open.webp', box: [672, 634, 289], mouth: [630, 560] },
    rin: { hold: 'gifts/rin-hold.webp', open: 'gifts/rin-open.webp', box: [552, 522, 210], mouth: [550, 452] },
    mio: { hold: 'gifts/mio-hold.webp', open: 'gifts/mio-open.webp', box: [630, 552, 265], mouth: [628, 462] }
  };
  const who = () => isMio() ? 'mio' : isAoi() ? 'aoi' : 'rin';
  const inBase = () => spriteOverride == null && (isMio() ? (S.mioOutfit || 'mio-base') === 'mio-base' : isAoi() ? S.outfit === OUTFITS[0].id : rinItem().sprite === TUTORS.rin.sprite);
  const warm = () => { const p = POSE[who()]; return Promise.all([preload(SHEET), preload(BOX), preload(p.hold), preload(p.open)]); };
  { const os = openShop; openShop = function (...a) { const r = os.apply(this, a); warm(); return r; }; }

  const RC = { R: '#7cc8ff', SR: '#c98bff', SSR: '#ffc94d' };
  const wait = (ms) => new Promise(r => setTimeout(r, ms * (window.GFX_SLOW || 1))); // GFX_SLOW: test hook to slow the timeline
  let busy = false;
  const giveNow = giveGift;
  giveGift = async function (id) {
    const g = GIFTS.find(x => x.id === id);
    if (busy || !g || !(S.giftInv[id] > 0)) return;
    busy = true;
    const amt = giftBond(g), girl = who(), base = inBase(), p = POSE[girl];
    closeModals(); stopSpeech();
    await Promise.race([warm(), wait(900)]);
    const wrap = $('charWrap'), R = () => wrap.getBoundingClientRect();
    const at = (sx, sy) => { const r = R(); return [r.left + sx / 1280 * r.width, r.top + sy / 1640 * r.height, r.width / 1280]; };
    const ov = document.createElement('div'); ov.id = 'giftFx'; ov.className = 'r-' + g.rar; ov.style.setProperty('--rc', RC[g.rar] || RC.R);
    const ci = cellOf(g);
    ov.innerHTML = `<div class="gfx-dim"></div><div class="gfx-rays"></div><div class="gfx-flash"></div>
      <img class="gfx-box" src="${BOX}" alt="" draggable="false">
      <div class="gfx-item"><i class="gfx-halo"></i><i class="gfx-art" style="background-position:${(ci % 4) * 100 / 3}% ${Math.floor(ci / 4) * 50}%"></i></div>
      <div class="gfx-tag"><span class="gfx-rar">${g.rar}</span><b>${esc(g.name)}</b><small>+${amt} bond</small></div>
      <div class="gfx-sparks">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14 + Math.random() * 14}deg;--d:${60 + Math.random() * 90}px;--s:${.6 + Math.random() * .8};--t:${Math.random() * .25}s"></i>`).join('')}</div>`;
    document.body.appendChild(ov); document.body.classList.add('gfx-on');
    const box = ov.querySelector('.gfx-box'), item = ov.querySelector('.gfx-item'), tag = ov.querySelector('.gfx-tag'), rays = ov.querySelector('.gfx-rays'), flash = ov.querySelector('.gfx-flash'), sparks = ov.querySelector('.gfx-sparks');
    let done = false, skipped = false;
    const finish = (why) => { if (window.GFX_DEBUG) console.log('GFX finish', why, skipped);
      if (done) return; done = true;
      ov.classList.add('out'); document.body.classList.remove('gfx-on');
      if (base && spriteOverride && /^gifts\//.test(spriteOverride)) { spriteOverride = null; renderSprite(); }
      setTimeout(() => { ov.remove(); removeEventListener('keydown', keyEat, true); busy = false; giveNow(id); }, (skipped ? 120 : 380) * (window.GFX_SLOW || 1));
    };
    // the scene always plays to the end: clicks and keys are swallowed while it runs, nothing skips it
    const eat = (e) => { e.preventDefault(); e.stopPropagation(); };
    ov.addEventListener('pointerdown', eat); ov.addEventListener('click', eat);
    const keyEat = (e) => { if (document.body.contains(ov)) { e.preventDefault(); e.stopImmediatePropagation(); } else removeEventListener('keydown', keyEat, true); };
    addEventListener('keydown', keyEat, true);
    const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
    // 1) the present drops into her hands
    const [bx, by, k] = at(p.box[0], p.box[1]);
    box.style.width = (p.box[2] * k) + 'px';
    place(box, bx, by);
    requestAnimationFrame(() => { ov.classList.add('in'); box.classList.add('drop'); });
    sfx('whoosh');
    await wait(720); if (done) return;
    sfx('land');
    if (base) { spriteOverride = p.hold; await renderSprite(); if (done) return; box.classList.add('gone'); hop(); emote('heart'); }
    else { box.classList.add('wiggle'); emote('heart'); }
    await wait(base ? 1050 : 900); if (done) return;
    // 2) she opens it: flash, glow and the gift rises out of the box
    const [mx, my] = at(p.mouth[0], p.mouth[1]);
    const r = R(), size = Math.min(r.width * .3, window.innerHeight * .3, 300);
    // the gift flies up out of the box and settles beside her shoulder, so her face stays in view
    const dx = -Math.min(size * 1.05, r.width * .34), rise = -size * .42, fx = mx + dx, fy = my + rise;
    place(flash, mx, my); place(rays, fx, fy); place(sparks, fx, fy);
    if (base) { spriteOverride = p.open; renderSprite(); } else box.classList.add('pop');
    flash.classList.add('go'); sfx('chime');
    item.style.width = item.style.height = size + 'px';
    item.style.setProperty('--dx', dx + 'px'); item.style.setProperty('--rise', rise + 'px');
    place(item, mx, my);
    await wait(120); if (done) return;
    rays.classList.add('go'); item.classList.add('go'); sparks.classList.add('go');
    sfx(g.rar === 'SSR' ? 'pullSSR' : g.rar === 'SR' ? 'pullSR' : 'pullR');
    if (g.rar === 'SSR') heartsUp(6);
    await wait(380); if (done) return;
    place(tag, fx, Math.min(window.innerHeight - 60, fy + size * .5 + 10)); tag.classList.add('go');
    await wait(g.rar === 'SSR' ? 2200 : 1800);
    finish();
  };
})();
