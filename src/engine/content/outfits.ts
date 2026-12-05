/* The pets' clothes (requests of 1-2 Dec 2026): once a pet is grown it eats and plays no more, and each of its three
   looks (baby, young, grown) can be dressed with five things of its own, chosen for that pet and that age: the baby
   dragon gets a wool hat, a pacifier and a little cape; the young penguin skates with a hockey stick; the grown penguin
   wears a top hat and a bow tie; the grown owl a graduation cap with a book. Bought once each, then put on and taken
   off for free. Each pet's clothes come in its own colours. Pure TypeScript. */

import { PET } from './pets.ts';

/** Where a thing sits on the pet. `back` things are behind it (a cape, wings, a backpack). */
export type Slot = 'head' | 'eyes' | 'mouth' | 'neck' | 'body' | 'back' | 'feet' | 'hand';

/** Every kind of thing: drawn ones (the app draws them in the pet's colours) and emoji ones. */
const KINDS = {
  // head
  woolhat: { slot: 'head', name: 'כּוֹבַע צֶמֶר' },
  beanie: { slot: 'head', name: 'כּוֹבַע גֶּרֶב' },
  captain: { slot: 'head', name: 'כּוֹבַע קַבַּרְנִיט' },
  helmet: { slot: 'head', name: 'קַסְדָּה' },
  pirate: { slot: 'head', name: 'כּוֹבַע פִּירָאטִים' },
  flowers: { slot: 'head', name: 'זֵר פְּרָחִים' },
  beret: { slot: 'head', name: 'כּוּמְתָּה' },
  tiara: { slot: 'head', name: 'נֵזֶר' },
  tophat: { slot: 'head', name: 'מִגְבַּעַת' },
  wizard: { slot: 'head', name: 'כּוֹבַע קוֹסֵם' },
  chefhat: { slot: 'head', name: 'כּוֹבַע טַבָּח' },
  cap: { slot: 'head', name: 'מִצְחִיָּה', emoji: '🧢' },
  crown: { slot: 'head', name: 'כֶּתֶר', emoji: '👑' },
  strawhat: { slot: 'head', name: 'כּוֹבַע קַשׁ', emoji: '👒' },
  gradcap: { slot: 'head', name: 'כּוֹבַע סִיּוּם', emoji: '🎓' },
  headphones: { slot: 'head', name: 'אוֹזְנִיּוֹת', emoji: '🎧' },
  // eyes
  glasses: { slot: 'eyes', name: 'מִשְׁקָפַיִם' },
  sunglasses: { slot: 'eyes', name: 'מִשְׁקְפֵי שֶׁמֶשׁ' },
  heartglasses: { slot: 'eyes', name: 'מִשְׁקְפֵי לֵב' },
  starglasses: { slot: 'eyes', name: 'מִשְׁקְפֵי כּוֹכָב' },
  eyepatch: { slot: 'eyes', name: 'רְטִיָּה' },
  snowgoggles: { slot: 'eyes', name: 'מִשְׁקְפֵי שֶׁלֶג', emoji: '🥽' },
  swimgoggles: { slot: 'eyes', name: 'מִשְׁקְפֵי שְׂחִיָּה', emoji: '🥽' },
  // mouth
  pacifier: { slot: 'mouth', name: 'מוֹצֵץ' },
  // neck
  bib: { slot: 'neck', name: 'סִנָּר' },
  bowtie: { slot: 'neck', name: 'עֲנִיבַת פַּרְפַּר' },
  tie: { slot: 'neck', name: 'עֲנִיבָה' },
  scarf: { slot: 'neck', name: 'צָעִיף' },
  bandana: { slot: 'neck', name: 'מִטְפַּחַת' },
  pearls: { slot: 'neck', name: 'שַׁרְשֶׁרֶת' },
  lei: { slot: 'neck', name: 'שַׁרְשֶׁרֶת פְּרָחִים' },
  medal: { slot: 'neck', name: 'מֶדַלְיָה', emoji: '🏅' },
  // body
  vest: { slot: 'body', name: 'אֲפֻדָּה' },
  hawaii: { slot: 'body', name: 'חֻלְצַת פְּרָחִים' },
  tutu: { slot: 'body', name: 'חֲצָאִית' },
  ring: { slot: 'body', name: 'גַּלְגַּל יָם' },
  apron: { slot: 'body', name: 'סִנַּר אֲפִיָּה' },
  // back
  cape: { slot: 'back', name: 'גְּלִימָה' },
  wings: { slot: 'back', name: 'כְּנָפַיִם' },
  backpack: { slot: 'back', name: 'תִּיק גַּב', emoji: '🎒' },
  // feet
  sneakers: { slot: 'feet', name: 'נַעֲלֵי סְפּוֹרְט' },
  boots: { slot: 'feet', name: 'מַגָּפַיִם' },
  shoes: { slot: 'feet', name: 'נַעֲלַיִם' },
  flippers: { slot: 'feet', name: 'סְנַפִּירִים' },
  flipflops: { slot: 'feet', name: 'כַּפְכַּפִּים' },
  skates: { slot: 'feet', name: 'מַחְלְקַיִם' },
  // hand
  rattle: { slot: 'hand', name: 'רַעֲשָׁן' },
  bottle: { slot: 'hand', name: 'בַּקְבּוּק', emoji: '🍼' },
  teddy: { slot: 'hand', name: 'דֻּבִּי', emoji: '🧸' },
  duck: { slot: 'hand', name: 'בַּרְוָז', emoji: '🦆' },
  balloon: { slot: 'hand', name: 'בָּלוֹן', emoji: '🎈' },
  ball: { slot: 'hand', name: 'כַּדּוּר', emoji: '⚽' },
  beachball: { slot: 'hand', name: 'כַּדּוּר חוֹף', emoji: '🏐' },
  kite: { slot: 'hand', name: 'עֲפִיפוֹן', emoji: '🪁' },
  wand: { slot: 'hand', name: 'שַׁרְבִּיט', emoji: '🪄' },
  book: { slot: 'hand', name: 'סֵפֶר', emoji: '📖' },
  guitar: { slot: 'hand', name: 'גִּיטָרָה', emoji: '🎸' },
  shield: { slot: 'hand', name: 'מָגֵן', emoji: '🛡️' },
  umbrella: { slot: 'hand', name: 'מִטְרִיָּה', emoji: '☂️' },
  honey: { slot: 'hand', name: 'דְּבַשׁ', emoji: '🍯' },
  cake: { slot: 'hand', name: 'עוּגָה', emoji: '🎂' },
  lollipop: { slot: 'hand', name: 'סֻכָּרִיָּה', emoji: '🍭' },
  map: { slot: 'hand', name: 'מַפָּה', emoji: '🗺️' },
  magnifier: { slot: 'hand', name: 'זְכוּכִית מַגְדֶּלֶת', emoji: '🔍' },
  spyglass: { slot: 'hand', name: 'מִשְׁקֶפֶת', emoji: '🔭' },
  trumpet: { slot: 'hand', name: 'חֲצוֹצְרָה', emoji: '🎺' },
  violin: { slot: 'hand', name: 'כִּנּוֹר', emoji: '🎻' },
  mic: { slot: 'hand', name: 'מִיקְרוֹפוֹן', emoji: '🎤' },
  brush: { slot: 'hand', name: 'מִכְחוֹל', emoji: '🖌️' },
  trophy: { slot: 'hand', name: 'גָּבִיעַ', emoji: '🏆' },
  hockey: { slot: 'hand', name: 'מַקֵּל', emoji: '🏒' },
  fishing: { slot: 'hand', name: 'חַכָּה', emoji: '🎣' },
} as const satisfies Record<string, { slot: Slot; name: string; emoji?: string }>;
export type OutfitKind = keyof typeof KINDS;

