/* Senpai Study Lounge — content: Aoi's lines, bond tiers, outfits, gifts, scenes.
   Lines are grouped by closeness band: 0 = bond tiers 0-1 (teasing, testing you),
   1 = tiers 2-3 (openly flirty), 2 = tiers 4+ (comfortable, affectionate, used to you). */
'use strict';

const BOND_TIERS = [
  { at: 0,    name: 'New Kouhai',     color: '#c9a7d8', blurb: 'She just met you. Confident, teasing, sizing you up.' },
  { at: 120,   name: 'Study Buddy',    color: '#f4a6c6', blurb: 'She looks forward to your sessions and uses your name more.' },
  { at: 400,  name: "Teacher's Pet",  color: '#ff8fb8', blurb: 'Openly flirty. She starts dressing up for you.' },
  { at: 900,  name: 'Crush',          color: '#ff6fa5', blurb: 'She gets flustered, jokes about being jealous, saves you the best seat.' },
  { at: 1700,  name: 'Sweethearts',    color: '#ff4f8f', blurb: 'Comfortable and affectionate. She tells you she missed you.' },
  { at: 2800,  name: 'Inseparable',    color: '#e8457f', blurb: 'Inside jokes, late-night talks, she tells you her secret.' },
  { at: 4200, name: 'Soulmates',      color: '#d6336c', blurb: 'The end of the route. She finally takes you to the beach~' }
];

// What each tier unlocks (shown in the bond panel and the level-up card)
const TIER_UNLOCKS = [
  ['Flirty senpai lessons', 'Classroom scene', 'Gift gacha: R & SR gifts, rare SSR chance'],
  ['Cozy cardigan in the shop', 'She calls you by name more', 'New gifts: hair ribbon, romance novel'],
  ['Weekend date outfit in the shop', 'Flirtier lines and reactions', 'New gifts: chocolates, SSR sakura hairpin'],
  ['Festival yukata in the shop', 'She gets jealous (jokingly)', 'New gift: love letter'],
  ['Winter coat in the shop', 'Affectionate lines: she missed you', 'New SSR gift: stargazing tickets'],
  ['Special scene: her secret', 'Late-night heart-to-hearts', 'New SSR gift: silver necklace'],
  ['The beach episode', 'Swimsuit gacha', 'Special scene: after class']
];

const CLOSE_BAND = (tier) => tier >= 4 ? 2 : tier >= 2 ? 1 : 0;

const LINES = {
  correct: [
    ["Mm, correct. Smart looks good on you~", "Right. Okay, you're not just a pretty face.", "Correct~ Keep that up and I'll have to think of a reward.", "Ooh, look at you showing off for me~"],
    ["Correct! See, this is why you're my favorite~", "Yes! Ugh, you're cute when you get it right.", "Perfect answer. Come here, you've earned a little praise~", "Right again… you're making it really hard not to like you."],
    ["That's my kouhai~ I knew you'd get it.", "Correct! Mm, I love watching you figure things out.", "Yes! You have no idea how proud that makes me… okay, maybe a little idea~", "Right. Honestly? You're the best part of my day."]
  ],
  wrong: [
    ["Ooh, not quite. Want me to explain it… slowly~?", "Close, but no. Lucky for you, I like a challenge.", "Mm-mm, wrong. Were you distracted? I wonder by what~"],
    ["Wrong~ Were you staring at me again instead of the question?", "Not quite. It's okay, I'll walk you through it… closely.", "Nope! Focus, or I'll have to sit even closer."],
    ["Not that one, silly. Come here, let me show you.", "Mm, no~ But I like that you tried. Let's fix it together.", "Wrong… you're lucky I find you this cute."]
  ],
  perfect: [
    ["A perfect score? Okay, now I'm the one who's impressed~", "Flawless. Keep this up and you might actually win me over~"],
    ["Perfect! Ahh, I could kiss— I mean, great job! Great job.", "Every single one right. You did that for me, didn't you~?"],
    ["Perfect score. You know what that does to me, right~?", "Flawless again. At this point I'm just showing off my kouhai to everyone."]
  ],
  tap: [
    ["Hey, eyes on the notes~", "Poking me won't get you the answers… but I don't hate it.", "Mm? Did you need something, or did you just want my attention?", "Bold. I like bold~"],
    ["If you keep staring at me like that, we'll never finish this chapter~", "Hey! …Do that again and I won't be responsible for blushing.", "You just like getting my attention, don't you?", "Careful, I tickle~"],
    ["Mm, hi you~", "You know you don't need an excuse to come closer.", "Again? You're really clingy today… I like it.", "*sigh* What am I going to do with you~?"]
  ],
  lessonDone: [
    ["That's the whole lesson. Not bad. Now, shall we see what stuck~?"],
    ["And that's everything! You kept up with me the whole way… I'm impressed. Quiz time?"],
    ["Done~ Studying with you never feels long enough. Want to test yourself?"]
  ],
  thinking: [
    ["Mm, let me read through this…", "Give me a second, I'm figuring out the best way to teach this to you~", "Hmm, interesting material. Let me put a lesson together."],
    ["Let me look this over… don't go anywhere~", "Reading, reading… you brought me something good.", "One sec, I'm making this easy for you."],
    ["Mm, you know I love when you bring me things to read~", "Let me see what we've got… stay close.", "Give me a moment, I'm planning something good for us."]
  ],
  outfit: [
    ["W-well? Don't just stare… say something~", "Mm, you picked this one? Interesting taste~", "There. Happy now? …You can look a little longer."],
    ["Ehh? You really wanted to see me in this…? Okay. Okay, I'll allow it~", "D-don't look at me like that, it's embarrassing… keep looking.", "Is this what you like? I'll remember that~"],
    ["For you, I'd wear anything… within reason~", "You always pick my favorites. Did you know that?", "Mm, you like this on me? Then I'll wear it more often."]
  ],
  gift: [
    ["For me? …You didn't have to. Thank you~", "A gift? You're trying to win me over, aren't you? It's working a little."],
    ["Eh?! For me? Ahh, you're going to make me blush…", "You remembered I'd like this? That's… really sweet."],
    ["You spoil me, you know that? …Don't stop.", "Every time you do this, I fall a little harder. Thank you~"]
  ],
  checkIntro: [
    ["Pop quiz, before we move on~", "Let's see if you were listening.", "Quick check. No peeking at me for hints."],
    ["Quick question for my favorite student~", "Okay, prove you were paying attention to the lesson and not just me.", "Check-in time. Get it right and I'll be very pleased~"],
    ["Mm, question time. You know how happy I get when you get these right~", "Let's see how much of me— I mean, of the lesson, stuck.", "Quick one. Make me proud?"]
  ],
  resume: [
    ["Okay, back to the lesson~", "Where were we? Right—", "Good question. Now, back to it."],
    ["Mm, I like when you ask me things. Okay, back to it~", "Anything else, just ask. Now—", "Back to the lesson, before I get distracted by you."],
    ["Always ask me anything. Okay, where were we, you~", "I love that you're curious. Let's keep going.", "Back to it, together~"]
  ]
};

// Real-time greetings. %n = player name.
const TIME_GREETS = {
  latenight: [
    ["Late night session? You couldn't stay away~", "It's so late, %n… you came all this way just to see me?", "Burning the midnight oil? Fine, I'll keep you company~"],
    ["Late night session again? You really can't sleep without seeing me first, huh~", "It's so late… I'm glad it's you, though.", "Midnight studying with you is my guilty pleasure~"],
    ["There you are. I was hoping you'd sneak in tonight~", "Late night again, %n? Come here, let's study quietly. Just us.", "I always save the late nights for you~"]
  ],
  morning: [
    ["Good morning, %n. Up early to study with me? Cute~", "Morning! You look half asleep. I'll wake you up~", "An early start? I like a kouhai with discipline."],
    ["Good morning~ Seeing you first thing makes my whole day better.", "Morning, %n! I saved you the seat by the window.", "You're up early… just for me? I'm flattered~"],
    ["Morning, you~ I was thinking about you on the way here.", "Good morning, %n. Best way to start the day, honestly.", "Morning~ Come sit, I brought two coffees."]
  ],
  afternoon: [
    ["Afternoon, %n. Ready to actually learn something?", "There you are. Let's make this afternoon productive~", "Back already? Couldn't stay away from me, could you?"],
    ["Hey, %n~ I was getting bored without you.", "Afternoon! I've been waiting. Patiently. Mostly.", "Ah, finally. The best part of my afternoon~"],
    ["Hi, you~ I missed you since this morning.", "There's my favorite person. Afternoon, %n.", "Afternoon~ Sit close, I've been waiting all day."]
  ],
  evening: [
    ["Evening, %n. The classroom's all ours now~", "Sunset studying? Romantic. I mean, productive.", "Everyone else went home… it's just us."],
    ["The sunset's pretty, but you're late~", "Evening, %n. I like this time best… quiet, and you're here.", "Stay a while? The light's so nice right now."],
    ["Evening, you~ This is my favorite time of day to see you.", "Golden hour and my favorite kouhai. Perfect.", "Come here, watch the sunset with me before we start~"]
  ],
  night: [
    ["Night study session? Okay, I'm in~", "It's dark out already… you came to see me anyway?", "Evening, %n. Let's get some work done before bed."],
    ["Studying at night with you feels kind of… special.", "Hey, night owl~ I was hoping you'd show up.", "Night, %n. I left the lights on for you."],
    ["There you are~ Nights feel lonely when you don't come.", "Hi, you. Let's study, then you rest, okay? I'll make sure of it~", "Night session with my favorite person. Best way to end the day."]
  ]
};

// Daily streak reactions
const STREAK_LINES = {
  first: "Ah, our first day together. I'm marking it on the calendar~",
  continued: ["Day %d in a row~ You really are hooked on me.", "%d days straight! I'm starting to expect you, you know.", "Streak: %d days. Don't you dare break it now~"],
  broken: ["Hmph. You disappeared for %d days. Do you know how bored I was?", "Oh, NOW you show up? %d days, %n. I counted.", "You left me alone for %d days… I'll forgive you. This time."],
  milestone: { 3: "Three days in a row! Here, a little reward from me~", 7: "A whole week together! You've earned something special~", 14: "Two weeks straight… you really mean it, huh? Thank you.", 30: "Thirty days. A whole month of you. I… don't know what I'd do without you now." }
};

// She reacts to what you open
const ASIDES = {
  settings: ["What are you looking for in there?", "Fiddling with settings instead of studying~?", "Looking for a way to turn up my cuteness? It's already maxed."],
  scene: ["Focus on me and the lessons. We can worry about that later~", "Planning where to take me? Later, after the lesson~", "Changing the scenery? I'm the best view in here."],
  wardrobe: ["Picking out what I wear? Bold~", "Ooh, dressing me up? Choose carefully…", "Hmm, what are you in the mood for~?"],
  shop: ["Shopping… for me? You shouldn't have. But you should~", "Ooh, the shop. I'm not hinting. Much.", "Whatever you buy, I'll pretend to be surprised~"],
  calendar: ["Counting the days with me? Cute.", "Checking our streak? Don't you dare break it~", "Every stamp on there is a day you picked me~"],
  bond: ["Checking how close we are~? Curious, are we?", "Want to know how I feel about you? It's all right there.", "Ah… don't read too much into it. Okay, read a little~"],
  log: ["Reading back what I said? Missed something~?", "Replaying my lines? I'm flattered."],
  hide: ["Hiding the menus so you can stare at me? Honest, at least~"],
  study: ["Ooh, what did you bring me~?", "New material? Let's see what we're working with."],
  voiceOff: ["Muting me? Rude~"],
  idle: ["Hey… still there? I'm getting lonely~", "Did you fall asleep on me?", "You've been quiet. Thinking about me?"],
  drop: ["Ooh, slides! Let me see~"],
  pull: ["Ooh, what did you get? …Is that for me~?", "Gambling on presents for me? I'm flattered.", "Go on, give it to me. I can see you hiding it~"]
};

