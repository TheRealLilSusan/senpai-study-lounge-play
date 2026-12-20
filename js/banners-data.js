/* Senpai Study Lounge — banner rotation. Which swimsuit, nightwear and seasonal pools are pullable each month.
   The month is picked from the player's local date; with no entry for this month, the latest month before it is used.
   Keys are 'YYYY-MM'. end is optional (default: the last day of the month). pool maps outfit id -> rarity. */
'use strict';

// Strict exclusivity: an outfit enters a pull pool only through this schedule, so once it rotates out it is never pullable again.
// Owned outfits stay owned and keep showing in the closet, collection and wardrobe. owner may relax this later; nothing reads it yet.
const RERUNS = false;

const BANNER_SCHEDULE = {
  '2026-12': {
    swim: { title: 'Summer Swimsuit Gacha', img: 'banners/swim.webp', feature: ['swim-b3', 'swim-ur1', 'swim-b4'],
      pool: { 'swim-a1': 'R', 'swim-a2': 'R', 'swim-a3': 'R', 'swim-a5': 'R', 'swim-b2': 'SR', 'swim-b4': 'SR', 'swim-b5': 'SR', 'swim-b1': 'SSR', 'swim-b3': 'SSR', 'swim-ur1': 'UR' } },
    rinswim: { title: "Rin's Swimsuit Gacha", img: 'rin/banners/swim.webp', feature: ['rin-swim-b3', 'rin-swim-b1', 'rin-swim-ur1'],
      pool: { 'rin-swim-a1': 'R', 'rin-swim-a2': 'R', 'rin-swim-a3': 'R', 'rin-swim-a4': 'R', 'rin-swim-b1': 'SR', 'rin-swim-b2': 'SR', 'rin-swim-b3': 'SR', 'rin-swim-b4': 'SSR', 'rin-swim-b5': 'SSR', 'rin-swim-ur1': 'UR' } },
    rinnight: { title: "Rin's Nightwear Gacha", img: 'rin/banners/night.webp', feature: ['rin-night-b4', 'rin-night-b5', 'rin-night-ur1'],
      pool: { 'rin-night-a1': 'R', 'rin-night-a2': 'R', 'rin-night-a3': 'R', 'rin-night-a4': 'R', 'rin-night-b1': 'SR', 'rin-night-b2': 'SR', 'rin-night-b3': 'SR', 'rin-night-b4': 'SSR', 'rin-night-b5': 'SSR', 'rin-night-ur1': 'UR' } },
    night: { title: 'Nightwear Gacha', img: 'banners/night.webp',
      pool: { 'night-hoodie': 'R', 'night-pastel': 'R', 'night-tee': 'R', 'night-knit': 'R', 'night-sheep': 'SR', 'night-silk': 'SR', 'night-cardigan': 'SR', 'night-satin-champagne': 'SSR', 'night-satin': 'SSR', 'night-robe': 'UR' } },
    seasonal: { title: 'Winter Holiday', img: null, pool: {} } // no art yet: shows as a locked "Coming soon" card, no pulls
  }
};
// shortcut: January 2027 keeps December's banners so pools don't go empty on Jan 1. owner to pick the real January lineup.
// one combined beach banner for all three girls: the swim/rinswim pools above are its parts (Aoi's beach-date pull still uses swim)
{ const m = BANNER_SCHEDULE['2026-12'];
  m.beach = { title: 'Summer Beach Gacha', img: 'banners/beach.webp', feature: ['swim-ur1', 'rin-swim-ur1', 'mio-swim-ur1'],
    pool: { ...m.swim.pool, ...m.rinswim.pool, 'mio-swim-a1': 'R', 'mio-swim-a2': 'R', 'mio-swim-a3': 'R', 'mio-swim-a4': 'R', 'mio-swim-b1': 'SR', 'mio-swim-b2': 'SSR', 'mio-swim-b3': 'SR', 'mio-swim-b4': 'SSR', 'mio-swim-ur1': 'UR' } }; }
// one combined nightwear banner for all three girls (like the beach): Aoi's night, Rin's rinnight and Momo's mio-night pools; each item goes to its owner's closet
{ const m = BANNER_SCHEDULE['2026-12'];
  m.nightall = { title: 'Nightwear Gacha', img: 'banners/nightall.webp', pool: { ...m.night.pool, ...m.rinnight.pool, 'mio-night-a1': 'R', 'mio-night-a2': 'R', 'mio-night-a3': 'R', 'mio-night-a4': 'R', 'mio-night-b1': 'SR', 'mio-night-b2': 'SR', 'mio-night-b3': 'SR', 'mio-night-b4': 'SSR', 'mio-night-b5': 'SSR', 'mio-night-ur1': 'UR' } }; }
// shortcut: Feb-Jun 2027 repeat the Dec lineup (same as Jan) so the shop is never empty; owner to pick real lineups.
for (const k of ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']) BANNER_SCHEDULE[k] = BANNER_SCHEDULE['2026-12'];
// Valentine: a dated banner outside the month schedule (extras.js bannerMonth adds it); open now, ends 2027-02-28. Same pool shape/rates/price as nightall.
const VALENTINE_BANNER = (() => { const all = [...AOI_VAL, ...RIN_VAL, ...MIO_VAL];
  return { title: 'Valentine Gacha', img: 'banners/valentine.webp', end: '2027-02-28', feature: all.filter(x => x.rar === 'UR').map(x => x.id), pool: Object.fromEntries(all.map(x => [x.id, x.rar])) }; })();
