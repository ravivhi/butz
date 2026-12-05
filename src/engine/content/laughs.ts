/* Each baby pet's own laugh when it is tickled in Home's carton (owner, 2 Dec 2026): the "ha"s of its little voice
   (scripts/make-sfx.mjs makes assets/sfx/laugh-<pet>.wav from them) and how its body laughs along, one bounce per "ha"
   (src/ui/PetStage.tsx). Soft and short: under a second. Pure data. */

export type Vowel = 'a' | 'e' | 'i' | 'o' | 'u';
/** One "ha": when it starts and how long it lasts (seconds), its pitch from → to (Hz), and its vowel. */
export type Ha = [at: number, dur: number, from: number, to: number, vowel: Vowel];
/** How the body laughs: leaning back (degrees), a hop and a squash on every "ha" (stage units), rocking side to side
    (degrees, every other "ha"), and a jelly wobble (sideways squash). */
export interface LaughStyle { lean: number; hop: number; squash: number; rock: number; jelly?: number }
/** `yay`: a golden pet's long, high "yaaay!" (one sung syllable gliding y-a-ay) with a big jump and a shower of glints
    (owner, 5 Dec 2026), instead of "ha"s. */
export interface Laugh { has: Ha[]; style: LaughStyle; snort?: number; sparkle?: boolean; yay?: boolean }

/** `n` "ha"s from `at`, `gap` apart, each `dur` long; the pitch steps from `f0` by `step` per "ha" (and slides by `slide`
    inside each). */
const run = (n: number, at: number, gap: number, dur: number, f0: number, step: number, slide: number, v: Vowel): Ha[] =>
  Array.from({ length: n }, (_, i) => [at + i * gap, dur, f0 + i * step, f0 + i * step + slide, v]);

export const LAUGHS: Record<string, Laugh> = {
  // the dragon: "heh-heh-heh-heh" and a little snort
  bobo: { has: run(4, 0.04, 0.19, 0.13, 430, -15, -40, 'e'), snort: 0.84, style: { lean: -10, hop: 0.02, squash: 0.08, rock: 0 } },
  // the bunny: a quick, high "hi-hi-hi-hi-hi" with tiny hops
  mimi: { has: run(5, 0.04, 0.12, 0.08, 740, -18, -30, 'i'), style: { lean: -6, hop: 0.05, squash: 0.06, rock: 0 } },
  // the penguin: "heh-heh-heh-heh", waddling from side to side
  pingo: { has: run(4, 0.04, 0.18, 0.12, 530, -12, -40, 'e'), style: { lean: -4, hop: 0.01, squash: 0.05, rock: 8 } },
  // the fox: a quick "ke-ke-ke-ke-ke", leaning back
  fifi: { has: run(5, 0.04, 0.11, 0.07, 620, -10, -30, 'e'), style: { lean: -12, hop: 0.02, squash: 0.06, rock: 3 } },
  // the unicorn: a little whinny, "hi-hi-hi-hi-hi-hi" running down, rearing back
  luna: { has: run(6, 0.04, 0.09, 0.07, 840, -50, -25, 'i'), style: { lean: -14, hop: 0.03, squash: 0.04, rock: 0 } },
  // the whale: a slow, low "ho-ho-ho", big squashes
  splash: { has: run(3, 0.05, 0.25, 0.17, 280, -15, -30, 'o'), style: { lean: -6, hop: 0.02, squash: 0.12, rock: 0 } },
  // the phoenix chick: a chirpy "tee-hee-hee-hee" with hops
  sunny: { has: run(4, 0.04, 0.15, 0.1, 920, -40, 60, 'i'), style: { lean: -5, hop: 0.06, squash: 0.05, rock: 4 } },
  // the star: "te-he-he-he" with a twinkle, wiggling
  twinkle: { has: run(4, 0.04, 0.14, 0.09, 780, -20, -20, 'e'), sparkle: true, style: { lean: 0, hop: 0.03, squash: 0.05, rock: 10 } },
  // the axolotl: a bubbly "hu-hu-hu-hu", wobbling like jelly
  bubbles: { has: run(4, 0.04, 0.16, 0.1, 580, -10, 40, 'u'), style: { lean: 0, hop: 0.01, squash: 0.08, rock: 0, jelly: 0.1 } },
  // the bear cub: a round belly laugh, "ho-ho-ho"
  coco: { has: run(3, 0.05, 0.23, 0.16, 330, -12, -40, 'o'), style: { lean: -10, hop: 0, squash: 0.1, rock: 0 } },
  // the owlet: "hoo-hoo-hoo", rocking
  oliver: { has: run(3, 0.05, 0.21, 0.15, 480, -10, -60, 'u'), style: { lean: -6, hop: 0.01, squash: 0.05, rock: 6 } },
  // the turtle: a slow "heh... heh... heh", ducking down
  tiko: { has: run(3, 0.05, 0.27, 0.13, 390, -15, -30, 'e'), style: { lean: -4, hop: 0, squash: 0.1, rock: 0 } },
  // the alpaca: a hummed "hm" and then "he-he-he", swaying
  fluffy: { has: [[0.04, 0.12, 560, 600, 'u'], ...run(3, 0.22, 0.14, 0.09, 640, -20, -30, 'e')], style: { lean: -6, hop: 0.03, squash: 0.05, rock: 6 } },
  // the golden pets: a girly baby "yaaay!", each a little higher
  goldie: { has: [[0.03, 0.8, 760, 980, 'a']], yay: true, sparkle: true, style: { lean: 0, hop: 0.55, squash: 0.14, rock: 0 } },
  zohara: { has: [[0.03, 0.8, 840, 1060, 'a']], yay: true, sparkle: true, style: { lean: 0, hop: 0.55, squash: 0.14, rock: 0 } },
  paz: { has: [[0.03, 0.8, 700, 920, 'a']], yay: true, sparkle: true, style: { lean: 0, hop: 0.55, squash: 0.14, rock: 0 } },
};

/** How long a laugh lasts, in seconds (its last "ha" or snort, and a moment to settle). */
export const laughLength = (l: Laugh): number => Math.max(...l.has.map(([at, dur]) => at + dur), (l.snort ?? 0) + 0.12) + 0.2;