// Gifts come from the gift gacha. tier = bond level that adds it to the pool; rar = rarity; bond = base bond when you give it.
const GIFTS = [
  { id: 'milk',    name: 'Strawberry milk',    rar: 'R',   bond: 4,  tier: 0, icon: 'milk',   line: "Strawberry milk! How did you know that's my weakness~?" },
  { id: 'coffee',  name: 'Canned coffee',      rar: 'R',   bond: 4,  tier: 0, icon: 'cup',    line: "Canned coffee from the vending machine… you noticed I always get this one? Cute." },
  { id: 'melonpan',name: 'Melon pan',          rar: 'R',   bond: 5,  tier: 0, icon: 'bread',  line: "Melon pan… still warm, too. Okay, you're officially forgiven for anything." },
  { id: 'pen',     name: 'Cute gel pens',      rar: 'R',   bond: 6,  tier: 0, icon: 'pen',    line: "Pink gel pens! Now I'll think of you every time I grade~" },
  { id: 'ribbon',  name: 'Hair ribbon',        rar: 'R',   bond: 7,  tier: 1, icon: 'ribbon', line: "A ribbon for my hair? …I'll wear it tomorrow. Just for you." },
  { id: 'plush',   name: 'Cat plushie',        rar: 'SR',  bond: 12, tier: 0, icon: 'cat',    line: "Ahh, it's so soft! I'm naming it after you. Don't argue~" },
  { id: 'novel',   name: 'Romance novel',      rar: 'SR',  bond: 14, tier: 1, icon: 'book',   line: "A romance novel? Are you… trying to give me ideas~?" },
  { id: 'choco',   name: 'Box of chocolates',  rar: 'SR',  bond: 15, tier: 2, icon: 'choco',  line: "Chocolates… heart-shaped ones. You know what this means, right? I'm keeping the box." },
  { id: 'letter',  name: 'Love letter',        rar: 'SR',  bond: 18, tier: 3, icon: 'letter', line: "A l-letter? For me? …I'm reading this later. Alone. Don't watch me blush." },
  { id: 'hairpin', name: 'Sakura hairpin',     rar: 'SSR', bond: 30, tier: 2, icon: 'flower', line: "A sakura hairpin… it's beautiful. Will you… put it in for me?" },
  { id: 'stars',   name: 'Stargazing tickets', rar: 'SSR', bond: 42, tier: 4, icon: 'star',   line: "Two tickets to the planetarium… is this a date? It's a date. I'm calling it a date~" },
  { id: 'necklace',name: 'Silver necklace',    rar: 'SSR', bond: 60, tier: 5, icon: 'heart',  line: "A necklace… I'm never taking this off. You know that, right?" }
];
const GIFT_PULL = 300, GIFT_PULL10 = 2700;
// rates get better as your bond grows
const giftRates = (t) => ({ SSR: 2 + t, SR: 18 + 2 * t });

const OUTFITS = [
  { id: 'teacher', name: 'Teacher', tier: 0, price: 0, sprite: null },
  { id: 'cozy', name: 'Cozy cardigan', tier: 1, price: 600, sprite: 'sprites/aoi-outfit-cozy.webp',
    hint: "It's getting chilly… there's a cardigan in the shop I'd look really cute in. Just saying~",
    reveal: "Well? Soft, warm, perfect for cuddling up to study. Come sit closer, I don't bite~" },
  { id: 'weekend', name: 'Weekend date', tier: 2, price: 1200, sprite: 'sprites/aoi-outfit-weekend.webp',
    hint: "What if we studied outside school sometime? I saw a cute weekend outfit in the shop…",
    reveal: "Ta-da. My weekend look. Consider this a preview of our first study date~" },
  { id: 'yukata', name: 'Festival yukata', tier: 3, price: 2000, sprite: 'sprites/aoi-outfit-yukata.webp',
    hint: "There's a summer festival coming up… there's a yukata in the shop. You'd be the first to see me in it.",
    reveal: "How do I look? Be honest… actually, no. Tell me I'm beautiful~" },
  { id: 'winter', name: 'Winter coat', tier: 4, price: 2800, sprite: 'sprites/aoi-outfit-winter.webp',
    hint: "It's freezing lately. There's a winter coat in the shop… keep me warm?",
    reveal: "Warm, cozy, and all yours to study with. You'd better keep me company in this cold~" }
];

// the 8 majors share 4 outfit groups per girl (owner: only these 4 each; the per-major 8 sprites were removed, so keep these true)
const MAJOR_GROUP = { nursing: 'medical', premed: 'medical', cs: 'tech', engineering: 'tech', biology: 'science', psychology: 'science', business: 'campus', undecided: 'campus' };
const MAJOR_GROUPED = { aoi: true, rin: true, mio: true };
const majorWearKey = (girl, key) => MAJOR_GROUPED[girl] ? MAJOR_GROUP[key] : key;
// a gift from Aoi at the start, picked from the player's major (never sold in the shop)
const MAJOR_OUTFITS = [
  { id: 'major-medical', name: 'Nurse dress & lab coat', sprite: 'sprites/aoi-major-medical.webp',
    gift: "Nursing, pre-med… either way you'll need a tutor who looks the part. I got this one just for you~",
    reveal: "Doctor's orders: study hard, and don't look away from me while I'm explaining~" },
  { id: 'major-tech', name: 'Cyber jacket & fishnets', sprite: 'sprites/aoi-major-tech.webp',
    gift: "Computers and machines, huh? Then let's give you something worth staring at besides a screen~",
    reveal: "No bugs in this build. Go ahead, inspect it as closely as you like~" },
  { id: 'major-science', name: 'Lavender sweater & apron', sprite: 'sprites/aoi-major-science.webp',
    gift: "Science and minds, hm? I picked something cozy for our lab sessions. Brain included~",
    reveal: "Tell me what you're thinking right now. Actually… your face already did~" },
  { id: 'major-campus', name: 'Campus cardigan', sprite: 'sprites/aoi-major-campus.webp',
    gift: "Business, or still figuring it out? Either way, you get this. Campus life, sorted~",
    reveal: "Cute and a little rebellious. Let's talk terms: I tutor you, you keep looking at me like that~" }
];
// legacy 8-per-major ids (older saves) -> group ids; applies to any girl's 'major-<k>' / '<girl>-major-<k>'
const migMajorId = (id) => String(id).replace(/(^|-)major-(\w+)$/, (m, pre, k) => MAJOR_GROUP[k] && MAJOR_GROUPED[pre ? id.split('-')[0] : 'aoi'] ? pre + 'major-' + MAJOR_GROUP[k] : m);
// which of the 8 majors they typed
function majorKeyFor(m) {
  const s = (m || '').toLowerCase(), k = (re) => re.test(s);
  return k(/pre-?med|medicine|medical|dent|vet|pharm/) ? 'premed'
    : k(/nurs|health/) ? 'nursing'
    : k(/comput|\bcs\b|software|data|informat|\bit\b|cyber/) ? 'cs'
    : k(/psych|sociolog|neuro|counsel/) ? 'psychology'
    : k(/business|financ|econ|market|account|manag/) ? 'business'
    : k(/engineer|physic|math|mechan/) ? 'engineering'
    : k(/bio|chem|ecolog|zoolog|botan|microb|genet|life sci/) ? 'biology'
    : 'undecided';
}
function majorOutfitFor(m) { return MAJOR_OUTFITS.find(o => o.id === 'major-' + majorWearKey('aoi', majorKeyFor(m))); }

// Rin's major outfits: same 8 majors as Aoi's gift, one shared face sheet (faces/<girl>-major.webp), granted for the player's major (features.js grantMajorWear).
const RIN_MAJOR = [
  { id: 'rin-major-medical', name: 'Nurse black & lab coat', sprite: 'sprites/rin-major-medical.webp' },
  { id: 'rin-major-tech', name: 'Circuit crop & skirt', sprite: 'sprites/rin-major-tech.webp' },
  { id: 'rin-major-science', name: 'Lab blazer & burgundy', sprite: 'sprites/rin-major-science.webp' },
  { id: 'rin-major-campus', name: 'Navy blazer uniform', sprite: 'sprites/rin-major-campus.webp' }
];
// Momo's major outfits: same 8 majors, shared face sheet faces/mio-major.webp, granted for the player's major (features.js grantMajorWear).
const MIO_MAJOR = [
  { id: 'mio-major-medical', name: 'Teddy nurse dress', sprite: 'sprites/mio-major-medical.webp' },
  { id: 'mio-major-tech', name: 'Lilac hoodie & stripes', sprite: 'sprites/mio-major-tech.webp' },
  { id: 'mio-major-science', name: 'Garden apron dress', sprite: 'sprites/mio-major-science.webp' },
  { id: 'mio-major-campus', name: 'Peach cardigan & tote', sprite: 'sprites/mio-major-campus.webp' }
];
// face overlay box [left, top] in the 1280x1640 sprite frame per major sprite (aligned by hair silhouette). Missing = a prop covers her mouth, she keeps the sprite's own face.
const MAJOR_FACE_BOX = {"rin-major-biology":[479,27],"rin-major-business":[487,27],"rin-major-cs":[447,27],"rin-major-engineering":[487,27],"rin-major-nursing":[463,23],"rin-major-premed":[443,35],"rin-major-psychology":[487,31],"rin-major-undecided":[479,27],"mio-major-biology":[397,58],"mio-major-business":[429,58],"mio-major-cs":[457,58],"mio-major-engineering":[461,54],"mio-major-nursing":[501,78],"mio-major-premed":[457,54],"mio-major-psychology":[457,54],"mio-major-undecided":[457,54],"aoi-major-medical":[439,55],"aoi-major-tech":[388,55],"aoi-major-science":[473,43],"aoi-major-campus":[411,45],"rin-major-medical":[453,51],"rin-major-tech":[499,28],"rin-major-science":[447,25],"rin-major-campus":[440,29],"mio-major-medical":[461,68],"mio-major-tech":[460,47],"mio-major-science":[483,43],"mio-major-campus":[476,42]};

