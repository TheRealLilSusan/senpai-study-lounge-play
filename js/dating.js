/* Senpai Study Lounge — dating depth: outfit reactions, jealousy when you come back, bond bar gain/tier-up
   animation, date events unlocked at bond levels, and the memory album (locked silhouettes for unowned cards).
   Data lives in data.js (OUTFIT_REACTIONS, JEALOUS_LINES, DATES). Hooks: systems.js wear*, openBond; main.js setTutor. */
'use strict';

const DATING = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- outfit reactions
  const kindOf = (id) => {
    if (/^(rin-|mio-)?swim-/.test(id)) return 'swim';
    if (/^(rin-|mio-)?night-/.test(id)) return 'night';
    if (/-?major-/.test(id)) return 'major';
    if (id === 'cozy' || id === 'weekend') return 'casual';
    if (id === 'yukata' || id === 'winter') return id;
    return 'base';
  };
  const ALL_WEAR = () => [...SWIMSUITS, ...RIN_SWIMSUITS, ...MIO_SWIMSUITS, ...NIGHTWEAR, ...RIN_NIGHTWEAR, ...MIO_NIGHTWEAR, ...AOI_VAL, ...RIN_VAL, ...MIO_VAL];
  function rarityOf(id) {
    const it = ALL_WEAR().find(x => x.id === id);
    if (it && it.rar) return it.rar;
    try { for (const k of ['beach', 'swim', 'rinswim', 'nightall', 'valentine']) { const p = bannerMonth()[k]; if (p && p.pool && p.pool[id]) return p.pool[id]; } } catch (e) {}
    return '';
  }
  function reaction(id) {
    const R = OUTFIT_REACTIONS[S.tutor]; if (!R) return '';
    if (Math.random() < .3) return ''; // keep her old generic lines in the mix
    const set = R[kindOf(id)] || R.base; if (!set) return '';
    const rar = rarityOf(id);
    if ((rar === 'SSR' || rar === 'UR') && R.rare && Math.random() < .6) return R.rare;
    return pick(set);
  }

  // ---------------------------------------------------------------- jealousy
  const seen = load('dtLastWith', {}); // tutor -> last time you studied with her
  let since = Date.now();
  function onSwitch(prev, id) {
    const now = Date.now(), spent = now - since; since = now;
    if (prev && TUTORS[prev]) { seen[prev] = now; store('dtLastWith', seen); }
    const before = seen[id]; seen[id] = now; store('dtLastWith', seen);
    if (!prev || !TUTORS[prev] || !before) return;                 // first time meeting her: no line
    if (spent < JEALOUS_MIN_MS || tierOf() < JEALOUS_TIER) return;
    const lines = JEALOUS_LINES[id]; if (!lines) return;
    const text = pick(lines).replace(/%o/g, TUTORS[prev].name);
    setTimeout(() => { if (S.tutor !== id) return; try { setExpr('pout'); } catch (e) {} aside(text); emote('blush'); }, 1300);
  }

  // ---------------------------------------------------------------- bond bar: gain glow + tier-up flourish
  let lastTutor = null, lastBond = null, lastTier = null;
  function watchBond() {
    const card = $('bondCard'), fill = $('bcFill'); if (!card || !fill) return;
    const check = () => {
      const b = bond(), t = tierOf(b);
      if (lastTutor === S.tutor && lastBond != null) {
        if (t > lastTier) tierUp(card, t);
        else if (b > lastBond) gain(card);
      }
      lastTutor = S.tutor; lastBond = b; lastTier = t;
    };
    new MutationObserver(check).observe(fill, { attributes: true, attributeFilter: ['style'] });
    new MutationObserver(check).observe($('bcLevel'), { childList: true, characterData: true, subtree: true });
    check();
  }
  function replay(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['_' + cls]); el['_' + cls] = setTimeout(() => el.classList.remove(cls), ms); }
  function gain(card) { replay(card, 'dt-gain', 900); }
  function tierUp(card, t) {
    replay(card, 'dt-tier', 1600);
    if (RM) return;
    const r = card.getBoundingClientRect();
    const ring = document.createElement('i'); ring.className = 'dt-ring';
    ring.style.left = (r.left + 34) + 'px'; ring.style.top = (r.top + r.height / 2) + 'px';
    document.body.appendChild(ring); setTimeout(() => ring.remove(), 1200);
    if (typeof juiceBurst === 'function') juiceBurst(r.left + 34, r.top + r.height / 2, { n: 18, cols: [BOND_TIERS[t] ? BOND_TIERS[t].color : '#ff7eb6', '#fff', '#ffd36e'] });
  }

  // ---------------------------------------------------------------- dates
  // date spots: walk = dry night street, Gemini spots (scenes.js) by name, else the classroom at that time
  const walkBg = () => (typeof SCENES !== 'undefined' && SCENES.bg('street-clear-night')) || 'bg/street-night.webp';
  const dateBg = (d) => (d.bg && typeof SCENES !== 'undefined' && SCENES.bg(d.bg)) || (d.place === 'walk' ? walkBg() : (BACKGROUNDS.classroom[d.time] || BACKGROUNDS.classroom.morning));
  const doneDates = () => { const d = load('datesDone', {}); return d && typeof d === 'object' ? d : {}; };
  const dateKey = (who, id) => who + ':' + id;
  function renderDates(t) {
    let box = $('dtDates');
    if (!box) { box = document.createElement('div'); box.id = 'dtDates'; $('bondTop').after(box); }
    const done = doneDates(), list = (DATES[S.tutor] || []).filter(d => !d.random || done[dateKey(S.tutor, d.id)]), name = TUTORS[S.tutor].name; // random dates show here once they've happened
    box.innerHTML = `<div class="dt-head"><h3>Dates with ${esc(name)}</h3><button type="button" class="btn sm" data-album>Memory album</button></div>
      <div class="dt-row">${list.map(d => {
        const open = t >= d.tier, was = done[dateKey(S.tutor, d.id)];
        const bg = dateBg(d);
        return `<button type="button" class="dt-card ${open ? '' : 'locked'} ${was ? 'done' : ''}" data-date="${d.id}" ${open ? '' : 'disabled'} style="--bg:url(${new URL(bg, document.baseURI).href})">
          <span class="dt-title">${esc(d.title)}</span><span class="dt-meta">${open ? (was ? 'Replay' : `New · +${DATE_BOND} bond`) : `Unlocks at Lv ${d.tier} · ${esc(BOND_TIERS[d.tier].name)}`}</span></button>`;
      }).join('')}</div>`;
  }
  function startDate(id) {
    const who = S.tutor, d = (DATES[who] || []).find(x => x.id === id); if (!d || tierOf() < d.tier) return;
    closeModals(); stopSpeech(); hideChoices();
    const prev = { location: S.location, mode: S.timeMode }, boardOn = !$('board').classList.contains('hidden');
    const bg = dateBg(d), spot = d.bg || d.place === 'walk';
    if (spot) BACKGROUNDS.datewalk = { morning: bg, sunset: bg, night: bg };
    loadScene(() => { board.hide(); S.location = spot ? 'datewalk' : 'classroom'; S.timeMode = d.time; renderScene(true); }, [bg]).then(() => {
      toast(`Date · ${d.title}`, 3000); sfx('heart');
      const finish = () => {
        const done = doneDates(), k = dateKey(who, d.id), first = !done[k];
        done[k] = Date.now(); store('datesDone', done);
        if (first && S.tutor === who) { addBond(DATE_BOND); toast(`New memory: ${d.title} with ${TUTORS[who].name}`, 3200); }
        heartsUp(6);
        loadScene(() => { S.location = prev.location; S.timeMode = prev.mode; renderScene(true); if (boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } })
          .then(() => (typeof afterReward === 'function' ? afterReward((typeof SCENES !== 'undefined' && SCENES.takeAfter()) || (() => {})) : null));
      };
      playScript(d.lines, () => {
        if (!d.choice) return finish();
        showChoices(d.choice.map(c => ({ tag: '♡', label: c.label, onClick: () => { hideChoices(); shy(); heartsUp(5); sfx('heart'); playScript(c.lines, finish); } })));
      });
    });
  }

  // ---------------------------------------------------------------- memory album
  let albumWho = 'aoi';
  function ensureAlbum() {
    if ($('albumModal')) return;
    const m = document.createElement('div');
    m.id = 'albumModal'; m.className = 'modal hidden'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'albumTitle');
    m.innerHTML = `<div class="sheet wide"><div class="sheet-head"><h2 id="albumTitle">Memory album</h2><button class="x" data-close aria-label="Close">×</button></div>
      <div class="tabs" role="tablist">${Object.keys(TUTORS).map(id => `<button role="tab" type="button" data-album-who="${id}">${esc(TUTORS[id].name)}</button>`).join('')}</div>
      <div id="albumGrid"></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-album-who]'); if (b) { albumWho = b.dataset.albumWho; sfx('select'); renderAlbum(); } });
  }
  const hasArt = (src) => typeof ART === 'undefined' || ART.has(src);
  function cardsFor(who) {
    const S2 = (o) => ({ ...o, rar: o.rar || rarityOf(o.id) || 'R' });
    if (who === 'aoi') return [
      ['Shop outfits', OUTFITS.filter(o => o.tier > 0).map(o => ({ ...o, rar: '' })), (id) => S.owned.includes(id)],
      ['Swimsuits', SWIMSUITS.map(S2), (id) => (S.swims || []).includes(id)],
      ['Nightwear', NIGHTWEAR.filter(n => hasArt(n.sprite)).map(S2), (id) => (S.nights || []).includes(id)]];
    if (who === 'rin') return [
      ['Swimsuits', RIN_SWIMSUITS.filter(n => hasArt(n.sprite)).map(S2), (id) => S.rinOwned.includes(id)],
      ['Nightwear', RIN_NIGHTWEAR.filter(n => hasArt(n.sprite)).map(S2), (id) => S.rinNights.includes(id) || S.rinOwned.includes(id)]];
    return [
      ['Swimsuits', MIO_SWIMSUITS.filter(n => hasArt(n.sprite)).map(S2), (id) => S.mioOwned.includes(id)],
      ['Nightwear', MIO_NIGHTWEAR.filter(n => hasArt(n.sprite)).map(S2), (id) => S.mioOwned.includes(id)]];
  }
  function renderAlbum() {
    ensureAlbum();
    document.querySelectorAll('#albumModal [data-album-who]').forEach(b => b.classList.toggle('on', b.dataset.albumWho === albumWho));
    const done = doneDates(), dates = DATES[albumWho] || [];
    const lvl = (() => { try { return tierOf(S.bond[albumWho] || 0); } catch (e) { return 0; } })();
    let have = 0, total = 0;
    let html = `<h3 class="grid-h">Date memories <span>${dates.filter(d => done[dateKey(albumWho, d.id)]).length} / ${dates.length}</span></h3><div class="dt-row album">`;
    html += dates.map(d => {
      const got = done[dateKey(albumWho, d.id)];
      const bg = dateBg(d);
      return `<div class="dt-card mem ${got ? 'done' : 'locked'}" style="--bg:url(${new URL(bg, document.baseURI).href})"><span class="dt-title">${got ? esc(d.title) : '???'}</span><span class="dt-meta">${got ? new Date(got).toLocaleDateString() : lvl >= d.tier ? 'Not yet' : `Lv ${d.tier}`}</span></div>`;
    }).join('') + '</div>';
    cardsFor(albumWho).forEach(([title, list, owns]) => {
      const n = list.filter(x => owns(x.id)).length; have += n; total += list.length;
      html += `<h3 class="grid-h">${esc(title)} <span>${n} / ${list.length}</span></h3><div class="dt-cards">`;
      html += list.map(x => {
        const own = owns(x.id);
        return `<div class="item rare ${x.rar ? 'r-' + x.rar : ''} ${own ? '' : 'dt-sil'}"><div class="art tall"><img src="${x.sprite}" alt="" loading="lazy" decoding="async">${x.rar ? `<span class="rar-chip r-${x.rar}">${x.rar}</span>` : ''}${own ? '' : '<span class="dt-q">?</span>'}</div><b>${own ? esc(x.name) : '???'}</b></div>`;
      }).join('') + '</div>';
    });
    $('albumGrid').innerHTML = `<p class="dt-total">${have} of ${total} cards collected</p>` + html;
  }
  function openAlbum() { albumWho = S.tutor; renderAlbum(); openModal('albumModal'); }

  document.addEventListener('click', (e) => {
    const d = e.target.closest('#dtDates [data-date]'); if (d && !d.disabled) { sfx('select'); return startDate(d.dataset.date); }
    if (e.target.closest('#dtDates [data-album]')) openAlbum();
  });
  watchBond();

  return { reaction, onSwitch, renderDates, startDate, openAlbum, renderAlbum, kindOf };
})();

function outfitReaction(id) { return DATING.reaction(id); }
function onTutorSwitch(prev, id) { DATING.onSwitch(prev, id); }
function onOpenBond(t) { DATING.renderDates(t); }


// scenes.js: Gemini backgrounds + event art, the bento lunch, the hot spring trip and random dates after bond Lv 3.
// File cap: all new art lives in bg/pack-a.webp and bg/pack-b.webp. Each cell is cut once into a blob: URL the game uses like a file.
// Console test hooks (the dev cheat menu is left alone): SCENES.play('bento' | 'onsen' | 'date'), SCENES.ready.
const SCENES = (() => {
  // two sheets to stay under the file cap: pack-a = 8 backgrounds (4x2 of 1920x1080); pack-b = 6 backgrounds + a row of 6 poses (1280x1640, transparent)
  const SHEETS = {
    'bg/pack-a.webp': ['rooftop-day', 'rooftop-sunset', 'rooftop-night', 'park-day', 'library-day', 'library-sunset', 'cafe-day', 'cafe-night'].map((n, i) => [n, (i % 4) * 1920, Math.floor(i / 4) * 1080, 1920, 1080, 'image/jpeg']),
    'bg/pack-b.webp': [...['festival-night', 'onsen-evening', 'aquarium', 'beach-night', 'apartment-sunset', 'street-clear-night'].map((n, i) => [n, (i % 4) * 1920, Math.floor(i / 4) * 1080, 1920, 1080, 'image/jpeg']),
      ...['aoi-bento', 'rin-bento', 'mio-bento', 'aoi-onsen', 'rin-onsen', 'mio-onsen'].map((n, i) => [n, i * 1280, 2160, 1280, 1640, 'image/webp'])]
  };
  const URLS = {};
  // sweep Dec 20: decode each sheet off the main thread (fetch + createImageBitmap) and slice from the bitmap.
  // The old <img> + drawImage path decoded the 29-megapixel sheets on the main thread: a 4 s and a 2.7 s freeze on the loading screen.
  const slice = async (im, cells) => { // one cell per task, so slicing never freezes the page for long
    for (const [n, x, y, w, h, type] of cells) {
      await new Promise((r) => setTimeout(r, 0));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, w, h);
      await new Promise((r) => c.toBlob((bl) => { if (bl) URLS[n] = URL.createObjectURL(bl); r(); }, type, 0.92));
    }
  };
  const cutOld = (src, cells) => new Promise((res) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => slice(im, cells).then(res);
    im.onerror = () => res(); // missing sheet: the old art stays in place
    im.src = src;
  });
  const cut = (src, cells) => (typeof createImageBitmap !== 'function' ? cutOld(src, cells)
    : fetch(src).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => createImageBitmap(b))
      .then((bm) => slice(bm, cells).then(() => bm.close && bm.close()))
      .catch(() => cutOld(src, cells)));
  // start once the loading screen is gone, so the two big sheets don't hold up the first background or the title
  const afterBoot = () => new Promise((r) => {
    let n = 0; const go = () => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 2000 }) : setTimeout(r, 300));
    const iv = setInterval(() => { const ld = document.getElementById('loading'); if (!ld || ld.classList.contains('gone') || ++n > 60) { clearInterval(iv); go(); } }, 250);
  });
  const bg = (n) => URLS[n] || null;
  const pose = (n) => URLS[n] || null;

  // backgrounds the game already had a slot for, and the four places that were "Not open yet"
  function wire() {
    const B = BACKGROUNDS;
    if (bg('beach-night')) B.beach.night = bg('beach-night');
    if (bg('apartment-sunset')) B.apartment.sunset = bg('apartment-sunset');
    const set = (id, m, s, n) => { if (!bg(m)) return false; B[id] = { morning: bg(m), sunset: bg(s) || bg(m), night: bg(n) || bg(s) || bg(m) }; return true; };
    const open = {
      library: set('library', 'library-day', 'library-sunset', 'library-sunset'),
      rooftop: set('rooftop', 'rooftop-day', 'rooftop-sunset', 'rooftop-night'),
      cafe: set('cafe', 'cafe-day', 'cafe-night', 'cafe-night'),
      festival: set('festival', 'festival-night', 'festival-night', 'festival-night')
    };
    LOCATIONS.forEach((l) => { if (open[l.id]) delete l.soon; });
  }
  const ready = afterBoot().then(() => Promise.all(Object.entries(SHEETS).map(([src, cells]) => cut(src, cells)))).then(() => { wire(); if (typeof renderScene === 'function') renderScene(); if (typeof renderWardrobe === 'function') renderWardrobe(); window.dispatchEvent(new Event('ssl:scenes')); }); // renderScene: a save parked at the library/rooftop/cafe/festival showed the classroom until the next clock tick

  // ---------------------------------------------------------------- shared scene helpers
  const say = (lines) => new Promise((r) => playScript(lines, r));
  const pickOne = (items) => new Promise((r) => showChoices(items.map(([tag, label, lines]) => ({ tag, label, onClick: () => { hideChoices(); heartsUp(4); sfx('heart'); playScript(lines, r); } }))));
  const who = () => S.tutor; // 'aoi' | 'rin' | 'mio'
  const today = () => new Date().toDateString();
  const boardWasOn = () => !$('board').classList.contains('hidden');
  async function enter(bgName, time, poseName) {
    const url = bg(bgName); if (!url) return false;
    BACKGROUNDS.scene = { morning: url, sunset: url, night: url };
    const pre = { location: S.location, timeMode: S.timeMode, boardOn: boardWasOn() };
    S.mode = 'event'; sessReset(); stopSpeech(); hideChoices();
    await loadScene(() => { board.hide(); S.location = 'scene'; S.timeMode = time; spriteOverride = poseName ? pose(poseName) : null; renderScene(true); renderSprite(); }, [url, ...(poseName && pose(poseName) ? [pose(poseName)] : [])]);
    return pre;
  }
  async function leave(pre) {
    await loadScene(() => { spriteOverride = null; S.location = pre.location; S.timeMode = pre.timeMode; renderScene(true); renderSprite(); if (pre.boardOn) { $('board').classList.remove('hidden'); document.body.classList.add('board-on'); } });
    S.mode = 'idle';
  }
  const posing = (name) => { spriteOverride = pose(name); renderSprite(); };
  const relax = () => { spriteOverride = null; renderSprite(); };

  // ---------------------------------------------------------------- bento lunch on the rooftop (bond Lv 2+)
  const BENTO = {
    aoi: {
      offer: [{ text: "Ah, %n! Perfect timing. Come sit with me up here, the breeze is lovely." }, { text: "So… I may have made a little too much lunch this morning. By accident. Completely by accident~" }, { text: "Tamagoyaki, octopus sausages, broccoli so you stay healthy… Here. Say 'thank you, Aoi-sensei'." }],
      choice: [['♡', 'Thank you, Aoi-sensei', [{ expr: 'laughing', text: "Good student~ Now open wide. I'm kidding! …Mostly." }, { expr: 'blush', text: "…You actually like it? I woke up at six for— I mean, it was quick. Very quick." }]],
        ['✎', 'Did you make this for me?', [{ expr: 'blush', text: "F-for you? Don't be silly. I just happened to cut the sausages into little octopuses. For no one." }, { expr: 'smug', text: "…Okay, maybe for someone. Eat before I take it back~" }]]],
      after: [{ expr: 'smug', text: "Same time tomorrow? I'll make the rolled omelet sweeter. You looked like a sweet-omelet type." }]
    },
    rin: {
      offer: [{ text: "%n. You were going to eat convenience-store bread again. I saw the bag." }, { text: "That's 340 kilocalories of regret. So I prepared an alternative. Balanced protein, carbs, vegetables." }, { text: "It's a spare. I calculated portions wrong. Take it before I change my mind." }],
      choice: [['♡', "You never calculate wrong", [{ expr: 'pout', text: "…I'm choosing not to respond to that." }, { expr: 'blush', text: "The salmon is grilled with a little miso. You said once you liked miso. I may have written that down." }]],
        ['☺', "It's delicious, Rin", [{ expr: 'impressed', text: "Obviously. I followed the recipe to the gram." }, { expr: 'blush', text: "…Thank you. Nobody's ever said that to me about my cooking. Say it again, quieter." }]]],
      after: [{ expr: 'smug', text: "I'll make two again tomorrow. For accuracy. The sample size is too small." }]
    },
    mio: {
      offer: [{ text: "%n! Over here! I saved the sunny bench for us!" }, { text: "Ta-daaa! Momo made a two-layer bento! The rice ball has a little face, see? He's smiling at you!" }, { text: "Half is yours! I made the tamagoyaki into hearts but they kind of look like potatoes. Don't laugh!" }],
      choice: [['♡', 'The hearts are perfect', [{ expr: 'laughing', text: "Really?! Momo is going to make hearts every single day now. You can't stop me!" }, { expr: 'blush', text: "…Eat the strawberry last, okay? It's the best part. Like dessert. Like you— wait, no, forget that!" }]],
        ['☺', 'I feel bad eating his face', [{ expr: 'laughing', text: "Ahaha! Eat him gently! He'd want it that way!" }, { expr: 'thinking', text: "Next time I'll make one that looks like you. Then you can eat yourself! …That sounded weird." }]]],
      after: [{ expr: 'laughing', text: "This was the best lunch ever. Let's do bento dates every week! I'm writing it in my planner. In pen!" }]
    }
  };
  function bentoEligible() {
    if (tierOf() < 2 || !pose(who() + '-bento') || !bg('rooftop-day')) return false;
    const seen = load('bentoSeen', {});
    if (!seen[who()]) return true;
    return load('sceneDay', '') !== today() && sceneTime() === 'morning' && Math.random() < 0.15;
  }
  async function bento(then) {
    const w = who(), B = BENTO[w], first = !load('bentoSeen', {})[w];
    const pre = await enter('rooftop-day', 'morning', null); if (!pre) return then();
    store('sceneDay', today());
    toast('Lunch on the rooftop', 2600);
    await say([B.offer[0]]);
    posing(w + '-bento'); shy(); sfx('heart');
    await say(B.offer.slice(1));
    relax();
    await pickOne(B.choice);
    await say(B.after);
    addBond(first ? 15 : 6);
    if (first) { const seen = load('bentoSeen', {}); seen[w] = Date.now(); store('bentoSeen', seen); }
    await showResults({ kicker: 'Rooftop lunch', title: `${TUTORS[w].name} made you a bento`, grade: 'A', rows: [['Bond', `+${SESS.bond}`]] });
    await leave(pre); then();
  }

  // ---------------------------------------------------------------- hot spring trip (bond Lv 4+, after her storm night)
  const ONSEN = {
    aoi: {
      intro: ["Surprise~ The faculty raffle prize was a night at a hot spring inn. Two tickets. And I only know one person who studies hard enough to deserve the second.", "Separate baths, obviously! I'm a teacher. …Meet me by the outdoor bath after, though. The view is supposed to be amazing."],
      towel: ["Oh! %n! I didn't think you'd be out already—", "D-don't stare! It's a perfectly normal towel. Everyone wears one here. Totally normal!", "…It's a little cold out here. Talk to me while the steam warms up, okay?"],
      choice: [['☾', 'The stars are beautiful', ["They are. You can't see them like this in the city.", "…I'm glad it's you I'm looking at them with. There. I said something embarrassing. Your turn."]],
        ['♡', 'You look really pretty tonight', ["Wh— with my hair all messy and a towel on my head?", "…You really mean that. Your face says so. Gosh, you're going to make me dizzier than the hot water."]]],
      end: ["Let's come back in the spring. When the cherry trees bloom. Promise me, %n~"]
    },
    rin: {
      intro: ["I won two nights at a hot spring inn in the department lottery. Statistically improbable.", "I'm bringing you because the booking is for two and wasting it would be inefficient. Separate baths. Obviously."],
      towel: ["…%n. You're early. I scheduled this for nine.", "I said DON'T LOOK. This towel is regulation size. It is doing its job. Stop analysing it.", "…The water's 41 degrees. Optimal. Sit over there. Not too close. …That's too far. Fine. There."],
      choice: [['☾', 'Want to name the stars again?', ["That one is Vega. The bright one. It's 25 light years away.", "…That's how far I used to feel from everyone. It doesn't feel that far tonight."]],
        ['♡', "You're blushing, Rin", ["It's the steam. Vasodilation. It's a known physiological effect.", "…It's not the steam. Don't make me say it twice."]]],
      end: ["We're doing this again. I've already pencilled in a date. In ink, actually."]
    },
    mio: {
      intro: ["%n!! Guess what! My aunt runs a hot spring inn and she gave me tickets! For two! Let's go let's go let's go!", "There's an outdoor bath and snow and they bring you pudding after! Separate baths though, okay? Momo is a proper lady."],
      towel: ["Ehehe, look! I brought Mr. Ducky! He's my bath buddy!", "Hm? Why is your face so red? …OH. Oh no, it's just a towel! It's a big towel! You can't see anything! …Right?!", "Okay okay, we're friends, this is fine, we're just two friends and a duck enjoying the steam!"],
      choice: [['☺', 'Mr. Ducky is very handsome', ["He says thank you! He also says you're handsome. Mr. Ducky has good taste!", "…Momo agrees with Mr. Ducky. Just so you know."]],
        ['☾', 'This is really nice, Momo', ["It is, isn't it? Snow and stars and warm water and you…", "I think this might be my favourite day ever. Don't tell my diary, it'll get jealous."]]],
      end: ["Pudding time! I'm getting the extra-big one and you're helping me finish it!"]
    }
  };
  function onsenEligible() {
    if (tierOf() < 4 || !pose(who() + '-onsen') || !bg('onsen-evening')) return false;
    const storm = isAoi() ? S.stormSeen : isMio() ? S.mioStormSeen : S.rinStormSeen; if (!storm) return false;
    if (load('sceneDay', '') === today()) return false;
    return !load('onsenSeen', {})[who()] ? Math.random() < 0.35 : Math.random() < 0.08;
  }
  async function onsen(then) {
    const w = who(), O = ONSEN[w], first = !load('onsenSeen', {})[w];
    const pre = await enter('onsen-evening', 'night', null); if (!pre) return then();
    store('sceneDay', today());
    toast('A night at the hot spring', 2800);
    AUDIO.setMood && AUDIO.setMood('night');
    await say(O.intro);
    await new Promise((r) => transition(() => { posing(w + '-onsen'); r(); }));
    shy(); emote('blush'); heartsUp(5);
    document.body.classList.add('steamy');
    await say(O.towel);
    await pickOne(O.choice);
    await say(O.end);
    document.body.classList.remove('steamy');
    addBond(first ? 25 : 10);
    S.tickets++; saveTix();
    if (first) { const seen = load('onsenSeen', {}); seen[w] = Date.now(); store('onsenSeen', seen); }
    await showResults({ kicker: 'Hot spring night', title: `A night at the inn with ${TUTORS[w].name}`, grade: 'S', rows: [['Bond', `+${SESS.bond}`], ['Gacha ticket', '+1']] });
    await leave(pre); then();
  }

  // ---------------------------------------------------------------- random dates (bond Lv 3+): they come to you, then stay replayable in the bond panel
  const RDATES = {
    aoi: [
      { id: 'cafe', tier: 3, title: 'Café after class', bg: 'cafe-day', time: 'morning', lines: [
        { expr: 'smug', text: "You looked tired today, so… I'm kidnapping you. To a café. Teacher's orders~" },
        { expr: 'thinking', text: "Strawberry shortcake or the matcha roll? Ugh, I always freeze at this part." },
        { expr: 'wink', text: "Let's get both and share. That's not a date thing. That's a smart-shopping thing." }],
        choice: [{ label: "Then it's a smart-shopping date", lines: [{ expr: 'blush', text: "…You're getting too good at that. I'm docking you a point. Then giving it back." }] },
          { label: 'You have cream on your lip', lines: [{ expr: 'blush', text: "W-where?! Don't just watch, wipe it— no, I'll do it! …Thank you." }] }] },
      { id: 'aquarium', tier: 3, title: 'The aquarium', bg: 'aquarium', time: 'night', lines: [
        { expr: 'impressed', text: "Look at the turtle! He's so slow and so confident. I respect him." },
        { expr: 'thinking', text: "When I was little I wanted to be a marine biologist. Then I found out it's mostly paperwork." },
        { expr: 'blush', text: "…It's dark in here. Nobody can see us. Hold my hand, just so I don't get lost." }],
        choice: [{ label: 'Take her hand', lines: [{ expr: 'blush', text: "Your hand's warm. …Okay. We can stay a little longer." }] },
          { label: "You'd make a great marine biologist", lines: [{ expr: 'laughing', text: "And give up grading your essays? Never~" }] }] },
      { id: 'picnic', tier: 3, title: 'Picnic in the park', bg: 'park-day', time: 'morning', lines: [
        { expr: 'smug', text: "I packed sandwiches, tea and a quiz. The quiz is optional. The sandwiches are not." },
        { expr: 'thinking', text: "Petals keep landing in my tea. It's either very romantic or very unhygienic." },
        { expr: 'wink', text: "Lie down for a bit. You can use my lap as a pillow. Only because the grass is damp." }],
        choice: [{ label: 'Use her lap', lines: [{ expr: 'blush', text: "…Don't fall asleep. Okay, you can fall asleep. I'll wake you if a petal lands on your nose." }] },
          { label: "I'll take the quiz", lines: [{ expr: 'laughing', text: "A student who WANTS the quiz? Marry me— I mean, full marks. Full marks." }] }] },
      { id: 'festival', tier: 3, title: 'Summer festival', bg: 'festival-night', time: 'night', lines: [
        { expr: 'laughing', text: "Goldfish scooping! I'm going to win you one. Watch and learn~" },
        { expr: 'pout', text: "…The net broke. Three times. This stall is clearly rigged." },
        { expr: 'blush', text: "Oh, the fireworks! Come here, you can see better from next to me." }],
        choice: [{ label: 'Watch the fireworks with her', lines: [{ expr: 'blush', text: "…This is the part in a romance movie where someone says something important. Just saying." }] },
          { label: 'Win her a goldfish', lines: [{ expr: 'impressed', text: "First try?! …I'm naming him after you. He'll live in my classroom." }] }] }
    ],
    rin: [
      { id: 'cafe', tier: 3, title: 'Café after class', bg: 'cafe-night', time: 'night', lines: [
        { expr: 'explaining', text: "This café has the best espresso in a two-kilometre radius. I've tested all of them." },
        { expr: 'thinking', text: "You ordered cocoa. With marshmallows. At night. Bold." },
        { expr: 'blush', text: "…It suits you. That wasn't a compliment. It was an observation." }],
        choice: [{ label: 'Want to try my cocoa?', lines: [{ expr: 'blush', text: "That's an indirect— …Fine. One sip. For science. …It's good. Don't look at me." }] },
          { label: 'Same time next week?', lines: [{ expr: 'smug', text: "Already in my calendar. Recurring. No end date." }] }] },
      { id: 'aquarium', tier: 3, title: 'The aquarium', bg: 'aquarium', time: 'night', lines: [
        { expr: 'explaining', text: "Jellyfish have no brain, no heart and no bones. And they've existed for 500 million years." },
        { expr: 'thinking', text: "Proof you don't need to think so much to be fine. I should learn that." },
        { expr: 'blush', text: "…I like being here with you. That's not data. That's just true." }],
        choice: [{ label: 'I like being with you too', lines: [{ expr: 'blush', text: "…Okay. Good. Then we agree. Let's go see the penguins before I say anything else." }] },
          { label: 'Tell me more fish facts', lines: [{ expr: 'laughing', text: "You'll regret that. I have forty. …You're actually listening. Huh." }] }] },
      { id: 'picnic', tier: 3, title: 'Picnic in the park', bg: 'park-day', time: 'morning', lines: [
        { expr: 'smug', text: "I made onigiri. Six of them. Equal salt. Equal shape. They're perfect." },
        { expr: 'pout', text: "A petal landed on number four. It's ruined. …Fine, that one's yours." },
        { expr: 'blush', text: "…Sit closer. There's a slope. You'll roll away. That's the only reason." }],
        choice: [{ label: 'Sit closer', lines: [{ expr: 'blush', text: "…This is acceptable. Very acceptable. Stay." }] },
          { label: 'The petal makes it better', lines: [{ expr: 'impressed', text: "…That's annoyingly romantic. I'm keeping the petal." }] }] },
      { id: 'festival', tier: 3, title: 'Summer festival', bg: 'festival-night', time: 'night', lines: [
        { expr: 'explaining', text: "The goldfish stall uses paper nets with a tensile strength of almost nothing. It's a scam." },
        { expr: 'smug', text: "Watch. Angle of entry is everything. …Got one. Two. Three." },
        { expr: 'blush', text: "Here. He's yours. …The fireworks are starting. Don't move. I'm cold." }],
        choice: [{ label: 'Give her your jacket', lines: [{ expr: 'blush', text: "…It smells like you. I'm not giving it back tonight." }] },
          { label: "You're amazing, Rin", lines: [{ expr: 'laughing', text: "I know. …But it's nice to hear it from you." }] }] }
    ],
    mio: [
      { id: 'cafe', tier: 3, title: 'Café after class', bg: 'cafe-day', time: 'morning', lines: [
        { expr: 'laughing', text: "This café has a cake called 'Strawberry Cloud'! A CLOUD, %n! We have to!" },
        { expr: 'wink', text: "One cake, two forks. That's the rule for best friends. And… other things." },
        { expr: 'blush', text: "Hehe, you got cream on your nose. Hold still. …There! Momo saves the day!" }],
        choice: [{ label: 'What other things?', lines: [{ expr: 'blush', text: "N-nothing! Cake things! Eat your cloud!" }] },
          { label: 'This is the best cake ever', lines: [{ expr: 'laughing', text: "Because you're eating it with me! That's the secret ingredient!" }] }] },
      { id: 'aquarium', tier: 3, title: 'The aquarium', bg: 'aquarium', time: 'night', lines: [
        { expr: 'laughing', text: "Waaah, it's like being under the sea! Look, a ray! He's waving at us!" },
        { expr: 'thinking', text: "Do you think the fish wonder about us too? Like, 'look at those two, they're so cute together'?" },
        { expr: 'blush', text: "…That came out wrong. Or right. I don't know. Let's sit on the bench for a bit." }],
        choice: [{ label: 'Sit with her', lines: [{ expr: 'blush', text: "The light makes everything blue and wobbly… I'll remember this forever." }] },
          { label: 'The fish definitely think so', lines: [{ expr: 'laughing', text: "See?! The fish agree! It's official now!" }] }] },
      { id: 'picnic', tier: 3, title: 'Picnic in the park', bg: 'park-day', time: 'morning', lines: [
        { expr: 'laughing', text: "Picnic time! I brought sandwiches, cookies, juice, a frisbee and a book in case you fall asleep!" },
        { expr: 'wink', text: "Under the cherry blossoms is the best place to make wishes. Close your eyes!" },
        { expr: 'blush', text: "…Okay, you can open them. What did you wish for? I wished for… nope, secret!" }],
        choice: [{ label: 'I wished for more days like this', lines: [{ expr: 'laughing', text: "Same!! We have the same wish! That means it HAS to come true!" }] },
          { label: 'Throw the frisbee', lines: [{ expr: 'laughing', text: "Catch! …Oh no, it's in the pond. Mr. Frisbee is gone. We'll always remember him." }] }] },
      { id: 'festival', tier: 3, title: 'Summer festival', bg: 'festival-night', time: 'night', lines: [
        { expr: 'laughing', text: "Candy apples! Takoyaki! Shaved ice! I want everything!" },
        { expr: 'thinking', text: "Hmm, the goldfish look lonely… Let's win one so it can come home and be friends with Mr. Ducky!" },
        { expr: 'blush', text: "Ah, fireworks! %n, look up! …No, not at me! At the sky! …Okay, you can look at me a little." }],
        choice: [{ label: 'Look at her', lines: [{ expr: 'blush', text: "…The fireworks are reflecting in your eyes. That's so pretty. I mean the fireworks! Mostly." }] },
          { label: 'Share a candy apple', lines: [{ expr: 'laughing', text: "One apple, two bites at a time! Hehe, now we're sticky together!" }] }] }
    ]
  };
  // add them to the bond panel's date list (dating.js) so they can be replayed once seen
  Object.keys(RDATES).forEach((k) => { if (!DATES[k]) return; RDATES[k].forEach((d) => { if (!DATES[k].some((x) => x.id === d.id)) DATES[k].push({ ...d, random: true }); }); });
  function dateEligible() {
    if (tierOf() < 3 || load('sceneDay', '') === today()) return false;
    const done = load('datesDone', {}), list = (RDATES[who()] || []).filter((d) => bg(d.bg));
    if (!list.length) return false;
    const fresh = list.filter((d) => !done[who() + ':' + d.id]);
    return Math.random() < (fresh.length ? 0.3 : 0.12);
  }
  let afterDate = null;
  function date(then) {
    const done = load('datesDone', {}), list = (RDATES[who()] || []).filter((d) => bg(d.bg));
    const fresh = list.filter((d) => !done[who() + ':' + d.id]), d = pick(fresh.length ? fresh : list);
    if (!d) return then();
    store('sceneDay', today()); afterDate = then;
    showLine(pick([
      isAoi() ? "Hey, %n… are you free right now? I had an idea~" : isMio() ? "%n! Are you busy? Say no! Say no!" : "%n. Do you have time? I have a plan. It's a good plan.",
      isAoi() ? "Class is over, so I'm not your teacher for the next hour. Come with me~" : isMio() ? "I have the BEST idea. Come with me, come with me!" : "Put your notes away. We're going somewhere."
    ]), { expr: 'wink' });
    showChoices([
      { tag: '♡', label: "Let's go", onClick: () => { hideChoices(); DATING.startDate(d.id); } },
      { tag: '✎', label: 'Not today, I need to study', onClick: () => { hideChoices(); afterDate = null; showLine(isRin() ? "Understood. Studying is the correct choice. …I'll ask again." : "Aww, okay! Rain check! I'm holding you to it~", { expr: 'pout', onNext: then }); } }
    ]);
  }
  const takeAfter = () => { const f = afterDate; afterDate = null; return f; };

  // after a lesson / quiz / flashcards: level-ups, beach and storm come first (systems.js), then one of these
  const baseAfter = afterReward;
  afterReward = function (then) {
    let sync = true, plain = false;
    baseAfter(() => { if (sync) { plain = true; return; } then(); }); // level-up / beach / storm scenes run async and call back later
    sync = false;
    if (!plain) return;
    if (onsenEligible()) return onsen(then);
    if (bentoEligible()) return bento(then);
    if (dateEligible()) return date(then);
    then();
  };

  // ---------------------------------------------------------------- wet look: drops run down her while a rain sprite is on (css inline: no spare file slot)
  const st = document.createElement('style'); st.textContent = '/* scenes.js: water running down her while a rain sprite is on, and steam over the hot spring */\n#wetFx{position:absolute;inset:4% 22% 8%;pointer-events:none;opacity:0;transition:opacity .6s;z-index:40}\nbody.wet-look #wetFx{opacity:1}\n#wetFx i{position:absolute;left:var(--x);top:var(--y);width:3px;height:9px;border-radius:50% 50% 60% 60%/40% 40% 70% 70%;\n  background:linear-gradient(180deg,rgba(255,255,255,.0),rgba(220,240,255,.85));box-shadow:0 0 3px rgba(200,230,255,.6);\n  animation:wetDrip var(--d) var(--t) infinite cubic-bezier(.55,0,.85,.4)}\n@keyframes wetDrip{0%{transform:translateY(0) scaleY(.6);opacity:0}12%{opacity:.9}80%{opacity:.8}100%{transform:translateY(260px) scaleY(1.4);opacity:0}}\nbody.steamy #char::after{content:"";position:absolute;inset:auto -20% -4% -20%;height:70%;pointer-events:none;z-index:45;\n  background:radial-gradient(ellipse at 30% 90%,rgba(255,255,255,.55),transparent 55%),radial-gradient(ellipse at 70% 100%,rgba(255,255,255,.5),transparent 60%),radial-gradient(ellipse at 50% 70%,rgba(255,255,255,.28),transparent 60%);\n  filter:blur(18px);animation:steamDrift 7s ease-in-out infinite alternate}\n@keyframes steamDrift{from{transform:translate(-3%,2%) scale(1)}to{transform:translate(3%,-3%) scale(1.08)}}\n@media (prefers-reduced-motion:reduce){#wetFx i,body.steamy #char::after{animation:none}}\n'; document.head.appendChild(st);
  const wetRe = /-(rain|house-wet|rain-cover)\.webp$/;
  const fx = document.createElement('div'); fx.id = 'wetFx'; fx.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.style.cssText = `--x:${8 + Math.random() * 84}%;--d:${(1.4 + Math.random() * 1.8).toFixed(2)}s;--t:${(Math.random() * 3).toFixed(2)}s;--y:${(8 + Math.random() * 40).toFixed(0)}%`; fx.appendChild(s); }
  $('charWrap').appendChild(fx);
  const watchWet = () => { const on = !!spriteOverride && wetRe.test(spriteOverride); document.body.classList.toggle('wet-look', on); };
  ['charImg', 'charImg2'].forEach((id) => new MutationObserver(watchWet).observe($(id), { attributes: true, attributeFilter: ['src', 'style'] }));

  const run = (k, then) => ({ bento, onsen, date }[k] || ((t) => t()))(then);
  return { ready, bg, pose, takeAfter, run, play: (k) => run(k, () => offerStudy()), RDATES };
})();