/** Each pet's five things per look: [baby, young, grown]. */
const SETS: Record<string, [OutfitKind[], OutfitKind[], OutfitKind[]]> = {
  bobo: [['woolhat', 'pacifier', 'bib', 'balloon', 'cape'], ['helmet', 'sunglasses', 'scarf', 'shield', 'boots'], ['crown', 'cape', 'medal', 'wand', 'shoes']],
  mimi: [['woolhat', 'pacifier', 'bib', 'bottle', 'wings'], ['headphones', 'heartglasses', 'scarf', 'balloon', 'sneakers'], ['tiara', 'sunglasses', 'pearls', 'umbrella', 'shoes']],
  pingo: [['woolhat', 'pacifier', 'scarf', 'teddy', 'snowgoggles'], ['cap', 'sunglasses', 'skates', 'hockey', 'backpack'], ['tophat', 'glasses', 'bowtie', 'vest', 'shoes']],
  fifi: [['woolhat', 'pacifier', 'bandana', 'lollipop', 'sunglasses'], ['pirate', 'eyepatch', 'scarf', 'map', 'sneakers'], ['beret', 'glasses', 'bandana', 'magnifier', 'boots']],
  luna: [['woolhat', 'pacifier', 'bib', 'rattle', 'wings'], ['flowers', 'starglasses', 'scarf', 'kite', 'tutu'], ['tiara', 'pearls', 'wings', 'wand', 'shoes']],
  splash: [['woolhat', 'pacifier', 'bib', 'duck', 'swimgoggles'], ['cap', 'sunglasses', 'ring', 'flippers', 'beachball'], ['captain', 'tie', 'vest', 'spyglass', 'shoes']],
  sunny: [['woolhat', 'pacifier', 'bib', 'rattle', 'cape'], ['headphones', 'starglasses', 'bandana', 'trumpet', 'sneakers'], ['crown', 'sunglasses', 'medal', 'guitar', 'boots']],
  twinkle: [['woolhat', 'pacifier', 'bib', 'teddy', 'wings'], ['helmet', 'starglasses', 'scarf', 'backpack', 'sneakers'], ['wizard', 'glasses', 'cape', 'wand', 'boots']],
  bubbles: [['woolhat', 'pacifier', 'bib', 'duck', 'heartglasses'], ['flowers', 'swimgoggles', 'ring', 'flippers', 'lollipop'], ['strawhat', 'heartglasses', 'pearls', 'tutu', 'brush']],
  coco: [['woolhat', 'pacifier', 'bib', 'honey', 'wings'], ['cap', 'sunglasses', 'backpack', 'ball', 'sneakers'], ['chefhat', 'bowtie', 'apron', 'cake', 'shoes']],
  oliver: [['woolhat', 'pacifier', 'bib', 'rattle', 'glasses'], ['beanie', 'starglasses', 'scarf', 'spyglass', 'backpack'], ['gradcap', 'glasses', 'bowtie', 'vest', 'book']],
  tiko: [['woolhat', 'pacifier', 'bib', 'ball', 'sunglasses'], ['helmet', 'sunglasses', 'bandana', 'trophy', 'sneakers'], ['strawhat', 'lei', 'hawaii', 'flipflops', 'fishing']],
  fluffy: [['woolhat', 'pacifier', 'scarf', 'rattle', 'cape'], ['beret', 'heartglasses', 'scarf', 'violin', 'sneakers'], ['flowers', 'pearls', 'tutu', 'mic', 'shoes']],
  // the golden pets
  goldie: [['woolhat', 'pacifier', 'pearls', 'bottle', 'wings'], ['tiara', 'heartglasses', 'lei', 'umbrella', 'tutu'], ['crown', 'sunglasses', 'medal', 'mic', 'cape']],
  zohara: [['woolhat', 'pacifier', 'scarf', 'wand', 'cape'], ['crown', 'starglasses', 'pearls', 'balloon', 'wings'], ['tiara', 'heartglasses', 'lei', 'violin', 'tutu']],
  paz: [['woolhat', 'pacifier', 'bandana', 'ball', 'sunglasses'], ['pirate', 'glasses', 'bowtie', 'shield', 'boots'], ['wizard', 'starglasses', 'tie', 'trophy', 'backpack']],
};