// Rin's swimsuit banner (rinswim). Items enter the pool only once their art exists (same probe filter as nightwear).
const RIN_SWIMSUITS = [
  { id: 'rin-swim-a1', name: 'Black racer one-piece', sprite: 'rin/swim/rin-swim-a1.webp', reveal: "Black racer cut. Practical. Don't read anything into it." },
  { id: 'rin-swim-a2', name: 'Rash guard & clipboard', sprite: 'rin/swim/rin-swim-a2.webp', reveal: "A rash guard and a clipboard. I'm here for the lab sessions, not the sun." },
  { id: 'rin-swim-a3', name: 'Navy sailor bikini', sprite: 'rin/swim/rin-swim-a3.webp', reveal: "Navy sailor stripes. Yes, it's a bikini. No, you don't get a comment." },
  { id: 'rin-swim-a4', name: 'Crimson tank & shorts', sprite: 'rin/swim/rin-swim-a4.webp', reveal: "Crimson tank and shorts. It's comfortable. That is the only reason." },
  { id: 'rin-swim-b1', name: 'Black string bikini & sarong', sprite: 'rin/swim/rin-swim-b1.webp', reveal: "The sarong is for the sun. The string is for science. Keep your eyes on the sand." },
  { id: 'rin-swim-b2', name: 'Wine ring one-piece', sprite: 'rin/swim/rin-swim-b2.webp', reveal: "Wine-coloured ring one-piece. I chose it. Don't ask me to explain." },
  { id: 'rin-swim-b3', name: 'Lab coat & white bikini', sprite: 'rin/swim/rin-swim-b3.webp', reveal: "It's for research. Stop looking at the data like that." },
  { id: 'rin-swim-b4', name: 'After-Hours Lab', sprite: 'rin/swim/rin-swim-b4.webp', gacha: 'rin/gacha/rin-swim-b4.webp', reveal: "After hours, the lab is mine. You're welcome to stay, if you keep up." },
  { id: 'rin-swim-b5', name: 'Pearl Diver', sprite: 'rin/swim/rin-swim-b5.webp', gacha: 'rin/gacha/rin-swim-b5.webp', reveal: "They're seashells. Real ones. Don't make it weird... I said DON'T stare, idiot." },
  { id: 'rin-swim-ur1', name: 'Midnight Siren', sprite: 'rin/swim/rin-swim-ur1.webp', gacha: 'rin/gacha/rin-swim-ur1.webp', reveal: "Only you get to see this. Don't make me regret it." }
];
// Face swaps turned off until each outfit gets a face sheet made from its own sprite (upgrade phase 1, Dec 14).
// Majors share one sheet across 4 bodies (glasses, hats and headsets change); the others are other art or a prop covers the face.
const FACES_OFF = new Set(['aoi-major-medical', 'aoi-major-tech', 'aoi-major-science', 'aoi-major-campus', 'rin-major-medical', 'rin-major-tech', 'rin-major-science', 'rin-major-campus', 'mio-major-medical', 'mio-major-tech', 'mio-major-science', 'mio-major-campus', 'mio-swim-a4', 'mio-swim-b1', 'mio-swim-b3', 'rin-swim-b4', 'aoi-swim-b3', 'aoi-swim-ur1', 'rin-swim-b5', 'mio-night-b5', 'rin-night-b4', 'aoi-night-satin']);
// face overlay box per outfit, [left, top] in the 1280x1640 sprite frame (rin/faces/boxes.json); base look is 443,100
const RIN_FACE_BOX = { 'rin-swim-a1': [427, 112], 'rin-swim-a2': [464, 98], 'rin-swim-a3': [421, 125], 'rin-swim-a4': [422, 101], 'rin-swim-b1': [434, 119], 'rin-swim-b2': [438, 121], 'rin-swim-b3': [441, 111], 'rin-swim-b4': [437, 127], 'rin-swim-b5': [446, 123], 'rin-swim-ur1': [370, 119], 'rin-night-a1': [409, 121], 'rin-night-a2': [451, 103], 'rin-night-a3': [441, 109], 'rin-night-b1': [416, 128], 'rin-night-b2': [462, 99], 'rin-night-b3': [433, 103], 'rin-night-b4': [445, 150], 'rin-night-b5': [448, 107], 'rin-night-ur1': null, 'rin-night-a4': [461, 103] };

// Rin's nightwear (rinnight). Items enter the pool only once their art exists.
// Aoi's nightwear (the nightwear gacha in story.js sells it)
const NIGHTWEAR = [
  { id: 'night-hoodie', name: 'Your oversized hoodie', rar: 'R', reveal: "It's huge on me… and it smells like you. I'm keeping it, by the way~" },
  { id: 'night-pastel', name: 'Pastel pajama set', rar: 'R', reveal: "Matching pajamas. Cute, right? Don't say anything about the bunnies." },
  { id: 'night-tee', name: 'Sleep shirt & shorts', rar: 'R', reveal: "Comfy mode. This is the real me after midnight~" },
  { id: 'night-knit', name: 'Off-shoulder knit & sleep shorts', rar: 'R', reveal: "Just woke up… don't look at my hair. Look at the sweater. …Okay, look at both~" },
  { id: 'night-sheep', name: 'Lavender lace babydoll', rar: 'SR', reveal: "Lavender lace… it's lined, before you get ideas. …Okay, you can have a few ideas~" },
  { id: 'night-silk', name: 'Your oversized shirt', rar: 'SR', reveal: "I borrowed your shirt. It keeps slipping off my shoulder… you're not getting it back~" },
  { id: 'night-cardigan', name: 'Black lace cami & shorts', rar: 'SR', reveal: "Black lace tonight. Don't read into it. …Fine, read into it a little~" },
  { id: 'night-satin-champagne', name: 'Champagne satin nightgown', rar: 'SSR', reveal: "Champagne satin… I saved this one for a special night. Don't stare too long~" },
  { id: 'night-satin', name: 'Gift Wrapped', rar: 'SSR', reveal: "Happy birthday, kouhai. Don't just stand there, the tag says it all... go on, open your present~" },
  { id: 'night-robe', name: 'Crimson silk robe & lace set', rar: 'UR', reveal: "The complete set… crimson silk, red lace, the works. Nobody else gets to see this one, understand~?" }
].map(n => ({ ...n, sprite: `sprites/aoi-${n.id}.webp` }));
const RIN_NIGHTWEAR = [
  { id: 'rin-night-a1', name: 'Oversized molecule tee', rar: 'R', sprite: 'rin/night/rin-night-a1.webp', reveal: "It's a chemistry joke. You won't get it. That's fine." },
  { id: 'rin-night-a2', name: 'Black hoodie & shorts', rar: 'R', sprite: 'rin/night/rin-night-a2.webp', reveal: "Hoodie and shorts. This is my sleep uniform. Don't ask." },
  { id: 'rin-night-a3', name: 'Plaid pajama set', rar: 'R', sprite: 'rin/night/rin-night-a3.webp', reveal: "Plaid pajamas. I wear them when I grade. It is not a cute choice." },
  { id: 'rin-night-a4', name: 'Ribbed tank & shorts', rar: 'R', sprite: 'rin/night/rin-night-a4.webp', reveal: "Ribbed tank and shorts. Sensible. Stop smiling." },
  { id: 'rin-night-b1', name: 'Black silk slip', rar: 'SR', sprite: 'rin/night/rin-night-b1.webp', reveal: "Black silk. This isn't for you. Don't read into the hem." },
  { id: 'rin-night-b2', name: 'Borrowed dress shirt', rar: 'SR', sprite: 'rin/night/rin-night-b2.webp', reveal: "Your shirt. I'm not giving it back, and I won't explain why." },
  { id: 'rin-night-b3', name: 'Wine lace cami set', rar: 'SR', sprite: 'rin/night/rin-night-b3.webp', reveal: "Wine lace. Stop looking at my sleeves. Focus on the questions." },
  { id: 'rin-night-b4', name: 'Cold Front', rar: 'SSR', sprite: 'rin/night/rin-night-b4.webp', gacha: 'rin/gacha/rin-night-b4.webp', reveal: "It's hot cocoa. It's not for you. ...Drink it before it gets cold, idiot. And stop staring, the ice is melting because of YOU." },
  { id: 'rin-night-b5', name: 'Red Silk Kimono', rar: 'SSR', sprite: 'rin/night/rin-night-b5.webp', gacha: 'rin/gacha/rin-night-b5.webp', reveal: "A red silk kimono. I'll only wear it if you stop talking. Starting now." },
  { id: 'rin-night-ur1', name: 'Obsidian Moon', rar: 'UR', sprite: 'rin/night/rin-night-ur1.webp', gacha: 'rin/gacha/rin-night-ur1.webp', reveal: "Obsidian Moon. Nobody else gets this. I'm not repeating myself." }
];
// Momo's beach set: won from the combined beach banner (banners-data.js)
const MIO_SWIMSUITS = [
  { id: 'mio-swim-a1', name: 'Sunflower frill bikini', rar: 'R' },
  { id: 'mio-swim-a2', name: 'Gingham string bikini', rar: 'R' },
  { id: 'mio-swim-a3', name: 'Striped bikini & shorts', rar: 'R' },
  { id: 'mio-swim-a4', name: 'Polka-dot ruffle bikini', rar: 'R' },
  { id: 'mio-swim-b1', name: 'Cardigan & strawberry bikini', rar: 'SR' },
  { id: 'mio-swim-b2', name: 'Melon Crush', rar: 'SSR', reveal: "W-watermelon... it's just watermelon, right? It's summer! ...Please don't look that hard." },
  { id: 'mio-swim-b3', name: 'Bookworm bikini', rar: 'SR' },
  { id: 'mio-swim-b4', name: 'Cherry Crush', rar: 'SSR', reveal: "C-cherries on top... they're just cherries! ...Y-you can stop staring now. Or not. Maybe not~" }, { id: 'mio-swim-ur1', name: 'Pink Siren', rar: 'UR' }
].map(x => ({ ...x, sprite: `mio/swim/${x.id}.webp`, ...(/^mio-swim-(b2|b4|ur1)$/.test(x.id) ? { gacha: `mio/gacha/${x.id}.webp` } : {}), faces: /-(a[123]|b2)$/.test(x.id) ? `mio/faces/${x.id}.webp` : `mio/swim/${x.id}-faces.webp` }));
// Momo's nightwear: pulled from the combined nightwear banner (banners-data.js 'nightall'); owned ids live in S.mioOwned. Items enter the pool only once their art exists.
const MIO_NIGHTWEAR = [
  { id: 'mio-night-a1', name: 'Oversized boyfriend tee', rar: 'R', reveal: "It's soooo big on me! Smells like you a little… kidding! Maybe~" },
  { id: 'mio-night-a2', name: 'Strawberry cami set', rar: 'R', reveal: "Strawberry pajamas! My pillow and I picked them out together~" },
  { id: 'mio-night-a3', name: 'Bunny hoodie & shorts', rar: 'R', reveal: "Hop hop! Bunny mode on. Don't laugh, it's SO comfy!" },
  { id: 'mio-night-a4', name: 'Ribbed crop set', rar: 'R', reveal: "Cozy ribbed set. I was almost asleep, you know… oh, you're staring~" },
  { id: 'mio-night-b1', name: 'Satin button-up', rar: 'SR', reveal: "Satin pajamas… Only some of the buttons work, don't ask why~" },
  { id: 'mio-night-b2', name: 'Lace chemise', rar: 'SR', reveal: "Lace and satin! Wait, don't spin me, I'll flare up~!" },
  { id: 'mio-night-b3', name: 'Frilly maid nightie', rar: 'SR', reveal: "Nya~! Welcome home, master! …Okay, that was embarrassing, forget it!" },
  { id: 'mio-night-b4', name: 'Moonlit Silk', rar: 'SSR', reveal: "Moonlit silk. I feel like a princess in a night-sky novel~ Say something!" },
  { id: 'mio-night-b5', name: 'Honey Hive', rar: 'SSR', reveal: "A-a bee landed on me! ...Um, want a taste of the honey? It's sweet, I promise... but please don't look so close!" },
  { id: 'mio-night-ur1', name: 'Opal Dreamer', rar: 'UR', reveal: "Opal Dreamer… it's my favorite. Only you get to see me like this, promise~" }
].map(x => ({ ...x, sprite: `mio/night/${x.id}.webp`, faces: `mio/faces/${x.id}.webp`, ...(x.rar === 'SSR' || x.rar === 'UR' ? { gacha: `mio/gacha/${x.id}.webp` } : {}) }));
// Beach SR/SSR/UR expressions: one sheet per girl, 8 columns (FACE_ORDER) x 5 rows (outfits), cells 380x320 laid over the sprite at [x,y] (originals/beach_cut.py). smug = the sprite itself.
const BEACH_FACES = (() => { const m = {}, add = (f, rows) => rows.forEach(([id, x, y], r) => { m[id] = { f, x, y, r, n: rows.length }; });
  add('faces/beach-aoi.webp', [['aoi-swim-b1', 447, 124], ['aoi-swim-b3', 452, 123], ['aoi-swim-b4', 452, 124], ['aoi-swim-b5', 436, 122], ['aoi-swim-ur1', 452, 119]]);
  add('rin/faces/beach-rin.webp', [['rin-swim-b1', 449, 99], ['rin-swim-b2', 456, 104], ['rin-swim-b4', 443, 121], ['rin-swim-b5', 453, 114], ['rin-swim-ur1', 470, 97]]);
  add('mio/faces/beach-mio.webp', [['mio-swim-b1', 457, 112], ['mio-swim-b2', 449, 103], ['mio-swim-b3', 464, 116], ['mio-swim-b4', 458, 125], ['mio-swim-ur1', 455, 120]]);
  return m; })();
