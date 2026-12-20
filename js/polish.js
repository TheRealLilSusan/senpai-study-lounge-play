/* v19 polish: one soft click on every press.
   The tear shockwave, hanko ink splatter and loader sparkles that used to live here now sit inside
   foilShards / hankoOn (extras.js) and ReaderLoader.mount (loader.js). */
'use strict';

// feel: one soft click on every press. A button whose handler already plays a sound stays silent (AUDIO.sfx sets pressSfxed)
document.addEventListener('click', () => { pressSfxed = false; }, true);
document.addEventListener('click', (e) => {
  if (pressSfxed || e.target.tagName === 'INPUT') return;
  const t = e.target.closest && e.target.closest('button,[role=button],.tile,.item,label.toggle');
  if (t && t.id !== 'dlg' && !t.disabled && !t.closest('#dlg')) AUDIO.pressClick();
});
