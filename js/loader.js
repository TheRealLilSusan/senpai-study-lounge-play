/* Senpai Study Lounge — loading scene (v16): pink dusk sky, crescent moon, Aoi's silhouette reading a glowing book.
   Study doodles appear one by one as loading progresses (one per 10%), then float gently. The bar shows real progress. */
'use strict';
const ReaderLoader = (() => {
  const INK = '#ffe3ec';
  // 24×24 line icons, in the order they appear
  const ICONS = [
    ['A', 66, 20, '<text x="12" y="18" text-anchor="middle" font-size="17" font-weight="800">A</text>'],
    ['pencil', 58, 30, '<path d="M5 19l2.5-.6L18 7.9 16.1 6 5.6 16.5 5 19z"/><path d="M14.6 7.5l1.9 1.9"/>'],
    ['plane', 82, 10, '<path d="M3 11.5L21 4l-5.5 16-3.4-6.6L3 11.5z"/><path d="M12.1 13.4L21 4"/>'],
    ['notebook', 76, 33, '<rect x="6" y="4" width="13" height="16" rx="1.5"/><path d="M9 4v16M11.5 9h5M11.5 12h5"/>'],
    ['123', 62, 6, '<text x="12" y="16.5" text-anchor="middle" font-size="11" font-weight="800">123</text>'],
    ['ABC', 76, -4, '<text x="12" y="16.5" text-anchor="middle" font-size="10.5" font-weight="800">ABC</text>'],
    ['bulb', 89, 52, '<path d="M8.5 14.5a5.5 5.5 0 1 1 7 0c-.8.7-1 1.4-1 2.5h-5c0-1.1-.2-1.8-1-2.5z"/><path d="M9.8 20h4.4M12 3V1.5M5 6l-1-1M19 6l1-1"/>'],
    ['note', 87, 36, '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'],
    ['cap', 90, 17, '<path d="M2 9l10-4 10 4-10 4L2 9z"/><path d="M6 11v4c2.5 2 9.5 2 12 0v-4M20 10v5"/>'],
    ['math', 26, 2, '<path d="M5 7h5M7.5 4.5v5M14 7h5M5 15.5l4 4M9 15.5l-4 4M14 17.5h5"/><circle cx="16.5" cy="15" r=".6"/><circle cx="16.5" cy="20" r=".6"/>']
  ];
  const STARS = [[-46, -8, 1.6], [44, 6, 1.2], [-20, 30, 1], [62, -20, 1.3]];
  function mount(root) {
    const host = root.querySelector('.rd');
    const fill = root.querySelector('.rd-fill');
    if (!host.dataset.built) {
      host.dataset.built = '1';
      host.innerHTML = `
        <div class="rd-sky" aria-hidden="true">
          <svg class="rd-moon" viewBox="-60 -40 120 80"><defs>
            <mask id="rdCres"><rect x="-60" y="-40" width="120" height="80" fill="#fff"/><circle cx="6" cy="-5" r="11" fill="#000"/></mask></defs>
            <circle r="12" fill="#fff1e6" mask="url(#rdCres)"/>
            ${STARS.map(([x, y, r], i) => `<circle class="rd-star" style="animation-delay:${i * .7}s" cx="${x}" cy="${y}" r="${r}" fill="#fff1e6"/>`).join('')}</svg>
        </div>
        <div class="rd-fig">
          <div class="rd-glow"></div>
          <img class="rd-girl" src="ui/aoi-reader.webp" alt="" draggable="false">
          ${ICONS.map(([k, x, y, d], i) => `<svg class="rd-ic" data-i="${i}" viewBox="0 0 24 24" style="left:${x}%;top:${y}%;--d:${(i % 4) * .45}s" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g class="rd-icg">${d.replace(/<text /g, `<text fill="${INK}" stroke="none" font-family="'M PLUS Rounded 1c',system-ui,sans-serif" `)}</g></svg>`).join('')}
        </div>`;
    }
    // a few sparkles drift up from her book while it loads
    const fig = host.querySelector('.rd-fig');
    if (fig && !fig.querySelector('.rd-spark')) {
      for (let i = 0; i < 7; i++) {
        const s = document.createElement('i'); s.className = 'rd-spark';
        s.style.setProperty('--d', (i * .37).toFixed(2) + 's'); s.style.setProperty('--x', (Math.random() * 60 - 20).toFixed(0) + 'px');
        fig.appendChild(s);
      }
    }
    const icons = [...host.querySelectorAll('.rd-ic')];
    let iv = 0;
    const sync = () => {
      const pct = parseFloat(fill && fill.style.width) || 0;
      const n = Math.min(ICONS.length, Math.floor(pct / 10 + 1e-6));
      icons.forEach((el, i) => el.classList.toggle('on', i < n));
    };
    return {
      start() { icons.forEach(el => el.classList.remove('on')); sync(); clearInterval(iv); iv = setInterval(sync, 90); root.classList.add('rd-run'); },
      stop() { clearInterval(iv); root.classList.remove('rd-run'); }
    };
  }
  return { mount };
})();