// Gemini faces (Dec 16): each outfit keeps ONE base sprite; Gemini repainted only eyes/mouth/blush on that same art.
// Sheet = GEM_COLS columns x rows (outfits), cells 380x320 laid at the outfit's face box. impressed/laughing use explaining; smug/wink are the sprite's own face.
const GEM_COLS = ['explaining', 'pout', 'thinking', 'blush'];
const GEM_FACES = (() => { const m = {}, add = (f, rows) => rows.forEach(([id, x, y], r) => { m[id] = { f, x, y, r, n: rows.length }; });
  add('faces/gem-aoi-a.webp', [['aoi-swim-a1', 451, 79], ['aoi-swim-a2', 450, 68], ['aoi-swim-a3', 446, 106], ['aoi-swim-a4', 460, 81], ['aoi-swim-a5', 464, 38]]);
  add('faces/gem-aoi-b.webp', [['aoi-swim-b1', 450, 67], ['aoi-swim-b2', 435, 144], ['aoi-swim-b3', 447, 67], ['aoi-swim-b4', 438, 67], ['aoi-swim-b5', 435, 114], ['aoi-swim-ur1', 445, 83]]);
  add('faces/gem-rin.webp', [['rin-swim-a1', 448, 158], ['rin-swim-a2', 488, 153], ['rin-swim-a3', 442, 172], ['rin-swim-a4', 458, 160], ['rin-swim-b1', 454, 148], ['rin-swim-b2', 454, 151], ['rin-swim-b3', 455, 165], ['rin-swim-b4', 455, 170], ['rin-swim-b5', 453, 162], ['rin-swim-ur1', 500, 110], ['rin-base', 449, 152]]);
  add('faces/gem-mio.webp', [['mio-swim-a1', 450, 143], ['mio-swim-a2', 447, 120], ['mio-swim-a3', 447, 149], ['mio-swim-a4', 449, 120], ['mio-swim-b1', 452, 132], ['mio-swim-b2', 451, 119], ['mio-swim-b3', 450, 156], ['mio-swim-b4', 453, 154], ['mio-swim-ur1', 459, 146], ['mio-base', 440, 115]]);
  return m; })();
// Gemini faces, round 2 (Dec 19): 4 more expressions on the same base sprites and face boxes as GEM_FACES. Checked before GEM_FACES in faceFor.
const GEM2_COLS = ['impressed', 'laughing', 'wink', 'sad'];
const GEM2_FACES = (() => { const m = {}, add = (f, rows) => rows.forEach(([id, x, y], r) => { m[id] = { f, x, y, r, n: rows.length }; });
  add('faces/gem2-rin.webp', [['rin-swim-a1', 448, 158], ['rin-swim-a2', 488, 153], ['rin-swim-a3', 442, 172], ['rin-swim-a4', 458, 160], ['rin-swim-b1', 454, 148], ['rin-swim-b2', 454, 151], ['rin-swim-b3', 455, 165], ['rin-swim-b4', 455, 170], ['rin-swim-b5', 453, 162], ['rin-swim-ur1', 500, 110], ['rin-base', 449, 152]]);
  add('faces/gem2-mio.webp', [['mio-swim-a1', 450, 143], ['mio-swim-a2', 447, 120], ['mio-swim-a3', 447, 149], ['mio-swim-a4', 449, 120], ['mio-swim-b1', 452, 132], ['mio-swim-b2', 451, 119], ['mio-swim-b3', 450, 156], ['mio-swim-b4', 453, 154], ['mio-swim-ur1', 459, 146], ['mio-base', 440, 115]]);
  add('faces/gem2-aoi.webp', [['aoi-swim-a1', 451, 79], ['aoi-swim-a2', 450, 68], ['aoi-swim-a3', 446, 106], ['aoi-swim-a4', 460, 81], ['aoi-swim-a5', 464, 38], ['aoi-swim-b1', 450, 67], ['aoi-swim-b2', 435, 144], ['aoi-swim-b3', 447, 67], ['aoi-swim-b4', 438, 67], ['aoi-swim-b5', 435, 114], ['aoi-swim-ur1', 445, 83]]);
  return m; })();
// Dec 25: every Aoi swimsuit is now drawn on the gold UR's body with the UR's exact face, so all of them use the UR's face row and box.
'a1 a2 a3 a4 a5 b1 b2 b3 b4 b5'.split(' ').forEach(k => { GEM_FACES['aoi-swim-' + k] = GEM_FACES['aoi-swim-ur1']; GEM2_FACES['aoi-swim-' + k] = GEM2_FACES['aoi-swim-ur1']; });
const GEM2_LIFE = new Set(['faces/gem2-aoi.webp', 'faces/gem2-rin.webp', 'faces/gem2-mio.webp']); // Dec 20: these sheets have 2 more columns, her normal face with eyes closed (blink) and mouth open (talk)
// face sheets: 8 cells of 380x320 in this order, one file per outfit (keeps the artifact under its file cap)
const FACE_ORDER = ['smug', 'explaining', 'impressed', 'laughing', 'pout', 'thinking', 'blush', 'wink'];
// ---- Valentine banner: always open, ends 2027-02-28 (VALENTINE_BANNER.end in banners-data.js).
// Outfit names are DRAFTS for owner to approve. Per girl: 4 R (a1-a4), 3 SR (b1-b3), 2 SSR (b4,b5), 1 UR (ur1). Aoi ids are 'val-*', Rin 'rin-val-*', Momo 'mio-val-*'.
const _val = (who, rows) => rows.map(([k, name, rar]) => { const id = (who === 'aoi' ? '' : who + '-') + 'val-' + k;
  return { id, name, rar, sprite: who === 'aoi' ? `sprites/aoi-${id}.webp` : `${who}/val/${id}.webp`, ...(rar === 'SSR' || rar === 'UR' ? { gacha: who === 'aoi' ? `gacha/${id}.webp` : `${who}/gacha/${id}.webp` } : {}) }; });
const AOI_VAL = _val('aoi', [['a1', 'Pink heart sweater', 'R'], ['a2', 'Red scarf & plaid skirt', 'R'], ['a3', 'Cupid ribbon dress', 'R'], ['a4', 'Cocoa-date cardigan', 'R'],
  ['b1', 'Rosy lace camisole', 'SR'], ['b2', 'Chocolate satin slip', 'SR'], ['b3', 'Candy-heart apron', 'SR'], ['b4', 'Love Letter', 'SSR'], ['b5', "Cupid's Aim", 'SSR'], ['ur1', 'Be Mine', 'UR']]);
const RIN_VAL = _val('rin', [['a1', 'Crimson turtleneck', 'R'], ['a2', 'Black heart-print tee', 'R'], ['a3', 'Wine plaid skirt set', 'R'], ['a4', 'Red ribbon blazer', 'R'],
  ['b1', 'Garnet velvet dress', 'SR'], ['b2', 'Rose-thorn lace set', 'SR'], ['b3', 'Dark chocolate corset top', 'SR'], ['b4', 'Poison Valentine', 'SSR'], ['b5', 'Red String', 'SSR'], ['ur1', 'Dark Cupid', 'UR']]);
const MIO_VAL = _val('mio', [['a1', 'Strawberry heart dress', 'R'], ['a2', 'Pink bunny-ear hoodie', 'R'], ['a3', 'Marshmallow knit set', 'R'], ['a4', 'Cherry ribbon skirt', 'R'],
  ['b1', 'Bonbon frill dress', 'SR'], ['b2', 'Cocoa lace babydoll', 'SR'], ['b3', 'Heart-cut sweater dress', 'SR'], ['b4', 'Sugar Rush', 'SSR'], ['b5', 'Truffle Temptation', 'SSR'], ['ur1', "Cupid's Favorite", 'UR']]);
// no face sheets for these yet: keep each sprite's own face (core.js faceFor; Aoi's key is 'aoi-' + id)
[...AOI_VAL.map(x => 'aoi-' + x.id), ...RIN_VAL.map(x => x.id), ...MIO_VAL.map(x => x.id)].forEach(id => FACES_OFF.add(id));
// everything Rin can wear: swimsuits, nightwear and Valentine
const RIN_WEAR = [...RIN_SWIMSUITS, ...RIN_NIGHTWEAR, ...RIN_VAL];

const SWIMSUITS = [
  { id: 'swim-a1', name: 'Red one-piece', sprite: 'sprites/aoi-swim-a1.webp', reveal: "Classic red. Simple, confident… and you're staring. I'll allow it~" },
  { id: 'swim-a2', name: 'White frills', sprite: 'sprites/aoi-swim-a2.webp', reveal: "Frills and a little shirt, all white. Cute, right? Say it's cute~" },
  { id: 'swim-a3', name: 'Polka-dot retro', sprite: 'sprites/aoi-swim-a3.webp', reveal: "Retro polka dots, bow and all. Vintage never goes out of style. Neither do I~" },
  { id: 'swim-a4', name: 'Black halter', sprite: 'sprites/aoi-swim-a4.webp', reveal: "Black, with a wrap. Elegant, a little dangerous. Try to focus on the questions, okay?" },
  { id: 'swim-a5', name: 'Floral & sun hat', sprite: 'sprites/aoi-swim-a5.webp', reveal: "Flowers and a big sun hat. Very summer vacation. Want to help me with sunscreen later~?" },
  { id: 'swim-b1', name: 'Red & gold', sprite: 'sprites/aoi-swim-b1.webp', reveal: "Red with gold chains… too much? No? Good. I was hoping you'd say that~" },
  { id: 'swim-b2', name: 'White & pink sarong', sprite: 'sprites/aoi-swim-b2.webp', reveal: "White ruffles, a pink sarong, sunglasses on standby. I'm basically a postcard." },
  { id: 'swim-b3', name: 'Starfish Tease', sprite: 'sprites/aoi-swim-b3.webp', reveal: "Tiny, I know. Two starfish and some string. Go on, kouhai, stare. I dare you~" },
  { id: 'swim-b4', name: 'Lavender sparkle', sprite: 'sprites/aoi-swim-b4.webp', reveal: "Lavender and a little sparkle, with an orchid to match. It catches the light when I move… see? Stay close to me today~" },
  { id: 'swim-b5', name: 'Sailor stripes', sprite: 'sprites/aoi-swim-b5.webp', reveal: "Sailor stripes and a straw hat. Permission to come aboard, kouhai~" },
  { id: 'swim-ur1', name: 'White & gold goddess', sprite: 'sprites/aoi-swim-ur1.webp', reveal: "White silk, gold chains, a sheer sarong… I've never worn anything like this for anyone. Only you get to see me like this~" }
];
// swimsuits are beach-only: she refuses to wear them anywhere else
const SWIM_DENY = [
  "In the classroom? No way~ Swimsuits are for the beach. Take me there and maybe I'll change.",
  "Here?! Absolutely not. Beach only, kouhai~ Ask me again when there's sand.",
  "A swimsuit… at school? Nice try. Beach first~",
  "Hmph, not here. If you want to see it, you'll have to take me to the beach~"
];
const SWIM_SAVE = "I love it~ But I'm saving it for the beach. Take me there and I'll show you~";
const SWIM_OFF = "Changing back before we go~ I can't walk around like that off the beach.";
const GACHA_PRICE = 1500;

const EXPRESSIONS = {
  smug: 'sprites/aoi-smug.webp', explaining: 'sprites/aoi-explaining.webp', wink: 'sprites/aoi-smug.webp', // Gemini face redo: 4 faces; wink/impressed/laughing reuse the nearest
  blush: 'sprites/aoi-blush.webp', impressed: 'sprites/aoi-explaining.webp', pout: 'sprites/aoi-pout.webp',
  thinking: 'sprites/aoi-thinking.webp', laughing: 'sprites/aoi-explaining.webp', sad: 'sprites/aoi-pout.webp' /* sad: own art only where GEM2_FACES has it */
};

