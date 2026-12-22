/* English child-facing lines (the English version, owner 3 Dec 2026): the same keys as the Hebrew phrases (phrases.ts)
   and pet lines (content/pets.ts), so every screen can show either. English needs no boy/girl forms: one line serves
   both. The mascot is written "Butz" and spoken "Boots" (as in Hebrew, /buts/). Pure TypeScript. */
import type { SAY, Trick } from '../phrases.ts';
import type { PET_SAY } from '../content/pets.ts';
import type { OutfitKind } from '../content/outfits.ts';

export const EN_BUTZ = 'Butz';
export const EN_APP_NAME = 'Reading with Butz';
/** The text handed to an English voice: "Butz" is said like "boots". */
export const speakableEn = (text: string): string => text.replace(/\bButz\b/g, 'Boots');

export const EN_BUTZ_FUN: { text: string; rate?: number; trick: Trick }[] = [
  { text: 'I am Butz!', trick: 'spin' },
  { text: 'Butz!', trick: 'shake' },
  { text: 'Butz!', rate: 0.3, trick: 'fly' },
];
export const EN_BUTZ_BABIES: { text: string; trick: Trick }[] = [
  { text: 'There is a baby in here!', trick: 'peek' },
  { text: 'Oh, how cute!', trick: 'sway' },
  { text: 'Mine! Mine!', trick: 'stomp' },
  { text: 'Can I have one?', trick: 'grab' },
  { text: 'I am bursting with cuteness!', trick: 'puff' },
  { text: 'So tiny!', trick: 'tiny' },
  { text: 'Come to me, little ones!', trick: 'flap' },
  { text: 'My heart is melting!', trick: 'melt' },
  { text: 'I want one!', trick: 'jump' },
  { text: 'That is it, I am melting!', trick: 'faint' },
  { text: 'Such little cuties!', trick: 'shake' },
  { text: 'I am in love!', trick: 'dreamy' },
  { text: 'Can I pet them?', trick: 'reach' },
  { text: 'I can not take it!', trick: 'spin' },
  { text: 'Who is the sweetest here?', trick: 'look' },
  { text: 'I want to hug them!', trick: 'hug' },
  { text: 'What little sweeties!', trick: 'fly' },
];
export const EN_BUTZ_CALLS: { text: string; rate: number }[] = [{ text: 'Butz!', rate: 0.3 }, { text: 'I am Butz!', rate: 0.45 }];

export const EN_PRAISE = ['Great!', 'Well done!', 'Excellent!', 'Wonderful!', 'Wow!', 'Exactly!', 'Super!', 'Champion!', 'Great reading!'];
export const EN_TRY = ['Almost! Try again?', 'Listen again…', 'That is OK, one more time!', 'Try again, you can do it!'];
export const EN_MODEL = 'Look, it is here!';
export const EN_DONE = ['Well done! We finished!', 'How wonderful! We did it!', 'You finished! Champion!'];
export const EN_PICK_TEXT = 'Choose letters, as many as you like. No letters? Butz will choose.';

export const EN_SAY: typeof SAY = {
  homeHelp: 'Hello! I am Butz. Tap the green button to play and learn to read. Every game gives you silver coins, and a game with no mistakes also gives you a point. Silver coins buy food and toys for the pets, and points open new eggs! A story with no mistakes at all also gives you a gold coin, for the golden pets!',
  notebooksHelp: 'Here are your notebooks. When you have enough silver coins, tap the envelope and get a new sticker! Tap a sticker and it jumps. A notebook with a lock costs silver coins: tap it!',
  placementHelp: 'Hello! I am Butz, the owl. Let us play a few little games, so I know where to start!',
  placementDone: 'Well done! Now I know where to start. You got ten silver coins!',
  placementOk: 'Great!',
  placementNext: 'Thank you! Let us go on.',
  sessionEnd: 'What an adventure! Well done!',
  sessionEndEarly: 'We worked hard today! Time for a rest.',
  sessionEndHelp: 'Every game gives silver coins, and a game with no mistakes also gives a point. Silver coins buy food and toys for the pets. Story Detective or Story Puzzle with no mistakes at all also gives a gold coin, for the golden pets. Tap More to keep playing!',
  newSticker: 'Wow! A new sticker!',
  shinySticker: 'Wow! A shiny sticker!',
  niceTry: 'Nice try! Let us play again.',
  quitWarn: 'You left a story in the middle three times in a row. So the next game you win gives you nothing: no coins and no points.',
  prizeLost: 'No coins and no points this time, because you left a story in the middle three times.',
  notebookDone: 'You finished the whole notebook! Here is a gold cup!',
  allFull: 'All the notebooks are full! You can buy a new notebook.',
  newNotebook: 'A new notebook! Yes!',
  locked: 'We will get here soon!',
  echoTurn: 'Now it is your turn! Read like Butz.',
  oneMore: 'You need one more coin. Let us play!',
  moreStars: 'You need # more coins. Let us play!',
  notebooks: 'My notebooks',
  map: 'Map',
  scores: 'Top scores',
  scoresHelp: 'These are the children with the most points. A game with no mistakes gives a point!',
  scoresOffline: 'No internet',
};