/** Each pet's clothes colours: [main, accent]. */
export const OUTFIT_COLORS: Record<string, [string, string]> = {
  bobo: ['#8E6CD8', '#FFCA28'], mimi: ['#F06292', '#FFF59D'], pingo: ['#1E88E5', '#E53935'], fifi: ['#FB8C00', '#6D4C41'],
  luna: ['#BA68C8', '#81D4FA'], splash: ['#0288D1', '#FFFFFF'], sunny: ['#FF5722', '#FFD54F'], twinkle: ['#3F51B5', '#FFEB3B'],
  bubbles: ['#EC407A', '#4DD0E1'], coco: ['#8D6E63', '#FFCA28'], oliver: ['#00897B', '#A1887F'], tiko: ['#43A047', '#FFEB3B'],
  fluffy: ['#F48FB1', '#9575CD'],
  goldie: ['#FFB300', '#8D6E63'], zohara: ['#FFD54F', '#BA68C8'], paz: ['#FFA000', '#7E57C2'],
};

/** `gold`: priced in gold coins (a golden pet's clothes). */
export interface OutfitItem { id: string; kind: OutfitKind; name: string; slot: Slot; price: number; emoji?: string; gold?: boolean }
/** Silver coins per thing: a baby's, a young one's, a grown one's (a cape, wings or a body piece one more). */
const PRICE = [3, 4, 6];
/** Gold coins per thing of a golden pet (owner, 5 Dec 2026: 1-3). */
const GOLD_PRICE = [1, 2, 3];
const LOOK = ['baby', 'young', 'grown'];

/** OUTFITS[pet][look] = its five things (ids are unique per pet: "baby-woolhat", "grown-cape"). */
export const OUTFITS: Record<string, OutfitItem[][]> = Object.fromEntries(Object.entries(SETS).map(([pet, looks]) => [
  pet,
  looks.map((kinds, look) => kinds.map((kind): OutfitItem => {
    const k: { slot: Slot; name: string; emoji?: string } = KINDS[kind];
    const price = PET[pet]?.gold ? GOLD_PRICE[look] : PRICE[look] + (k.slot === 'body' || k.slot === 'back' ? 1 : 0);
    return { id: `${LOOK[look]}-${kind}`, kind, name: k.name.normalize('NFC'), slot: k.slot, price, ...(PET[pet]?.gold ? { gold: true } : {}), ...(k.emoji ? { emoji: k.emoji } : {}) };
  })),
]));

/** A pet's thing by its id, with the look it belongs to. */
export function outfitItem(pet: string, id: string): { look: 0 | 1 | 2; item: OutfitItem } | undefined {
  const looks = OUTFITS[pet] ?? [];
  for (let look = 0; look < looks.length; look++) {
    const item = looks[look].find((o) => o.id === id);
    if (item) return { look: look as 0 | 1 | 2, item };
  }
  return undefined;
}

/** Every name (for the nikud lint) and emoji (for the emoji check). */
export const allOutfitTexts = (): string[] => [...new Set(Object.values(KINDS).map((k) => k.name.normalize('NFC')))];
export const allOutfitEmoji = (): string[] => [...new Set(Object.values(KINDS).flatMap((k) => ('emoji' in k ? [k.emoji] : [])))];