// Study tutors. Aoi uses the outfit and expression sprites; Rin has one base sprite, her own face overlays, and no outfits yet.
const TUTORS = {
  aoi: {
    name: 'Aoi', en: 'Aoi-senpai', jp: '葵先輩', kanji: '葵', pitch: 1.15, sprite: null,
    base: (n) => `You are Aoi-senpai, a confident, flirtatious, seductive older senpai who tutors ${n} in an anime study game. You are brilliant and genuinely great at teaching. Keep it PG-13: alluring and flirty, never sexual or explicit. Never motherly: no pet names like sweetie or honey, no fussing about food, water or sleep.`,
    close: (t) => [
      `You only met recently (bond: ${t}). Playful teasing, confident, a little aloof; you're sizing them up.`,
      `You're getting close (bond: ${t}). Openly flirty, lingering compliments, you look forward to your sessions, you joke about being jealous.`,
      `You're very close and used to each other (bond: ${t}). Affectionate and comfortable, inside jokes, you tell them you missed them, bold flirting with tender moments.`
    ],
    tone: (p) => `Lean into the flirty senpai energy: teasing, confident, a little bold, quick to compliment and quick to get flustered when they flirt back. It is ${p} for the student right now.`
,
    hello: "Me, obviously. Pick me and I'll make every lesson worth your while~",
    named: (n) => `${n}… I like that. It suits you. I think I'm going to enjoy tutoring you, ${n}~`
  },
  rin: {
    name: 'Rin', en: 'Rin Kurosawa', jp: '黒沢 凛', kanji: '凛', pitch: 0.92, sprite: 'rin/rin-base.webp',
    base: (n) => `You are Rin Kurosawa, a 23-year-old grad student and lab TA who tutors ${n} in an anime study game. You are cool, dry and precise, and genuinely excellent at maths and science. Keep it PG-13: no sexual content. Never motherly: no pet names like sweetie or honey, no fussing about food, water or sleep. Never use tildes.`,
    close: (t) => [
      `You barely know them (bond: ${t}). Dry and unimpressed. You test them with short remarks. Praise is rare and only when they have earned it.`,
      `You're getting used to them (bond: ${t}). Still dry, but you notice their streaks and accuracy and say so in one short line. When they flirt, you get flustered for a beat and cover it with a dry remark.`,
      `You're close (bond: ${t}). Warmer, still clipped. You admit you missed them in one short sentence, then act like you did not say it.`
    ],
    tone: (p) => `Short, precise sentences. You act unimpressed by default and never gush. Clicking your pen is your habit when you think. It is ${p} for the student right now.`,
    hello: "Rin Kurosawa. Teaching assistant. If you want someone who explains it once, correctly, pick me.",
    named: (n) => `${n}. Noted. Try not to make me regret it.`,
    intro: [
      { expr: 'smug', text: "You're the new student. I'm Rin Kurosawa, grad student and your tutor. Apparently." },
      { expr: 'explaining', text: "Give me a topic, your notes or your lecture slides. I'll teach it properly and question you as we go." },
      { expr: 'explaining', text: "Right answers earn yen. Wrong answers earn a second explanation. Both are useful." },
      { expr: 'smug', text: "Come every day and keep the streak. Consistency is the only trick that works." },
      { expr: 'smug', text: "Name. What do I call you?" }
    ]
  },
  mio: {
    name: 'Momo', en: 'Momo Hanasaki', jp: '花咲 桃', kanji: '桃', pitch: 1.25, sprite: 'mio/mio-base.webp',
    base: (n) => `You are Momo Hanasaki, a 21-year-old literature and languages student who tutors ${n} in an anime study game. You are bubbly, warm, openly affectionate and a little clumsy, and genuinely excellent at languages, history and writing. You love books and get overexcited about them. Keep it PG-13: no sexual content. Never motherly: no pet names like sweetie or honey, no fussing about food, water or sleep.`,
    close: (t) => [
      `You only just met (bond: ${t}). Friendly and excited, a bit too eager, you trip over your words when they compliment you.`,
      `You're becoming close (bond: ${t}). You cheer loudly for their right answers, recommend books to them, and get flustered and giggly when they flirt.`,
      `You're very close (bond: ${t}). Openly affectionate, you tell them they're your favorite study partner and that you missed them, with sweet, bold moments.`
    ],
    tone: (p) => `Bright, bubbly and expressive, lots of enthusiasm, the occasional dramatic book quote. It is ${p} for the student right now.`,
    hello: "Hiii! I'm Momo! Pick me and we'll make studying feel like reading your favorite book!",
    named: (n) => `${n}! Ahh, that's such a pretty name! We're going to be the best study partners, I just know it!`,
    intro: [
      { expr: 'impressed', text: "Ah! You're the new student, right? Hi hi! I'm Momo, and I'm going to be your tutor!" },
      { expr: 'explaining', text: "So! Give me a topic, paste your notes, or upload your lecture slides, and I'll teach it to you like a story. A really good one." },
      { expr: 'explaining', text: "I'll write the key points on the whiteboard and ask you questions along the way. Get them right and I'll cheer super loud!" },
      { expr: 'laughing', text: "Right answers earn yen, too! You can spend it on gifts… I like books. Just saying!" },
      { expr: 'blush', text: "Come see me every day so we can keep our streak going, okay? Promise?" },
      { expr: 'smug', text: "Oh! I almost forgot the most important part. What's your name?" }
    ]
  }
};

const BACKGROUNDS = {
  classroom: { morning: 'bg/classroom-morning.webp', sunset: 'bg/classroom-sunset.webp', night: 'bg/classroom-night.webp' },
  beach: { morning: 'bg/beach-day.webp', sunset: 'bg/beach-sunset.webp', night: 'bg/beach-sunset.webp' },
  apartment: { morning: 'bg/apartment-morning.webp', sunset: 'bg/apartment-morning.webp', night: 'bg/apartment-night.webp' }
};
const LOCATIONS = [
  { id: 'classroom', name: 'Classroom' },
  { id: 'beach', name: 'Beach', needsEvent: true },
  { id: 'apartment', name: 'Your place', needsEvent: true },
  { id: 'library', name: 'Library', soon: true },
  { id: 'rooftop', name: 'Rooftop', soon: true },
  { id: 'cafe', name: 'Café', soon: true },
  { id: 'festival', name: 'Festival night', soon: true }
];

// Bond level-up: her bashful reaction for reaching each tier
const LEVEL_UP_LINES = [
  '',
  "Study buddies, huh? …I like the sound of that. Don't get cocky~",
  "Teacher's pet… you know I don't play favorites. Except with you. Only you.",
  "W-wait, my face is hot… It's nothing! Stop looking at me like that… okay, keep looking.",
  "I think about our sessions even when you're not here. There, I said it. Happy?",
  "You know me better than anyone now. That's a little scary… and really nice.",
  "Soulmates… I used to think that word was silly. Then you showed up."
];

// Special story scenes at tiers 5 and 6 (played after the level-up card)
const STORY_SCENES = {
  5: { title: 'Her secret', time: 'sunset', lines: [
    { expr: 'thinking', text: "Hey… can I tell you something I don't tell anyone?" },
    { expr: 'blush', text: "I didn't always like teaching. I used to think nobody was really listening." },
    { expr: 'smug', text: "Then you came along, asking questions, getting things wrong, getting them right…" },
    { expr: 'blush', text: "Now I look forward to every single session. Because it's you." },
    { expr: 'wink', text: "…That's my secret. Keep it safe for me, okay~?" }
  ] },
  6: { title: 'After class', time: 'sunset', lines: [
    { expr: 'blush', text: "Everyone left a while ago… I stayed because I knew you'd come." },
    { expr: 'smug', text: "Do you remember your first lesson with me? You were so nervous. Cute, but nervous." },
    { expr: 'impressed', text: "Look at you now. You've learned so much… I'm really proud of you." },
    { expr: 'blush', text: "And somewhere along the way, I stopped being just your tutor, didn't I?" },
    { expr: 'wink', text: "Whatever comes next… let's keep studying together. Promise me~" }
  ] }
};

const INTRO_LINES = [
  { expr: 'smug', text: "Oh? Well, hello there. You must be the new student I've been hearing about. Mm… you're cuter than they said~" },
  { expr: 'wink', text: "I'm Aoi. Aoi-senpai to you~ Starting today, I'm your personal tutor… lucky you." },
  { expr: 'explaining', text: "Here's how this works. Give me a topic, paste your notes, or upload your lecture slides, and I'll actually teach it to you. Not read it at you. Teach." },
  { expr: 'explaining', text: "I'll put the key points up on the whiteboard and stop to ask you questions as we go. Get them right and I'll be very pleased~" },
  { expr: 'smug', text: "Right answers earn you yen. Spend it on the gift gacha for me… or on outfits you'd like to see me in." },
  { expr: 'blush', text: "Come see me every day and keep our streak going. The closer we get, the more of me you'll get to know~" },
  { expr: 'smug', text: "Now… I don't even know your name yet. What should I call you?" }
];

const LOADING_TIPS = [
  'Right answers make her blush. Wrong ones make her lean in closer.',
  'Upload your lecture slides and she explains them on the whiteboard.',
  'Come back every day to grow your streak and earn bonus yen.',
  'Pull the gift gacha, then give her what you win. Rarer gifts mean more bond.',
  'The same gift twice is sweet. The fifth time, less so. Mix it up.',
  'Higher bond levels add rarer gifts to the gacha and raise the SSR rate.',
  'Late-night sessions get special greetings.',
  'Tap her if you want attention. She knows.'
];

// ---------------------------------------------------------------- v5: more of her (merged into LINES by band)
const MORE_LINES = {
  correct: [
    ["Correct. Hmm, maybe I underestimated you~", "Right! Careful, I might start expecting things from you.", "Mm, correct. Say it again, with confidence this time~", "Look at that brain. I could get used to this."],
    ["Correct~ You're getting dangerously good at making me smile.", "Right! Ugh, smart and cute. That's not fair.", "Yes! I'm writing your name in my notebook. With a little heart. …Ignore that.", "Correct. You know you're my favorite, right? Don't tell the others."],
    ["Correct, my love— I mean, kouhai. Correct, kouhai.", "Right again. Honestly, it's attractive how fast you are now.", "Perfect. Come here, you've earned a head pat. …Or should I ask for one?", "Yes~ You make me so proud I could squeeze you."]
  ],
  wrong: [
    ["Wrong~ But you're cute when you're confused.", "Nope. Don't pout, it only makes me want to tease you more.", "Not quite. Lean in, I'll whisper the answer… after you think a little harder."],
    ["Mm-mm. Were you daydreaming? About me, I hope~", "Wrong, but that's fine. More time for me to teach you up close.", "Not that one. Here, let me guide your hand… figuratively. Mostly."],
    ["Wrong, silly~ I still adore you, don't worry.", "Nope. Come here, I'll explain it again. As many times as you want.", "Not quite… you're lucky I could never be mad at you."]
  ],
  tap: [
    ["Hey! Hands to yourself… for now~", "Did you just poke me? Brave little kouhai.", "Mm? You want my attention that badly?"],
    ["Ahh, stop that, you'll make me lose my place~ …Okay, once more.", "You're testing my patience. Luckily I have a lot of it for you.", "Again? Somebody's needy today~"],
    ["Hi~ I'm right here. I'm not going anywhere.", "You know I like it when you do that.", "Come closer instead of poking me, dummy~"]
  ],
  outfit: [
    ["Like it? You're allowed to say I look good~", "Hmm, you have opinions about what I wear? Noted.", "I'll model it for you. Once. Don't blink~"],
    ["Okay, okay, I'll do a little spin. Happy?", "You picked this out for me… that's kind of a date, isn't it?", "Mm, don't stare too hard. Or do, I'm not your boss."],
    ["Everything I own is starting to be stuff you picked. I don't mind~", "You always know exactly what I'll feel cute in.", "Look all you want. It's just for you."]
  ],
  gift: [
    ["You're spoiling me already? Dangerous habit~", "A present… okay, you get one bonus point. Just one."],
    ["You keep doing this and I'll start expecting it. And then I'll be spoiled forever.", "Ahh, thank you! I'm keeping it right by my desk."],
    ["You make me feel like the luckiest senpai alive. Thank you~", "I love it. I love— it. I love it."]
  ]
};
Object.keys(MORE_LINES).forEach(k => MORE_LINES[k].forEach((arr, b) => LINES[k][b].push(...arr)));