/** The pets' names, favourite foods and toys in English (the same order as PETS). */
export const EN_PETS: Record<string, { name: string; food: string; toy: string }> = {
  bobo: { name: 'Bobo', food: 'magic fruit', toy: 'bubble wand' },
  mimi: { name: 'Mimi', food: 'carrot cake', toy: 'yarn ball' },
  pingo: { name: 'Pingo', food: 'ice cream', toy: 'snowball' },
  fifi: { name: 'Fifi', food: 'golden apple', toy: 'treasure chest' },
  luna: { name: 'Luna', food: 'star cookies', toy: 'rainbow kite' },
  splash: { name: 'Splash', food: 'bubble shake', toy: 'water ball' },
  sunny: { name: 'Sunny', food: 'sun fruit', toy: 'golden bell' },
  twinkle: { name: 'Twinkle', food: 'moon candy', toy: 'telescope' },
  bubbles: { name: 'Bubbles', food: 'jelly beans', toy: 'rubber duck' },
  coco: { name: 'Coco', food: 'honey cookies', toy: 'teddy ball' },
  oliver: { name: 'Oliver', food: 'star crackers', toy: 'magic telescope' },
  tiko: { name: 'Tiko', food: 'watermelon', toy: 'skateboard' },
  fluffy: { name: 'Fluffy', food: 'strawberry cupcake', toy: 'music box' },
  goldie: { name: 'Goldie', food: 'golden cookies', toy: 'golden ball' },
  zohara: { name: 'Zohara', food: 'sparkly cookies', toy: 'golden kite' },
  paz: { name: 'Paz', food: 'golden fruit', toy: 'golden bubbles' },
};

export const EN_PET_SAY: typeof PET_SAY = {
  home: 'Pets',
  title: 'My pets',
  egg: 'egg', hatching: 'hatching', mine: 'mine', locked: 'locked',
  yourEgg: 'Your egg!',
  letsHatch: 'Let it hatch!',
  hatch: 'Hatch!',
  cute: { m: 'So cute!', f: 'So cute!' },
  newFriend: { m: 'Your new friend!', f: 'Your new friend!' },
  letsGo: 'Let\'s play!',
  stages: { m: ['baby', 'young', 'big'], f: ['baby', 'young', 'big'] },
  almost: 'A little more and we grow!',
  feed: 'Feed',
  play: 'Play',
  yum: ['Yummy!', 'Tasty!'],
  eating: ['Enjoy!', 'Yummy!', 'One more bite!'],
  fun: ['So much fun!', 'Again!'],
  noStars: 'Not enough coins',
  goldEgg: 'A golden egg! You buy it with gold coins. You get a gold coin for Story Detective or Story Puzzle with no mistakes at all!',
  goldEggLocked: 'First hatch the golden egg before it.',
  buy: 'Buy!',
  grew: ['We grew!', 'Wow!'],
  big: { m: 'Now I am big!', f: 'Now I am big!' },
  yay: 'Hooray!',
  newEgg: 'A new egg!',
  newEggFriend: 'You have a new friend!',
  see: 'Look!',
  allStarsGone: 'All the coins are used up!',
  goOn: 'Let\'s keep going!',
  nice: 'How lovely!',
  fancy: { m: 'So fancy!', f: 'So fancy!' },
};

/** The things to wear, in English. */
export const EN_OUTFITS: Record<OutfitKind, string> = {
  woolhat: 'wool hat', beanie: 'beanie', captain: 'captain hat', helmet: 'helmet',
  pirate: 'pirate hat', flowers: 'flower crown', beret: 'beret', tiara: 'tiara', tophat: 'top hat', wizard: 'wizard hat',
  chefhat: 'chef hat', cap: 'cap', crown: 'crown', strawhat: 'straw hat', gradcap: 'graduation cap',
  headphones: 'headphones', glasses: 'glasses', sunglasses: 'sunglasses', heartglasses: 'heart glasses',
  starglasses: 'star glasses', eyepatch: 'eye patch', snowgoggles: 'snow goggles', swimgoggles: 'swim goggles',
  pacifier: 'pacifier', bib: 'bib', bowtie: 'bow tie', tie: 'tie', scarf: 'scarf', bandana: 'bandana', pearls: 'necklace',
  lei: 'flower necklace', medal: 'medal', vest: 'vest', hawaii: 'flower shirt', tutu: 'tutu', ring: 'swim ring',
  apron: 'apron', cape: 'cape', wings: 'wings', backpack: 'backpack', sneakers: 'sneakers', boots: 'boots', shoes: 'shoes',
  flippers: 'flippers', flipflops: 'flip-flops', skates: 'skates', rattle: 'rattle', bottle: 'bottle', teddy: 'teddy bear',
  duck: 'rubber duck', balloon: 'balloon', ball: 'ball', beachball: 'beach ball', kite: 'kite', wand: 'magic wand',
  book: 'book', guitar: 'guitar', shield: 'shield', umbrella: 'umbrella', honey: 'honey', cake: 'cake', lollipop: 'lollipop',
  map: 'map', magnifier: 'magnifying glass', spyglass: 'spyglass', trumpet: 'trumpet', violin: 'violin', mic: 'microphone',
  brush: 'paintbrush', trophy: 'trophy', hockey: 'hockey stick', fishing: 'fishing rod',
};