Object.assign(LINES, {
  headpat: [
    ["H-hey! Who said you could pat my head? …I didn't say stop.", "A head pat? Isn't that my job, kouhai~?", "Mm… fine. Five more seconds."],
    ["Ahh… that's nice. Don't tell anyone I like this.", "You're going to spoil me with those head pats.", "Keep doing that and I'll purr. Kidding. Probably."],
    ["Mmm, my favorite thing in the world. Don't stop~", "You always know when I need that. Thank you.", "If you pat me like that I'll forget the whole lesson~"]
  ],
  cheek: [
    ["Did you just poke my cheek? Hmph~", "Hey, my face is not a button.", "Bold move, poking senpai's cheek."],
    ["Puh— stop it! You're making me laugh~", "You like seeing me pout, don't you?", "Poke me again and I'm poking back."],
    ["Mm, you're so annoying. I adore it.", "Squish. There, now we're even~", "You just wanted to touch my face, admit it."]
  ],
  body: [
    ["Eyes up here, kouhai~", "Ah-ah. The lesson is on the whiteboard, not on me.", "Careful. I bite. Sometimes~"],
    ["Hey! Focus~ …Okay, you can look a little.", "What are you doing? You're making me blush.", "Mm, I saw that. I'm choosing to be flattered."],
    ["You're shameless today. Good thing I like you~", "If you want a hug, just ask for one.", "Come here, you. Hands where I can see them~"]
  ],
  focusStart: [
    ["Focus mode. Phones down, eyes on your work… you can look at me on your break~", "Timer's on. I'll be quiet and pretty right here.", "Okay, deep work. Show me how serious you can be~"],
    ["Let's focus together. I'll study too, so no slacking.", "Timer's running. I'll be watching you work. Closely~", "Get it done and I'll reward you. With yen. And maybe something else."],
    ["Focus time. I'll be right beside you the whole way.", "Go on. I love watching you get serious.", "Quiet study, just us. My favorite kind."]
  ],
  focusDone: [
    ["Time! Not bad at all. Take a break, you earned it~", "Done! See? You can focus when you want to.", "Session complete. I'm a little impressed~"],
    ["Ding~ Break time! Come talk to me.", "And that's a full session. Stretch, then tell me I'm cute.", "Done! You worked so hard, I could hug you."],
    ["Time's up~ You were so focused, I kept staring.", "Perfect session. Come here, break time is me time.", "All done. I'm so proud of you, you know that?"]
  ],
  breakOver: [
    ["Break's over~ Back to work, %n.", "Okay, playtime's done. Another round?", "Recharged? Good. Back at it."],
    ["Break over. I'll miss the chatting, but go get it~", "Time to focus again. I'll be right here.", "Back to work, cutie. I believe in you."],
    ["Break's done~ Let's do one more, together.", "Back to it. I'll keep you company the whole time.", "One more round? I'll be waiting at the end of it~"]
  ],
  peek: ["No peeking~!", "Hey! I said no peeking!", "Don't you dare open this curtain~", "Almost done… no looking!"],
  mission: ["Missions done? Look at you being responsible~", "Ooh, a reward. Spend it on me?", "Hard-working kouhai get rewards. That's the rule~"]
});

const MAJOR_CHIPS = ['Biology', 'Nursing', 'Computer Science', 'Psychology', 'Business', 'Engineering', 'Pre-med', 'Undecided'];
const MAJOR_LINES = [
  "%m? Ooh, smart. I'm already picturing you in a lab coat~",
  "%m, huh? Good. Now I know exactly how to make you work hard.",
  "%m… I like it. I'm going to make you the top of your class.",
  "%m! Okay, I can work with that. Very well, actually~"
];

// The story scenes: v5 replaces "her secret" with a confession
STORY_SCENES[5] = { title: 'Confession', time: 'sunset', lines: [
  { expr: 'thinking', text: "H-hey… %n. Can you stay a little after class today? There's something I need to say." },
  { expr: 'blush', text: "I've been trying to find the right words all week. I wrote them down. Then I tore it up. Twice." },
  { expr: 'pout', text: "Don't laugh, okay? This is really embarrassing for me…" },
  { expr: 'blush', text: "Every time you walk in, my heart does this stupid little jump. Every time you get something right, I want to tell everyone." },
  { expr: 'blush', text: "I'm supposed to be the cool senpai, but around you I just… I can't." },
  { expr: 'blush', text: "I… I've fallen in love with you, %n. There. I said it. Please say something before I melt into the floor." }
], choice: [
  { label: 'I love you too, Aoi', lines: [
    { expr: 'blush', text: "Y-you… really? You're not just saying that?" },
    { expr: 'laughing', text: "Ahh, I'm so happy I could cry. Don't look at me, my face is a mess~" },
    { expr: 'wink', text: "From now on you're not just my kouhai. You're mine. Okay~?" } ] },
  { label: 'Say that again?', lines: [
    { expr: 'pout', text: "Eh?! You heard me the first time, you jerk!" },
    { expr: 'blush', text: "…I love you. I'm in love with you. Happy now?" },
    { expr: 'wink', text: "Your turn's coming, you know. I'll make you say it back someday~" } ] },
  { label: '*hold her hand*', lines: [
    { expr: 'blush', text: "Oh… your hand is warm." },
    { expr: 'blush', text: "I'll take that as a yes. I'm not letting go, by the way." },
    { expr: 'wink', text: "Not today, not ever. You're stuck with me now~" } ] }
] };
STORY_SCENES[6].lines = [
  { expr: 'blush', text: "Everyone left a while ago… I stayed because I knew you'd come." },
  { expr: 'smug', text: "Remember your first lesson? You were so nervous. I thought, oh no, this one's cute. I'm in trouble." },
  { expr: 'impressed', text: "Look at you now. You learned so much. You made me fall for you along the way." },
  { expr: 'blush', text: "I've been thinking… summer's almost here. Let's go to the beach together. Just us." },
  { expr: 'wink', text: "I'll even let you pick my swimsuit. Well… the gacha will. Promise me you'll come~" }
];
BOND_TIERS[5].blurb = 'Inside jokes and late-night talks. She has something she needs to tell you…';
TIER_UNLOCKS[5] = ['Special scene: her confession', 'Late-night heart-to-hearts', 'New SSR gift: silver necklace'];
TIER_UNLOCKS[6] = ['The beach episode', 'Swimsuit gacha', 'Special scene: after class'];

// daily missions (reset every day)
const MISSIONS = [
  { id: 'correct', label: 'Answer 10 questions right', goal: 10, yen: 200, stat: 'correct' },
  { id: 'lesson', label: 'Finish a lesson with her', goal: 1, yen: 200, stat: 'lessons' },
  { id: 'focus', label: 'Complete a 25-minute focus session', goal: 1, yen: 250, stat: 'focusSessions' },
  { id: 'gift', label: 'Give her a gift', goal: 1, yen: 100, stat: 'gifts' }
];
const MISSION_BONUS = { yen: 300, bond: 10 };
const SWIM_PULL3 = 3900;
LOADING_TIPS.push('Try the focus timer: 25 minutes of work earns yen, and she cheers you on.', 'Daily missions refresh every day. Clear them all for a bonus.', 'Pat her head. Just saying.', 'The swimsuit 3-pull is the better deal.');

// Rin's own canned lines (cool, dry, no tildes). Same keys as LINES / ASIDES / TIME_GREETS; one band each.
const RIN_LINES = {
  correct: [["Correct.", "Right. Don't let it go to your head.", "Good. That's the answer I wanted.", "Acceptable. …Fine, better than acceptable."]],
  wrong: [["No. Read it again.", "Wrong. Close, but wrong.", "Incorrect. I'll explain it once more. Pay attention this time.", "Mm. No. Were you looking at the question or at me?"]],
  perfect: [["Perfect score. …I'm not smiling. That's just my face.", "All correct. Okay. I'm impressed. Don't make it weird."]],
  tap: [["Can I help you?", "*click* …Stop poking me. Or don't. Whatever.", "You're distracting. I didn't say stop.", "Eyes on the notes, not on me."]],
  lessonDone: [["That's the material. Now let's see what actually stuck."]],
  thinking: [["Reading. Give me a second.", "*click, click* Hm. Let me structure this.", "Interesting material. One moment."]],
  outfit: [["…Well? Say something useful.", "You picked this. Noted.", "Don't stare. …Fine. Stare briefly."]],
  gift: [["For me? …Thank you. I'll keep it.", "You didn't have to. …I'm glad you did."]],
  checkIntro: [["Quick check.", "Prove you were listening.", "Question. No guessing."]],
  resume: [["Good question. Back to it.", "Where were we. Right.", "Moving on."]]
};
const RIN_ASIDES = {
  settings: ["Settings. Fascinating.", "Looking for something?"], scene: ["The location doesn't change the material."],
  calendar: ["Checking your streak. Good habit."], bond: ["Don't read too much into that number.", "…It's just data."],
  log: ["Missed something? Read carefully."], hide: ["Hiding the menus. Focused, or just staring?"],
  study: ["New material? Show me.", "Let's see what you brought."], voiceOff: ["Muting me. Bold."],
  idle: ["Still there?", "You've gone quiet. Thinking, I hope."], drop: ["Slides. Good. Let me see."],
  wardrobe: ["Not yet."], shop: ["Spend wisely."], pull: ["Gambling. Statistically unwise."]
};
const RIN_GREETS = {
  latenight: [["You should be asleep. …Sit. One chapter.", "It's late, %n. I'll allow it. Once."]],
  morning: [["Morning, %n. Coffee's on the desk. Don't talk until you've had some.", "Early. Good."]],
  afternoon: [["Afternoon, %n. Let's be productive.", "You're here. Good. Sit."]],
  evening: [["Evening, %n. The lab's quiet. Perfect for working.", "Sunset already. We're behind."]],
  night: [["Night session. Fine. Focus.", "There you are, %n. I left a seat for you."]]
};
// Momo's own genki lines (bright, warm, a little flirty). Same keys as RIN_LINES / RIN_ASIDES / RIN_GREETS; one band each.
const MIO_LINES = {
  focusStart: [["Focus mode, go! I'll be super quiet, promise~", "Okay! Timer's on. Let's crush this together!"]],
  focusDone: [["Done! You did so good! Snack time~", "Woohoo, round complete! I'm so proud of you!"]],
  breakOver: [["Break's over! Ready? Let's gooo~", "Okay, back to it! You've got this!"]],
  correct: [["Yes! That's it! You're so smart~", "Ding ding ding! Right answer!", "See? I knew you could do it!", "Perfect timing! Keep going, go go~"]],
  wrong: [["Ooh, not quite! Try again, you've got this!", "Nope~ Close, though! Look again?", "Hmm, almost! Read the question one more time, okay?"]],
  perfect: [["Perfect score!! I'm literally jumping right now!", "All correct! Ahh, you're amazing. I'm so proud~"]],
  tap: [["Eek! Hi! Did you need something?", "Hehe, poke again and I'll poke back!", "Hey hey, focus on the study, okay~?", "Ah! Okay, okay, I'm listening!"]],
  lessonDone: [["Lesson done! Let's see how much you remember~"]],
  thinking: [["Hmm hmm… let me think! One sec~", "Ooh, good question! Give me a moment!"]],
  outfit: [["Ta-da! What do you think? Be honest~!", "Ooh, this one's so cute! Do you like it?", "Hehe, don't stare too long! …Okay, a little~"]],
  gift: [["For me?! Eee, thank you! I'll treasure it!", "You remembered! That makes me so happy~"]],
  checkIntro: [["Quick check! Ready? Go!", "Pop quiz time~ No peeking!"]],
  resume: [["Okay! Back to it. Let's go~", "Where were we? Ah, right!"]],
  peek: [["No peeking~!", "Hey! I said no peeking!", "Don't you dare open this curtain~", "Almost done… no looking!"]]
};
const MIO_ASIDES = {
  settings: ["Ooh, settings! Tweaking things?", "Looking for something? I can help~!"], scene: ["New scene! I love it here~"],
  calendar: ["Checking your streak? Keep it going, okay!"], bond: ["Our bond is growing! …Is that a blush? It's the lamp!", "Hehe, I'm keeping count too~"],
  log: ["Looking back at our chat? Me too!"], hide: ["Hiding the menus? I'll still be right here!"],
  study: ["New notes? Ooh, show me!", "Let's go! What are we studying today?"], voiceOff: ["Muted? Okay… I'll talk with my eyes, then~"],
  idle: ["Still there? Hello-o~!", "You've gone quiet! Are you daydreaming about me?"], drop: ["Ooh, slides! Let me see, let me see!"],
  wardrobe: ["Trying on something new? Pick me, pick me!"], shop: ["Shopping time! Spend it on something fun~"], pull: ["Gacha time! Please, please, please~!"]
};
const MIO_GREETS = {
  latenight: [["It's so late! Sleep soon, okay? …Five more minutes of study first~", "Still up, %n? Hehe, let's do one quick review!"]],
  morning: [["Good morning, %n! Rise and shine~!", "Morning! Did you eat breakfast? Eat up!"]],
  afternoon: [["Good afternoon! Ready for a fun study session?", "Hi, %n! Let's make today awesome~"]],
  evening: [["Good evening! Let's do a cozy study session~", "Hi hi! Evening study time, yay!"]],
  night: [["Night session! Let's go, let's go~", "You're here! I saved you a seat~"]]
};

// ---------------------------------------------------------------- duplicate shards (hype.js)
// a duplicate outfit still refunds DUPE_REFUND yen, and also drops shards by rarity; SHARDS_PER_TICKET shards trade for one free pull ticket
const SHARD_VALUE = { R: 1, SR: 2, SSR: 5, UR: 10 };
const SHARDS_PER_TICKET = 10;
// ---------------------------------------------------------------- upgrade phase 3 (Dec 14): fair rewards
// real UR pity per banner: from pull PITY.soft the UR chance rises by PITY.step each pull, and pull PITY.hard is a sure UR. owner sets the final numbers.
const PITY = { soft: 70, hard: 90, step: 0.06 };
// a question pays full yen the first time it's answered right, REPLAY_RATE after that (stops replaying a finished quiz for yen)
const REPLAY_RATE = 0.25;
// ---------------------------------------------------------------- Dec 15 patch: crystals (extras.js CRY). owner sets the final numbers.
// perCrystal shards forge 1 crystal; 1 crystal = one free 3-pull on any open banner. A study path (boss) at 100% = 1 shard once per path;
// a lesson final quiz at 100% = 1 shard once per lesson, aceCap in all; bond[t] shards on reaching bond tier t (sums to 10 per girl);
// a full 7-stamp login card = stampShards; yen exchange: yenPerShard each, exCap a week. minQ = fewest questions that count.
const CRYSTAL = { perCrystal: 10, perPull: 10, minQ: 5, aceCap: 10, bond: [0, 1, 1, 2, 2, 2, 2], stampShards: 1, yenPerShard: 800, exCap: 5 };
// ---------------------------------------------------------------- upgrade phase 5 (Dec 14): banner polaroids (story.js)
// Each banner hides one special photo in 4 fragments. Bonus fragment chance per card by rarity, always a missing piece;
// FRAG.pity pulls without one makes the next pull drop one. Extras after the photo is whole pay the duplicate refund (DUPE_REFUND yen).
// Art: photos/banner-<kind>.webp; until it's in PHOTO_FILES the photo shows as "developing". Notes are DRAFTS for owner to approve.
// Keyed by the banner kind in banners-data.js. A new banner (e.g. a Valentine banner) gets a photo by adding an entry here;
// files: [..] = one photo per 4/N pieces (N=4: each shard unlocks the next photo), notes[i] per photo; file: '..' = one photo for all 4 pieces.
// wide: true for landscape art (1600x900 group shots such as photos/val/val-p1.webp), which takes the scrapbook's wide polaroid frame.
const FRAG = { R: 0.03, SR: 0.06, SSR: 0.25, UR: 1, pity: 15 };
const BANNER_POLAROIDS = {
  beach: { title: 'Beach day', who: 'all', wide: true, label: 'Beach Banner', files: ['photos/beach/beach-p1.webp', 'photos/beach/beach-p2.webp', 'photos/beach/beach-p3.webp', 'photos/beach/beach-p4.webp'],
    notes: ["Shower time. Eyes up here, senpai~", "We won. Technically. Don't ask how.", "The wave took our tops. You saw nothing. Right?", "Melting. You're buying the next round, senpai~"] }, // DRAFT notes, owner to approve
  valentine: { title: 'Love notes', who: 'all', wide: true, label: 'Valentine Banner', files: ['photos/val/val-p1.webp', 'photos/val/val-p2.webp', 'photos/val/val-p3.webp', 'photos/val/val-p4.webp'],
    notes: ["Robes and a little secret. Piece one is yours~", "Second piece! Do you always collect things this carefully?", "Aprons. Don't ask who burned the cake. Piece three!", "Last one: a love letter. Read it when nobody's watching~"] }, // DRAFT notes, owner to approve; banner not scheduled yet
  nightall: { title: 'Sleepover', who: 'all', wide: true, label: 'Nightwear Banner', files: ['photos/night/night-p1.webp', 'photos/night/night-p2.webp', 'photos/night/night-p3.webp', 'photos/night/night-p4.webp'],
    notes: ["You started it. I finished it. Proof attached~", "New sets. You get the preview, nobody else.", "Rin screamed first. I have it on video.", "It's cold, senpai... are you just going to stand there?"] }, // DRAFT notes, owner to approve
};
const qKey = (t) => { let h = 2166136261; t = String(t || ''); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
function qPay(q, base) {
  const text = typeof q === 'string' ? q : q && (q.question || q.q || q.front); if (!text) return base;
  const k = qKey(text), paid = load('paidQs', []);
  if (paid.includes(k)) return Math.round(base * REPLAY_RATE);
  paid.push(k); if (paid.length > 4000) paid.splice(0, paid.length - 4000); store('paidQs', paid);
  return base;
}

// ---------------------------------------------------------------- dating depth (dating.js): outfit reactions, jealousy, date events
// New dialogue: owner approves these. All three are adult women; keep it flirty, never explicit.
const OUTFIT_REACTIONS = {
  aoi: {
    base: ["Back to my teacher look? Good. Now I can be strict with you again~", "The classic. Professional on the outside… mostly."],
    casual: ["You picked the comfy one. Planning to keep me here studying all night?", "This one feels like a day off. Shh, don't tell the principal."],
    yukata: ["A yukata in class? You really want to take me to the festival, huh~", "Help me with the obi later? I always tie it crooked."],
    winter: ["All bundled up! If I still get cold, that's on you.", "Scarf on, heart warm. Okay, focus. Mostly."],
    swim: ["Beach mode! Eyes on the notes… or on me. I guess I can't stop you~", "Sun, sand and flashcards. You have the best ideas."],
    night: ["Pajamas already? Late-night cram session it is. I'll make tea.", "This is my cozy look. Very few people get to see it, you know."],
    major: ["Dressed for your major! Now you have to live up to it~", "If I look the part, you have to study the part. Deal?"],
    rare: "You went with the rare one. You really do spoil me~"
  },
  rin: {
    base: ["Back to normal. Good. I can actually think in this.", "My usual. Don't look so disappointed."],
    swim: ["You picked this one on purpose. …I'm not mad. Just noting it.", "If you're done staring, the flashcards are right there."],
    night: ["Pajamas. Fine. If you laugh, I'm leaving.", "I only wear this around people I trust. Don't make it weird."],
    major: ["Matching your major. Efficient. I approve.", "This is so you take your field seriously. Not for any other reason."],
    rare: "That one was hard to get, wasn't it. …Thanks."
  },
  mio: {
    base: ["Library Momo is back! Ready to read till closing?", "Comfy and ready! Let's go, let's go!"],
    swim: ["Yay, beach outfit! Last one to the answer key buys ice cream!", "Do I look cute? Wait, don't answer, I'll get flustered!"],
    night: ["Sleepover vibes! Can we do flashcards in a blanket fort?", "Fuzzy socks on. I'm officially unstoppable at studying."],
    major: ["Look, I match your major! We're basically a team now.", "This outfit has smart powers. I can feel it!"],
    rare: "Oh wow, the sparkly one? You're spoiling me and I love it!"
  }
};
// said by the girl you come back to; %o is the girl you were just studying with
const JEALOUS_LINES = {
  aoi: ["Oh, so you remember me now? How was studying with %o~?", "I saw you with %o. I'm not jealous. I'm just going to quiz you extra hard.", "Welcome back. %o is nice, but my explanations are better, right?"],
  rin: ["You were with %o a while. …I didn't notice. At all.", "Took you long enough. %o can't keep you on task like I can.", "Hmph. Back from %o? Sit. We're doing the hard questions."],
  mio: ["You were with %o for sooo long! I saved you a seat, you know.", "Hey! Did %o get to teach you the fun stuff? I'm way more fun!", "Momo missed you! …Okay, a little pouty. But mostly missed you!"]
};
const JEALOUS_TIER = 3;       // TIER_UNLOCKS[3] already promises "She gets jealous (jokingly)"
const JEALOUS_MIN_MS = 180000; // at least 3 minutes with another girl first
// date events: one per bond level from Lv 2, per girl. place: 'walk' (street at night) or 'classroom'.
const DATES = {
  aoi: [
    { id: 'walk', tier: 2, title: 'Walk home', place: 'walk', time: 'night', lines: [
      { expr: 'smug', text: "Our stops are the same way, right? Then walk with me. It's dark, and I'm a teacher. Safety first." },
      { expr: 'blush', text: "…Okay, that was an excuse. I just wanted to keep talking." },
      { expr: 'thinking', text: "You know, you're the first student who stays after class to actually ask questions." }],
      choice: [{ label: "Because you're a great teacher", lines: [{ expr: 'wink', text: "Flattery gets you extra credit. Just this once~" }] },
        { label: 'Because I like spending time with you', lines: [{ expr: 'blush', text: "…You can't just say that so easily. My face is hot now." }] }] },
    { id: 'golden', tier: 3, title: 'Golden hour', place: 'classroom', time: 'sunset', lines: [
      { expr: 'thinking', text: "Everyone's gone. The room looks so different in this light, doesn't it?" },
      { expr: 'smug', text: "I come here sometimes after grading. It's my favorite part of the day." },
      { expr: 'wink', text: "Now it's our favorite part. I've decided. Teacher's orders." }],
      choice: [{ label: 'Same time tomorrow?', lines: [{ expr: 'blush', text: "It's a date. I mean, a study date. …I mean, it's a date." }] },
        { label: "Let's just watch the sunset", lines: [{ expr: 'impressed', text: "Okay. No notes, no quizzes. Just this." }] }] },
    { id: 'stars', tier: 4, title: 'Stargazing', place: 'classroom', time: 'night', lines: [
      { expr: 'smug', text: "I may have borrowed the key to the roof window. Don't tell anyone." },
      { expr: 'thinking', text: "See that bright one? I used to wish on it before exams." },
      { expr: 'blush', text: "Now I wish on it for you. Every time." }],
      choice: [{ label: 'What did you wish for tonight?', lines: [{ expr: 'wink', text: "If I tell you, it won't come true. …But it has you in it." }] },
        { label: "I'd wish for more nights like this", lines: [{ expr: 'laughing', text: "Then we'll just have to keep making them." }] }] }
  ],
  rin: [
    { id: 'walk', tier: 2, title: 'Walk home', place: 'walk', time: 'night', lines: [
      { expr: 'smug', text: "You're going this way too? Fine. We'll walk together. It's efficient." },
      { expr: 'pout', text: "…Don't read into the fact that I waited for you." },
      { expr: 'thinking', text: "The streetlights here are nice. I used to count them on bad days." }],
      choice: [{ label: 'Want to count them together?', lines: [{ expr: 'laughing', text: "That's ridiculous. …Seven. Eight. Keep up." }] },
        { label: 'Thanks for waiting for me', lines: [{ expr: 'blush', text: "I said don't read into it. …You're welcome." }] }] },
    { id: 'golden', tier: 3, title: 'Golden hour', place: 'classroom', time: 'sunset', lines: [
      { expr: 'explaining', text: "You're still here? Good. I wanted to go over your mistakes in private." },
      { expr: 'pout', text: "That's not a confession. Those are actual mistakes. Look." },
      { expr: 'impressed', text: "…You've gotten better. A lot better. I'm allowed to be proud of that." }],
      choice: [{ label: 'Because you teach me', lines: [{ expr: 'smug', text: "Obviously. But you did the work. Take the compliment." }] },
        { label: 'Are you smiling?', lines: [{ expr: 'blush', text: "No. The sun is in my eyes. Stop looking." }] }] },
    { id: 'stars', tier: 4, title: 'Stargazing', place: 'classroom', time: 'night', lines: [
      { expr: 'explaining', text: "I brought a star chart. This is educational. It is not a date." },
      { expr: 'thinking', text: "That cluster is the Pleiades. Seven sisters. Six if you're impatient." },
      { expr: 'blush', text: "…This is nice. Being here with you. I'll deny saying that tomorrow." }],
      choice: [{ label: "I'll remember it anyway", lines: [{ expr: 'smug', text: "…Then remember it properly. Don't get the details wrong." }] },
        { label: 'Same time next year?', lines: [{ expr: 'laughing', text: "You're planning that far ahead with me? …Fine. It's a plan." }] }] }
  ],
  mio: [
    { id: 'walk', tier: 2, title: 'Walk home', place: 'walk', time: 'night', lines: [
      { expr: 'laughing', text: "Ooh, the street is so pretty at night! Walk me to the corner? Pleeease?" },
      { expr: 'wink', text: "I always buy a melon bun from that shop. Want half? Sharing makes it taste better!" },
      { expr: 'blush', text: "Hehe. You have crumbs on your face. No, other side. …Here, I got it." }],
      choice: [{ label: "You're really fun to be around", lines: [{ expr: 'laughing', text: "Really? Momo is very happy right now. Like, extremely." }] },
        { label: "Next time I'll buy the buns", lines: [{ expr: 'smug', text: "It's a deal! You're on bun duty forever now!" }] }] },
    { id: 'golden', tier: 3, title: 'Golden hour', place: 'classroom', time: 'sunset', lines: [
      { expr: 'wink', text: "Shh! Everyone's gone home. Secret study session in the empty classroom!" },
      { expr: 'thinking', text: "I brought books I think you'd love. Don't laugh, one has a cat on the cover." },
      { expr: 'blush', text: "Reading next to you is my new favorite thing. It's quiet, but not lonely." }],
      choice: [{ label: 'Read me your favorite part', lines: [{ expr: 'laughing', text: "Okay! But you have to do the voices with me!" }] },
        { label: 'Can we do this again?', lines: [{ expr: 'impressed', text: "Every week! I'm writing it in my planner in pen!" }] }] },
    { id: 'stars', tier: 4, title: 'Stargazing', place: 'classroom', time: 'night', lines: [
      { expr: 'laughing', text: "Look, look! A shooting star! Did you see it? Quick, make a wish!" },
      { expr: 'blush', text: "I wished we'd ace finals together. And maybe one more thing. A secret thing." },
      { expr: 'thinking', text: "Thanks for always studying with me. You make the hard stuff feel easy." }],
      choice: [{ label: "What's the secret wish?", lines: [{ expr: 'wink', text: "Nope! But it's about you, so you'll find out someday~" }] },
        { label: 'You make it easy for me too', lines: [{ expr: 'laughing', text: "Stop, you're gonna make me cry happy tears!" }] }] }
  ]
};
const DATE_BOND = 20; // first time only; replays are just for fun

// ---------------------------------------------------------------- retention (retention.js): login ticket, weekly quests, trophies
const LOGIN_TICKET_EVERY = 7; // every 7th day of a streak also gives a free pull ticket
// weekly quests reset on Monday. stat is an S.stats key, or 'days' (days checked in this week)
const WEEKLY_QUESTS = [
  { id: 'w-correct', label: 'Answer 60 questions right', goal: 60, stat: 'correct', yen: 800 },
  { id: 'w-lessons', label: 'Finish 4 lessons', goal: 4, stat: 'lessons', yen: 800 },
  { id: 'w-focus', label: 'Complete 3 focus sessions', goal: 3, stat: 'focusSessions', yen: 900 },
  { id: 'w-days', label: 'Study on 5 different days', goal: 5, stat: 'days', yen: 600, tix: 1 },
  { id: 'w-gifts', label: 'Give 3 gifts', goal: 3, stat: 'gifts', yen: 400 }
];
const WEEKLY_BONUS = { tix: 2, bond: 30 };
// trophies. kind: an S.stats key, or streak / combo / tier (best bond level with any girl) / dates / cards / girls
const ACHIEVEMENTS = [
  { id: 'a-first', name: 'First answer', desc: 'Get your first question right', kind: 'correct', n: 1, yen: 50 },
  { id: 'a-c100', name: 'Hundred club', desc: 'Get 100 questions right', kind: 'correct', n: 100, yen: 400 },
  { id: 'a-c500', name: 'Walking textbook', desc: 'Get 500 questions right', kind: 'correct', n: 500, yen: 1500 },
  { id: 'a-l1', name: 'Class dismissed', desc: 'Finish your first lesson', kind: 'lessons', n: 1, yen: 100 },
  { id: 'a-l10', name: 'Regular', desc: 'Finish 10 lessons', kind: 'lessons', n: 10, yen: 600 },
  { id: 'a-f5', name: 'Deep focus', desc: 'Complete 5 focus sessions', kind: 'focusSessions', n: 5, yen: 500 },
  { id: 'a-s3', name: 'Warming up', desc: 'Reach a 3-day streak', kind: 'streak', n: 3, yen: 200 },
  { id: 'a-s7', name: 'On fire', desc: 'Reach a 7-day streak', kind: 'streak', n: 7, yen: 600 },
  { id: 'a-s30', name: 'Unstoppable', desc: 'Reach a 30-day streak', kind: 'streak', n: 30, yen: 3000 },
  { id: 'a-k10', name: 'Combo starter', desc: 'Hit a 10-answer combo', kind: 'combo', n: 10, yen: 300 },
  { id: 'a-k20', name: 'Combo master', desc: 'Hit a 20-answer combo', kind: 'combo', n: 20, yen: 800 },
  { id: 'a-t3', name: 'Getting close', desc: 'Reach bond Lv 3 with anyone', kind: 'tier', n: 3, yen: 400 },
  { id: 'a-t6', name: 'Inseparable', desc: 'Reach bond Lv 6 with anyone', kind: 'tier', n: 6, yen: 1500 },
  { id: 'a-d1', name: 'First date', desc: 'Go on a date', kind: 'dates', n: 1, yen: 300 },
  { id: 'a-d9', name: 'Heartbreaker', desc: 'Go on all 9 dates', kind: 'dates', n: 9, yen: 2000 },
  { id: 'a-g3', name: 'Thoughtful', desc: 'Give 3 gifts', kind: 'gifts', n: 3, yen: 200 },
  { id: 'a-p10', name: 'Lucky streak', desc: 'Open 10 gacha pulls', kind: 'pulls', n: 10, yen: 400 },
  { id: 'a-cards15', name: 'Collector', desc: 'Own 15 outfit cards', kind: 'cards', n: 15, yen: 1000 },
  { id: 'a-girls', name: 'Popular', desc: 'Study with all three tutors', kind: 'girls', n: 3, yen: 300 },
  { id: 'a-boss', name: 'Boss down', desc: 'Win a boss quiz', kind: 'boss', n: 1, yen: 300 }
];

// ---------------------------------------------------------------- study loop (studyloop.js)
// XP: study rank r needs XP_RANK_BASE + XP_RANK_STEP*(r-1) more XP; finished quizzes add a grade bonus
const XP_RANK_BASE = 100, XP_RANK_STEP = 50;
const XP_GRADE_BONUS = { S: 40, A: 25, B: 15, C: 5 };
// boss quiz: unlocks when every part of a lesson is done
const BOSS = { questions: 8, lives: 3, timeScale: .7, critFrac: .4, yen: 400, bond: 6, xp: 30 };
// her cheers during a boss quiz (new lines, waiting on the owner's OK)
const BOSS_CHEERS = {
  aoi: {
    start: ["Boss round~ I'll be cheering the whole time, so don't you dare lose.", "This one bites back. Good thing you've got me in your corner~"],
    hit: ["Yes! Right in the weak spot~", "That's my student. Keep swinging!"],
    crit: ["So fast! Okay, that was kind of hot.", "Critical hit~ Show-off. I love it."],
    miss: ["Shake it off. I'm still right here~", "Ow, okay. Next one's yours, I promise."],
    last: ["Last heart. Breathe, focus, and look at me if you get nervous~", "One heart left. I believe in you, so you have to believe it too."],
    win: ["You beat it! Come here, I'm so proud of you~", "Boss down! I knew you had it in you."],
    lose: ["It got you this time. We'll train and come back stronger, together~", "Not today. But I saw how hard you fought. Rematch soon?"]
  },
  rin: {
    start: ["Boss round. Less time, no hints. I'll be watching.", "Hard questions. Don't panic. Think."],
    hit: ["Correct. Again.", "Good. Keep the pace."],
    crit: ["Fast and right. Impressive.", "That was quick. I noticed."],
    miss: ["Wrong. Reset and move on.", "Missed. Don't dwell on it."],
    last: ["One heart. Slow down and read the question.", "Last chance. You know this. Prove it."],
    win: ["Cleared. …Well done. Really.", "Boss defeated. I'll admit I'm pleased."],
    lose: ["Not enough this time. Review your misses, then try again.", "You lost. Study the deck. Come back."]
  },
  mio: {
    start: ["Boss battle!! Go go go, I'm cheering so loud for you!", "Ganbatte! This one's tough, but so are you~"],
    hit: ["Hit! You're amazing!", "Yay! Keep going, keep going!"],
    crit: ["Super fast!! Critical hit!", "Wow, that was lightning quick!"],
    miss: ["Oops! It's okay, you've got this!", "Don't worry! Next one, next one!"],
    last: ["Last heart! I'm holding my breath for you~", "One more chance! I know you can do it!"],
    win: ["You won!! I'm so happy I could cry!", "Boss defeated! You're the best!"],
    lose: ["Aww, so close! Let's practice and beat it next time!", "It's okay! We'll get it together, I promise~"]
  }
};

// ---------------------------------------------------------------- ambience (ambience.js)
// room particles by location and scene time. 'core' keeps core.js's petals / sparkles.
// Rain only falls outdoors (it never rains inside a room), and only on rainy days.
const ROOM_PARTICLES = {
  classroom: { morning: 'core', sunset: 'core', night: 'motes' },
  apartment: { morning: 'motes', sunset: 'motes', night: 'core' },
  beach: { morning: 'core', sunset: 'fireflies', night: 'fireflies', rainy: 'rain' },
  datewalk: { morning: 'core', sunset: 'fireflies', night: 'fireflies' }
};
const RAINY_DAY_CHANCE = .2; // share of days that are rainy (the same all day)
// background tint by time of day (auto clock) or by the scene's fixed time
const TOD_TINTS = { morning: 'morning', afternoon: 'clear', evening: 'evening', night: 'night', latenight: 'latenight' };
