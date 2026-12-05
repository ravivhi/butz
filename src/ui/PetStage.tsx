/* A pet on its little stage: always alive (breathing, a look around, a hop, a tilt, a sparkle now and then, a shadow
   on the floor), a different reaction to every tap, and the food, toy, growing and dressing performances. Each stage has
   its own picture (baby, young, grown); growing swaps them in a flash. Motions are keyframes on one timeline (0..1) per
   act, in units of the stage size. Only soft sounds, and only when something happens to the pet (eating, a toy, a thing
   to wear, growing, a laugh when tickled; owner, 2 Dec 2026); no text while anything moves (1 Dec 2026). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path, Polyline } from 'react-native-svg';
import { LAUGHS, laughLength, type Laugh } from '../engine/content/laughs';
import { PET, type TapMove, type ToyMove } from '../engine/content/pets';
import type { Stage } from '../engine/pets';
import { petLaugh, sfx } from '../services/sfx';
import { Clothes, clothesAnchor } from './Clothes';
import { ART, artOf, stageArt, type Art, type SpriteKind } from './petArt';
import { useSettings } from './theme';
import { P } from './i18n';

const native = Platform.OS !== 'web';
/** How big each stage is: baby, young, grown. */
export const STAGE_SCALE = [0.62, 0.82, 1];

type Keys = [number[], number[]];
/** Keyframes from [time, value] pairs. */
const K = (...pairs: [number, number][]): Keys => [pairs.map((p) => p[0]), pairs.map((p) => p[1])];

/** Particles at `at`: `ring` = all around, `fall` = dropping (crumbs, confetti). */
interface Spark { at: number; kind?: string[]; from?: [number, number]; n?: number; ring?: boolean; fall?: boolean }
interface ItemMotion { kind: 'food' | 'toy'; x?: Keys; y?: Keys; r?: Keys; s?: Keys; behind?: boolean }
interface Motion {
  d: number; x?: Keys; y?: Keys; r?: Keys; sx?: Keys; sy?: Keys; glow?: Keys; flash?: Keys; swap?: Keys;
  item?: ItemMotion; sparks?: Spark[]; orbit?: { n: number; emoji: string; r: number; from: number; to: number }; grow?: [Stage, Stage];
  sounds?: { at: number; play: () => void }[];
}

/** A little dance between `from` and `to` on the timeline. */
const dance = (d: number, from = 0, to = 1, deg = 12): Motion => {
  const ts = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
  const pad = (vals: number[]): Keys => [[...(from > 0 ? [0] : []), ...ts, ...(to < 1 ? [1] : [])], [...(from > 0 ? [0] : []), ...vals, ...(to < 1 ? [0] : [])]];
  return { d, r: pad([0, -deg, deg, -deg, deg, -deg, deg, -deg / 2, 0]), y: pad([0, -0.05, 0, -0.05, 0, -0.05, 0, -0.03, 0]) };
};

const TAP: Record<TapMove, Motion> = {
  jump: { d: 760, y: K([0, 0], [0.14, 0], [0.45, -0.32], [0.75, 0], [1, 0]), sy: K([0, 1], [0.14, 0.85], [0.45, 1.1], [0.75, 1], [0.85, 0.88], [1, 1]), sx: K([0, 1], [0.14, 1.12], [0.45, 0.92], [0.75, 1], [0.85, 1.1], [1, 1]), sparks: [{ at: 0.4 }] },
  spin: { d: 850, y: K([0, 0], [0.15, 0.02], [0.5, -0.2], [0.85, 0], [1, 0]), r: K([0, 0], [0.15, 0], [0.85, 360], [1, 360]), sy: K([0, 1], [0.15, 0.9], [0.3, 1], [1, 1]), sparks: [{ at: 0.5 }] },
  dance: { ...dance(1100), x: K([0, 0], [0.125, -0.04], [0.25, 0.04], [0.375, -0.04], [0.5, 0.04], [0.625, -0.04], [0.75, 0.04], [0.875, -0.02], [1, 0]), sparks: [{ at: 0.3 }, { at: 0.7 }] },
  tumble: { d: 1300, r: K([0, 0], [0.25, 80], [0.6, 80], [0.8, -8], [1, 0]), x: K([0, 0], [0.25, 0.12], [0.6, 0.12], [0.8, 0], [1, 0]), y: K([0, 0], [0.25, 0.06], [0.6, 0.06], [0.8, -0.05], [1, 0]), sparks: [{ at: 0.8 }] },
  flip: { d: 1100, sx: K([0, 1], [0.2, -1], [0.7, -1], [0.9, 1], [1, 1]), y: K([0, 0], [0.1, -0.04], [0.2, 0], [0.8, -0.04], [0.9, 0], [1, 0]), sparks: [{ at: 0.9 }] },
  float: { d: 1300, y: K([0, 0], [0.45, -0.22], [0.55, -0.22], [1, 0]), r: K([0, 0], [0.3, 6], [0.7, -6], [1, 0]), sparks: [{ at: 0.45 }] },
  wiggle: { d: 750, r: K([0, 0], [0.1, 9], [0.2, -9], [0.3, 9], [0.4, -9], [0.5, 9], [0.6, -9], [0.7, 4], [1, 0]), sparks: [{ at: 0.3 }] },
  squish: { d: 1000, sy: K([0, 1], [0.25, 0.62], [0.55, 0.62], [0.7, 1.12], [0.85, 0.95], [1, 1]), sx: K([0, 1], [0.25, 1.15], [0.55, 1.15], [0.7, 0.94], [0.85, 1.02], [1, 1]), y: K([0, 0], [0.7, -0.05], [0.85, 0], [1, 0]), sparks: [{ at: 0.7 }] },
};

/** Tickled (Home's carton): the baby laughs its own laugh (content/laughs.ts), its body bouncing with every "ha" and
    leaning back while it laughs. */
const laughMotion = (id: string, l: Laugh): Motion => {
  const D = laughLength(l);
  const f = (sec: number) => Math.min(0.99, sec / D);
  const { lean, hop, squash, rock, jelly = 0 } = l.style;
  const y: [number, number][] = [[0, 0]], sy: [number, number][] = [[0, 1]], sx: [number, number][] = [[0, 1]], r: [number, number][] = [[0, 0]];
  l.has.forEach(([at, dur], i) => {
    const a = f(at), m = f(at + dur * 0.35), b = f(at + dur);
    // squashed as the "ha" starts, up and stretched in its middle, down again at its end
    y.push([a, 0], [m, -hop], [b, 0]);
    sy.push([a, 1 - squash], [m, 1 + squash * 0.5], [b, 1]);
    sx.push([a, 1 + squash * 0.6 + jelly], [m, 1 - squash * 0.3 - jelly], [b, 1]);
    r.push([m, lean + (i % 2 ? rock : -rock)], [b, lean]);
  });
  if (l.snort) sy.push([f(l.snort), 0.94], [f(l.snort + 0.1), 1]);
  return {
    d: D * 1000, y: K(...y, [1, 0]), sy: K(...sy, [1, 1]), sx: K(...sx, [1, 1]), r: K(...r, [1, 0]),
    sounds: [{ at: 0, play: () => petLaugh(id) }],
  };
};

/** A golden pet tickled (owner, 5 Dec 2026): a big jump with a sung "yaaay!", a golden flash and a shower of glints. */
const yayMotion = (id: string, l: Laugh): Motion => ({
  d: laughLength(l) * 1000,
  y: K([0, 0], [0.12, 0.02], [0.45, -l.style.hop], [0.78, 0], [0.86, -0.06], [1, 0]),
  sy: K([0, 1], [0.12, 1 - l.style.squash], [0.3, 1.12], [0.45, 1], [0.78, 0.9], [0.86, 1.03], [1, 1]),
  sx: K([0, 1], [0.12, 1 + l.style.squash], [0.3, 0.9], [0.45, 1], [0.78, 1.08], [0.86, 0.98], [1, 1]),
  r: K([0, 0], [0.3, -8], [0.45, 0], [0.6, 8], [0.78, 0], [1, 0]),
  glow: K([0, 0], [0.35, 0.9], [0.7, 0.5], [1, 0]),
  sparks: [{ at: 0.3, kind: ['✨', '🌟', '💛'], n: 12, ring: true }, { at: 0.5, kind: ['✨', '⭐'], n: 8, ring: true }, { at: 0.8, kind: ['✨'], n: 6 }],
  sounds: [{ at: 0, play: () => petLaugh(id) }],
});

/** Where the mouth is, per stage (from the stage's middle): a baby sits low in its shell, a grown pet is tall. */
const MOUTH: [number, number][] = [[0.03, 0.1], [0.03, -0.04], [0.03, -0.16]];
/** Eating: the food flies to the mouth in an arc, three bites (crumbs fly, the cheeks puff), a happy hop and hearts. */
const feedMotion = (stage: Stage): Motion => {
  const [mx, my] = MOUTH[stage];
  return {
    d: 2900,
    // three soft bites, with the three bites below
    sounds: [{ at: 0.45, play: () => sfx('munch') }],
    item: {
      kind: 'food',
      x: K([0, 0.6], [0.1, 0.6], [0.34, mx], [1, mx]),
      y: K([0, 0.32], [0.1, 0.32], [0.22, my - 0.3], [0.34, my], [1, my]),
      s: K([0, 0], [0.08, 1], [0.34, 0.9], [0.42, 0.9], [0.45, 0.66], [0.54, 0.66], [0.57, 0.38], [0.66, 0.38], [0.69, 0], [1, 0]),
      r: K([0, 0], [0.1, 0], [0.34, -360], [0.42, -360], [0.45, -350], [0.57, -370], [0.69, -360], [1, -360]),
    },
    sy: K([0, 1], [0.3, 1], [0.4, 1.04], [0.45, 0.88], [0.5, 1.03], [0.57, 0.88], [0.62, 1.03], [0.69, 0.88], [0.74, 1], [0.8, 0.9], [0.86, 1.08], [0.92, 1], [1, 1]),
    sx: K([0, 1], [0.3, 1], [0.4, 0.97], [0.45, 1.1], [0.5, 0.98], [0.57, 1.1], [0.62, 0.98], [0.69, 1.1], [0.74, 1], [0.8, 1.08], [0.86, 0.95], [0.92, 1], [1, 1]),
    y: K([0, 0], [0.8, 0], [0.86, -0.16], [0.93, 0], [1, 0]),
    r: K([0, 0], [0.22, -6], [0.34, 0], [1, 0]),
    sparks: [
      { at: 0.45, kind: ['crumb'], from: [mx, my], n: 5, fall: true }, { at: 0.57, kind: ['crumb'], from: [mx, my], n: 5, fall: true },
      { at: 0.69, kind: ['crumb', '✨'], from: [mx, my], n: 6, fall: true }, { at: 0.86, kind: ['💕'] }, { at: 0.9 },
    ],
  };
};

const appear = (end = 0.9, v = 1): Keys => K([0, 0], [0.08, v], [end, v], [1, 0]);
/** Each favourite toy's own game (the pet plays along). */
const TOY: Record<ToyMove, Motion> = {
  bubbles: {
    d: 3200, item: { kind: 'toy', x: K([0, -0.42], [1, -0.42]), y: K([0, 0.18], [1, 0.18]), s: appear(), r: K([0, 0], [0.15, -25], [0.3, 15], [0.45, -25], [0.6, 15], [0.75, -25], [0.9, 0], [1, 0]) },
    y: K([0, 0], [0.4, 0], [0.47, -0.25], [0.55, 0], [0.65, 0], [0.72, -0.25], [0.8, 0], [1, 0]),
    sy: K([0, 1], [0.38, 0.9], [0.42, 1.05], [0.55, 0.9], [0.6, 1], [0.63, 0.9], [0.67, 1.05], [0.8, 0.9], [0.85, 1], [1, 1]),
    sparks: [{ at: 0.15, kind: ['bubble'], from: [-0.42, 0.05], n: 4 }, { at: 0.3, kind: ['bubble'], from: [-0.42, 0.05], n: 4 }, { at: 0.47, kind: ['✨'], from: [0, -0.45], n: 4 }, { at: 0.72, kind: ['✨'], from: [0, -0.45], n: 4 }],
  },
  roll: {
    d: 3200, item: { kind: 'toy', x: K([0, 0.62], [0.1, 0.62], [0.5, -0.62], [1, -0.62]), y: K([0, 0.3], [1, 0.3]), s: appear(0.85, 0.8), r: K([0, 0], [0.1, 0], [0.5, -720], [1, -720]) },
    x: K([0, 0], [0.15, 0], [0.55, -0.3], [0.7, -0.3], [0.9, 0], [1, 0]), sx: K([0, 1], [0.12, 1], [0.16, -1], [0.7, -1], [0.74, 1], [1, 1]),
    y: K([0, 0], [0.2, 0], [0.25, -0.07], [0.3, 0], [0.35, -0.07], [0.4, 0], [0.45, -0.07], [0.5, 0], [1, 0]),
    sparks: [{ at: 0.6 }, { at: 0.9, kind: ['💗'] }],
  },
  jumpOver: {
    d: 3000, item: { kind: 'toy', x: K([0, 0.7], [0.1, 0.7], [0.65, -0.7], [1, -0.7]), y: K([0, 0.34], [1, 0.34]), s: K([0, 0], [0.08, 0.8], [0.65, 0.8], [0.75, 0], [1, 0]), r: K([0, 0], [0.1, 0], [0.65, -540], [1, -540]) },
    y: K([0, 0], [0.28, 0], [0.32, 0.03], [0.42, -0.36], [0.52, 0], [1, 0]),
    sy: K([0, 1], [0.28, 1], [0.32, 0.86], [0.42, 1.08], [0.52, 0.88], [0.58, 1], [1, 1]),
    r: K([0, 0], [0.6, 0], [0.7, -18], [0.85, -18], [1, 0]), x: K([0, 0], [0.6, 0], [0.75, 0.12], [0.88, 0.12], [1, 0]),
    sparks: [{ at: 0.42, kind: ['❄️'] }, { at: 0.75, kind: ['❄️'], from: [0.1, 0.35] }],
  },
  open: {
    d: 3000, item: { kind: 'toy', x: K([0, 0.45], [1, 0.45]), y: K([0, 0.22], [1, 0.22]), s: K([0, 0], [0.08, 1], [0.4, 1], [0.45, 1.15], [0.5, 1], [0.9, 1], [1, 0]), r: K([0, 0], [0.12, 0], [0.16, -10], [0.2, 10], [0.24, -10], [0.28, 10], [0.32, -6], [0.36, 0], [1, 0]) },
    y: K([0, 0], [0.5, 0], [0.6, -0.28], [0.7, 0], [1, 0]), r: K([0, 0], [0.3, 6], [0.5, 6], [0.6, 0], [1, 0]),
    sparks: [{ at: 0.45, kind: ['💎', '✨'], from: [0.45, 0.1], n: 7 }, { at: 0.65 }],
  },
  fly: {
    d: 3400, item: { kind: 'toy', x: K([0, 0.3], [0.1, 0.3], [0.4, 0.45], [0.7, 0.15], [0.9, 0.35], [1, 0.35]), y: K([0, 0.1], [0.1, 0.1], [0.4, -0.75], [0.7, -0.85], [0.9, -0.7], [1, -0.7]), s: appear(), r: K([0, 0], [0.25, 15], [0.45, -10], [0.65, 12], [0.85, -8], [1, 0]) },
    y: K([0, 0], [0.25, -0.1], [0.55, -0.3], [0.85, 0], [1, 0]), r: K([0, 0], [0.3, 8], [0.6, -8], [0.85, 0], [1, 0]),
    sparks: [{ at: 0.35, kind: ['🌈'] }, { at: 0.6, kind: ['✨'] }],
  },
  bounce: {
    d: 3000, item: { kind: 'toy', x: K([0, 0], [1, 0]), y: K([0, -0.95], [0.1, -0.95], [0.25, -0.48], [0.4, -0.9], [0.55, -0.48], [0.7, -0.9], [0.85, -0.48], [0.95, -0.95], [1, -0.95]), s: appear(0.92, 0.8), r: K([0, 0], [1, 540]) },
    sy: K([0, 1], [0.22, 1], [0.25, 0.9], [0.29, 1], [0.52, 1], [0.55, 0.9], [0.59, 1], [0.82, 1], [0.85, 0.9], [0.89, 1], [1, 1]),
    y: K([0, 0], [0.2, -0.04], [0.25, 0], [0.5, -0.04], [0.55, 0], [0.8, -0.04], [0.85, 0], [1, 0]),
    sparks: [{ at: 0.25, kind: ['💧'], from: [0, -0.5], n: 3 }, { at: 0.55, kind: ['💧'], from: [0, -0.5], n: 3 }, { at: 0.85, kind: ['bubble', '💧'], from: [0, -0.5], n: 6 }],
  },
  swing: {
    ...dance(3000, 0.1, 0.9),
    item: { kind: 'toy', x: K([0, 0.38], [1, 0.38]), y: K([0, -0.42], [1, -0.42]), s: appear(0.92, 0.9), r: K([0, 0], [0.1, 25], [0.2, -25], [0.3, 25], [0.4, -25], [0.5, 25], [0.6, -25], [0.7, 25], [0.8, -25], [0.9, 10], [1, 0]) },
    sparks: [{ at: 0.3, kind: ['✨'] }, { at: 0.6 }, { at: 0.9, kind: ['✨'] }],
  },
  stars: {
    d: 3400, item: { kind: 'toy', x: K([0, -0.42], [1, -0.42]), y: K([0, 0.2], [1, 0.2]), s: appear(), r: K([0, 0], [0.15, -12], [0.85, -12], [1, 0]) },
    r: K([0, 0], [0.15, -8], [0.3, -8], [0.4, 0], [1, 0]), x: K([0, 0], [0.15, -0.05], [0.3, -0.05], [0.4, 0], [1, 0]),
    orbit: { n: 7, emoji: '⭐', r: 0.55, from: 0.3, to: 0.9 }, sparks: [{ at: 0.9 }],
  },
  bob: {
    d: 3000, item: { kind: 'toy', x: K([0, 0.38], [1, 0.38]), y: K([0, 0.3], [0.15, 0.26], [0.3, 0.32], [0.45, 0.26], [0.6, 0.32], [0.75, 0.26], [0.9, 0.3], [1, 0.3]), s: appear(0.92, 0.85), r: K([0, 0], [0.35, 0], [0.6, 360], [1, 360]) },
    r: K([0, 0], [0.2, 6], [0.3, -6], [0.4, 6], [0.5, -6], [0.6, 0], [1, 0]),
    sparks: [{ at: 0.25, kind: ['bubble'], from: [0.38, 0.2], n: 4 }, { at: 0.55, kind: ['bubble'], from: [0.38, 0.2], n: 4 }, { at: 0.8, kind: ['bubble'], from: [0.38, 0.2], n: 5 }],
  },
  toss: {
    d: 3000, item: { kind: 'toy', x: K([0, 0.05], [1, 0.05]), y: K([0, 0], [0.12, 0], [0.38, -1], [0.62, -0.02], [1, -0.02]), s: K([0, 0], [0.1, 0.75], [0.88, 0.75], [1, 0]), r: K([0, 0], [0.62, 360], [1, 360]) },
    y: K([0, 0], [0.12, 0.04], [0.2, -0.06], [0.3, 0], [1, 0]),
    sy: K([0, 1], [0.6, 1], [0.66, 0.86], [0.78, 1.05], [0.88, 1], [1, 1]), sx: K([0, 1], [0.6, 1], [0.66, 1.1], [0.78, 0.96], [0.88, 1], [1, 1]),
    sparks: [{ at: 0.7, kind: ['💛'] }],
  },
  ride: {
    d: 3400, item: { kind: 'toy', behind: true, x: K([0, 0], [0.15, 0], [0.4, 0.35], [0.45, 0.35], [0.75, -0.35], [0.8, -0.35], [1, 0]), y: K([0, 0.44], [1, 0.44]), s: appear(0.92, 0.9) },
    x: K([0, 0], [0.15, 0], [0.4, 0.35], [0.45, 0.35], [0.75, -0.35], [0.8, -0.35], [1, 0]), y: K([0, 0], [0.1, -0.12], [0.15, -0.07], [0.9, -0.07], [1, 0]),
    sx: K([0, 1], [0.42, 1], [0.45, -1], [0.78, -1], [0.8, 1], [1, 1]), r: K([0, 0], [0.2, -6], [0.4, 0], [0.5, 6], [0.75, 0], [1, 0]),
    sparks: [{ at: 0.45, kind: ['🍃'] }, { at: 0.8, kind: ['🍃'] }],
  },
  notes: {
    d: 3400, item: { kind: 'toy', x: K([0, 0.45], [1, 0.45]), y: K([0, 0.25], [1, 0.25]), s: K([0, 0], [0.08, 0.9], [0.2, 0.95], [0.3, 0.9], [0.4, 0.95], [0.5, 0.9], [0.6, 0.95], [0.7, 0.9], [0.92, 0.9], [1, 0]) },
    r: K([0, 0], [0.2, -8], [0.4, 8], [0.6, -8], [0.8, 8], [1, 0]), y: K([0, 0], [0.2, -0.03], [0.4, 0], [0.6, -0.03], [0.8, 0], [1, 0]),
    sparks: [{ at: 0.15, kind: ['🎵', '🎶'], from: [0.45, 0.1], n: 3 }, { at: 0.35, kind: ['🎶', '🎵'], from: [0.45, 0.1], n: 3 }, { at: 0.55, kind: ['🎵'], from: [0.45, 0.1], n: 3 }, { at: 0.75, kind: ['💕'] }],
  },
};

/** Growing: sparkles swirl in while it shivers and crouches, it leaps and spins, a flash swaps the picture for the next
    stage's, it lands with a squash, stars burst all around and confetti falls, then happy bounces. */
const growMotion = (from: Stage, to: Stage): Motion => ({
  d: 3800, grow: [from, to],
  // a soft rise that opens into its chord with the flash (about 1 s into the sound)
  sounds: [{ at: 0.19, play: () => sfx('grow') }],
  x: K([0, 0], [0.04, -0.02], [0.08, 0.02], [0.12, -0.02], [0.16, 0.02], [0.2, 0], [1, 0]),
  sy: K([0, 1], [0.2, 0.84], [0.26, 1.12], [0.42, 1], [0.56, 1], [0.62, 0.8], [0.68, 1.06], [0.74, 1], [0.8, 0.92], [0.86, 1.04], [0.92, 1], [1, 1]),
  sx: K([0, 1], [0.2, 1.12], [0.26, 0.9], [0.42, 1], [0.56, 1], [0.62, 1.16], [0.68, 0.96], [0.74, 1], [0.8, 1.06], [0.86, 0.97], [0.92, 1], [1, 1]),
  y: K([0, 0], [0.22, 0], [0.34, -0.36], [0.46, -0.3], [0.6, 0], [0.74, 0], [0.8, -0.1], [0.86, 0], [0.9, -0.05], [0.94, 0], [1, 0]),
  r: K([0, 0], [0.24, 0], [0.46, 720], [1, 720]),
  glow: K([0, 0], [0.18, 0.5], [0.42, 1], [0.62, 0.8], [1, 0]),
  flash: K([0, 0], [0.41, 0], [0.45, 1], [0.56, 0], [1, 0]),
  swap: K([0, 0], [0.43, 0], [0.47, 1], [1, 1]),
  orbit: { n: 8, emoji: '✨', r: 0.5, from: 0.02, to: 0.4 },
  sparks: [{ at: 0.46, kind: ['⭐', '🌟'], n: 12, ring: true }, { at: 0.5, kind: ['confetti'], n: 22, fall: true }, { at: 0.64 }, { at: 0.86, kind: ['✨', '💖'] }],
});

/** Dressing up: a proud hop and a wiggle as the piece lands, sparkles where it sits. */
const wearMotion = (from: [number, number]): Motion => ({
  d: 1500,
  sounds: [{ at: 0.4, play: () => sfx('gift') }],
  y: K([0, 0], [0.2, 0.02], [0.4, -0.14], [0.56, 0], [1, 0]),
  sy: K([0, 1], [0.2, 0.9], [0.4, 1.06], [0.56, 0.92], [0.64, 1.02], [0.7, 1], [1, 1]),
  sx: K([0, 1], [0.2, 1.08], [0.4, 0.96], [0.56, 1.06], [0.64, 0.99], [0.7, 1], [1, 1]),
  r: K([0, 0], [0.62, 0], [0.7, -8], [0.78, 8], [0.86, -5], [0.94, 3], [1, 0]),
  sparks: [{ at: 0.42, kind: ['✨', '⭐'], from, n: 8, ring: true }, { at: 0.75, kind: ['💖'] }],
});

export type PetAct =
  | { kind: 'feed' | 'play'; n: number }
  | { kind: 'grow'; n: number; from: Stage; to: Stage }
  | { kind: 'wear'; n: number; item: string }
  | { kind: 'tickle'; n: number };

interface Particle { id: number; kind: string; x: number; y: number; dx: number; dy: number; size: number; v: Animated.Value; color?: string; spin?: number }
const CONFETTI = ['#FF5C8A', '#FFD54F', '#4FC3F7', '#81C784', '#BA68C8', '#FF8A65'];

/** A picture of a pet (any stage), an egg, a food or a toy, `size` on its longer side; `shadow` = a dark shape only. */
export function Sprite({ id, kind, size, dim = false, shadow = false, testID }: { id: string; kind: SpriteKind; size: number; dim?: boolean; shadow?: boolean; testID?: string }) {
  const a = artOf(id, kind);
  const k = size / Math.max(a.w, a.h);
  return <Image testID={testID} source={a.src} resizeMode="contain" style={{ width: a.w * k, height: a.h * k, opacity: dim ? 0.38 : shadow ? 0.55 : 1, ...(shadow ? { tintColor: '#5B4A86' } : null) }} />;
}

/** Where the glints of a golden pet or egg twinkle (fractions of its picture), and the glint itself. */
const GLINTS: Record<'pet' | 'egg', [number, number, number][]> = {
  pet: [[0.3, 0.28, 0.16], [0.74, 0.2, 0.12], [0.62, 0.62, 0.14], [0.32, 0.78, 0.1]],
  egg: [[0.32, 0.26, 0.2], [0.72, 0.44, 0.15], [0.44, 0.74, 0.13]],
};
const GLINT = 'M10,0 L12,8 L20,10 L12,12 L10,20 L8,12 L0,10 L8,8 Z';
/** The shine of a golden pet or egg (owner, 5 Dec 2026): little four-pointed glints twinkling one after another over a
    picture `w` × `h` (still, and fainter, when motion is reduced). */
export function GoldShine({ w, h, kind = 'pet', testID }: { w: number; h: number; kind?: 'pet' | 'egg'; testID?: string }) {
  const reduced = useSettings().reducedMotion;
  const spots = GLINTS[kind];
  const vals = useRef(spots.map(() => new Animated.Value(reduced ? 0.6 : 0))).current;
  useEffect(() => {
    if (reduced) return;
    const loops = vals.map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 520),
      Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(v, { toValue: 0, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.delay((spots.length - 1 - i) * 520 + 600),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = Math.min(w, h);
  return (
    <View pointerEvents="none" testID={testID} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      {spots.map(([fx, fy, fs], i) => {
        const g = m * fs;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: fx * w - g / 2, top: fy * h - g / 2, width: g, height: g, opacity: vals[i],
            transform: [{ scale: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: vals[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}>
            <Svg width={g} height={g} viewBox="0 0 20 20"><Path d={GLINT} fill="#FFFFFF" stroke="#FFD54F" strokeWidth={0.8} /></Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** A golden pet's egg: gold, glowing and twinkling (it stands out among the eggs). */
export function GoldEgg({ id, size, dim = false }: { id: string; size: number; dim?: boolean }) {
  const a = ART[id].egg;
  const k = size / Math.max(a.w, a.h);
  const w = a.w * k, h = a.h * k;
  return (
    <View testID={'gold-egg-' + id} style={{ width: w, height: h }}>
      {dim ? null : <View pointerEvents="none" style={{ position: 'absolute', left: -w * 0.18, top: -h * 0.12, width: w * 1.36, height: h * 1.24, borderRadius: w, backgroundColor: '#FFE27A', opacity: 0.45 }} />}
      <Sprite id={id} kind="egg" size={size} dim={dim} />
      {dim ? null : <GoldShine w={w} h={h} kind="egg" />}
    </View>
  );
}

let clipSeq = 0;
const ZIG = [[10, 57], [20, 49], [30, 57], [40, 49], [50, 57], [60, 49], [70, 57], [80, 49], [90, 57]];
/** The top or bottom of a cracked egg (zigzag edge), `height` tall: for hatching and the baby's shell. */
export function EggPart({ id, height, part }: { id: string; height: number; part: 'top' | 'bottom' }) {
  const a = ART[id].egg;
  const w = (height * a.w) / a.h;
  const clip = useMemo(() => `eggclip${++clipSeq}`, []);
  const d = part === 'top'
    ? `M0,0 L100,0 L100,50 ${[...ZIG].reverse().map(([x, y]) => `L${x},${y}`).join(' ')} L0,50 Z`
    : `M0,50 ${ZIG.map(([x, y]) => `L${x},${y}`).join(' ')} L100,50 L100,100 L0,100 Z`;
  return (
    <Svg width={w} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs><ClipPath id={clip}><Path d={d} /></ClipPath></Defs>
      <SvgImage href={a.src} x={0} y={0} width={100} height={100} preserveAspectRatio="none" clipPath={`url(#${clip})`} />
    </Svg>
  );
}

/** Cracks across an egg `height` tall (level 1-3), white with a glow of `color`. */
export function EggCracks({ id, height, level, color }: { id: string; height: number; level: number; color: string }) {
  const a = ART[id].egg;
  const w = (height * a.w) / a.h;
  if (!level) return null;
  const all = [[0, 50], ...ZIG, [100, 50]];
  const [from, to] = [[4, 7], [2, 9], [0, 11]][Math.min(2, level - 1)];
  const pts = all.slice(from, to).map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <Svg width={w} height={height} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <G>
        <Polyline points={pts} fill="none" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
        <Polyline points={pts} fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
      </G>
    </Svg>
  );
}

/** Little surprises flying out (emoji, a drawn soap bubble, food crumbs or confetti). */
export function Sparks({ parts }: { parts: Particle[] }) {
  return (
    <>
      {parts.map((p) => {
        const falls = p.kind === 'crumb' || p.kind === 'confetti';
        const style = {
          position: 'absolute' as const, left: p.x - p.size / 2, top: p.y - p.size / 2,
          opacity: p.v.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
            // falling things go up a little first, then drop faster and faster
            { translateY: falls ? p.v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, -Math.abs(p.dy) * 0.25, p.dy] }) : p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
            ...(p.spin ? [{ rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) }] : []),
            { scale: falls ? 1 : p.v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.3, 1.1, 0.9] }) },
          ],
        };
        if (p.kind === 'crumb') return <Animated.View key={p.id} pointerEvents="none" style={[style, { width: p.size, height: p.size, borderRadius: p.size / 2, backgroundColor: p.color }]} />;
        if (p.kind === 'confetti') return <Animated.View key={p.id} pointerEvents="none" style={[style, { width: p.size * 0.55, height: p.size, borderRadius: p.size * 0.12, backgroundColor: p.color }]} />;
        return p.kind === 'bubble' ? (
          <Animated.View key={p.id} pointerEvents="none" style={[style, { width: p.size, height: p.size, borderRadius: p.size / 2, borderWidth: Math.max(1.5, p.size * 0.07), borderColor: 'rgba(120,190,255,0.9)', backgroundColor: 'rgba(200,235,255,0.35)' }]}>
            <View style={{ position: 'absolute', top: p.size * 0.18, left: p.size * 0.22, width: p.size * 0.22, height: p.size * 0.22, borderRadius: p.size, backgroundColor: 'rgba(255,255,255,0.9)' }} />
          </Animated.View>
        ) : (
          <Animated.Text key={p.id} pointerEvents="none" style={[style, { fontSize: p.size * 0.8, lineHeight: p.size, width: p.size, textAlign: 'center' }]}>{p.kind}</Animated.Text>
        );
      })}
    </>
  );
}

/** Particles from a point: `spawn(kinds, x, y, n, spread, how)` (pixels in the parent): upward (default), `ring` = all
    around, `fall` = dropping down. */
export function useSparks(size: number) {
  const [parts, setParts] = useState<Particle[]>([]);
  const seq = useRef(0);
  const spawn = (kinds: string[], x: number, y: number, n = 6, spread = 0.45, how: { ring?: boolean; fall?: boolean } = {}) => {
    const fresh: Particle[] = Array.from({ length: n }, (_, i) => {
      const kind = kinds[i % kinds.length];
      const id = ++seq.current;
      if (how.fall) {
        const confetti = kind === 'confetti';
        return {
          id, kind, x: x + (Math.random() - 0.5) * size * (confetti ? 0.7 : 0.1), y: y - (confetti ? size * 0.35 : 0),
          dx: (Math.random() - 0.5) * size * (confetti ? 0.5 : 0.35), dy: size * (confetti ? 0.75 + Math.random() * 0.3 : 0.3 + Math.random() * 0.2),
          size: size * (confetti ? 0.05 : kind === 'crumb' ? 0.035 + Math.random() * 0.02 : 0.1), v: new Animated.Value(0),
          color: confetti ? CONFETTI[i % CONFETTI.length] : ['#E8B76B', '#D99A4E', '#F6D58E'][i % 3], spin: confetti ? (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540) : 0,
        };
      }
      const ang = how.ring ? (i / n) * Math.PI * 2 + Math.random() * 0.3 : -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const dist = size * spread * (how.ring ? 0.9 + Math.random() * 0.25 : 0.65 + Math.random() * 0.6);
      return { id, kind, x, y, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist - (how.ring ? 0 : size * 0.1), size: size * (kind === 'bubble' ? 0.1 + Math.random() * 0.08 : 0.14), v: new Animated.Value(0) };
    });
    setParts((ps) => [...ps, ...fresh]);
    Animated.parallel(fresh.map((p) => Animated.timing(p.v, {
      toValue: 1, duration: (p.kind === 'confetti' ? 1500 : 900) + Math.random() * 500,
      easing: p.kind === 'confetti' || p.kind === 'crumb' ? Easing.in(Easing.quad) : Easing.out(Easing.quad), useNativeDriver: native,
    }))).start(() => setParts((ps) => ps.filter((p) => !fresh.includes(p))));
  };
  return { parts, spawn };
}

/**
 * The pet on its stage, `size` square (the pet stands on the bottom edge; a grown pet fills it). `act` starts a
 * performance (food, toy, growing, dressing) and `onDone` comes when it ends. A tap makes it react (when `tappable`).
 * `outfit` = the clothes the look wears; `enter` = it pops in when shown. A `tickle` act makes it laugh its own way.
 */
export function PetStage({ id, stage, size, act, onDone, tappable = true, shell = false, outfit, enter = false, testID }: {
  id: string; stage: Stage; size: number; act?: PetAct | null; onDone?: (kind: PetAct['kind']) => void; tappable?: boolean; shell?: boolean;
  outfit?: string[]; enter?: boolean; testID?: string;
}) {
  const pet = PET[id];
  const reduced = useSettings().reducedMotion;
  // each picture stands on the floor, centred, its longer side = the stage
  const boxOf = (a: Art) => { const k = size / Math.max(a.w, a.h); return { left: (size - a.w * k) / 2, top: size - a.h * k, w: a.w * k, h: a.h * k }; };
  const cy = size * 0.55;

  const t = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const look = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(enter && !reduced ? 0.5 : 1)).current;
  const stageScale = useRef(new Animated.Value(STAGE_SCALE[stage])).current;
  const zero = useRef(new Animated.Value(0)).current;
  const one = useRef(new Animated.Value(1)).current;
  const [motion, setMotion] = useState<(Motion & { kind: string }) | null>(null);
  const busy = useRef(false);
  const growing = useRef(false);
  const lastTap = useRef<TapMove | null>(null);
  const { parts, spawn } = useSparks(size);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => { if (enter && !reduced) Animated.spring(pop, { toValue: 1, friction: 4, tension: 70, useNativeDriver: native }).start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // gentle breathing, always
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(breath, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [breath, reduced]);

  // now and then, when nothing else happens: a look to the side, a little hop, a happy tilt, a sparkle or a heart
  useEffect(() => {
    if (reduced) return;
    let tm: ReturnType<typeof setTimeout>;
    const next = () => {
      tm = setTimeout(() => {
        if (!busy.current) {
          const r = Math.random();
          if (r < 0.3) {
            Animated.sequence([
              Animated.timing(look, { toValue: -1, duration: 260, useNativeDriver: native }),
              Animated.delay(900),
              Animated.timing(look, { toValue: 1, duration: 260, useNativeDriver: native }),
            ]).start();
          } else if (r < 0.55) {
            Animated.sequence([
              Animated.timing(hop, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: native }),
              Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: native }),
            ]).start();
          } else if (r < 0.78) {
            Animated.sequence([
              Animated.timing(tilt, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: native }),
              Animated.timing(tilt, { toValue: -1, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
              Animated.timing(tilt, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: native }),
            ]).start();
          } else {
            spawn(r < 0.9 ? pet.spark : ['💗'], size * (0.35 + Math.random() * 0.3), size * (0.25 + Math.random() * 0.2), 2, 0.3);
          }
        }
        next();
      }, 3500 + Math.random() * 4500);
    };
    next();
    return () => clearTimeout(tm);
  }, [hop, look, tilt, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (m: Motion, kind: string) => {
    busy.current = true;
    growing.current = !!m.grow;
    setMotion({ ...m, kind });
  };

  // a new act from the screen (before the stage effect, so growing starts from the old size)
  useEffect(() => {
    if (!act) return;
    if (act.kind === 'tickle') {
      const l = LAUGHS[id];
      if (!busy.current) run(l ? (l.yay ? yayMotion(id, l) : laughMotion(id, l)) : TAP.wiggle, 'tap');
      return;
    }
    if (act.kind === 'grow') run(growMotion(act.from, act.to), 'grow');
    else if (act.kind === 'wear') {
      const p = clothesAnchor(id, stage, act.item, boxOf(stageArt(id, stage))) ?? { x: size / 2, y: size / 2 };
      run(wearMotion([(p.x - size / 2) / size, (p.y - cy) / size]), 'wear');
    } else run(act.kind === 'feed' ? feedMotion(stage) : { ...TOY[pet.toyMove], sounds: [{ at: 0.06, play: () => sfx('gift') }] }, act.kind);
  }, [act?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!growing.current) stageScale.setValue(STAGE_SCALE[stage]); }, [stage, stageScale]);

  // play the current motion
  useEffect(() => {
    if (!motion) return;
    t.setValue(0);
    const d = reduced ? 1 : motion.d;
    const timers = [...(reduced ? [] : (motion.sparks ?? []).map((sp) => setTimeout(() => {
      const [fx, fy] = sp.from ?? [0, -0.2];
      spawn(sp.kind ?? pet.spark, size / 2 + fx * size, cy + fy * size, sp.n ?? 6, sp.ring ? 0.5 : 0.45, { ring: sp.ring, fall: sp.fall });
    }, sp.at * d))), ...(motion.sounds ?? []).map((sd) => setTimeout(sd.play, sd.at * d))];
    const anims: Animated.CompositeAnimation[] = [Animated.timing(t, { toValue: 1, duration: d, easing: Easing.linear, useNativeDriver: native })];
    if (motion.grow) {
      // the new size comes with the flash
      stageScale.setValue(STAGE_SCALE[motion.grow[0]]);
      anims.push(Animated.sequence([Animated.delay(d * 0.43), Animated.timing(stageScale, { toValue: STAGE_SCALE[motion.grow[1]], duration: Math.max(1, d * 0.12), easing: Easing.out(Easing.back(2.5)), useNativeDriver: native })]));
    }
    const all = Animated.parallel(anims);
    all.start(({ finished }) => {
      if (!finished) return;
      t.setValue(0);
      busy.current = false;
      growing.current = false;
      setMotion(null);
      if (motion.kind !== 'tap') doneRef.current?.(motion.kind as PetAct['kind']);
    });
    return () => { all.stop(); timers.forEach(clearTimeout); };
  }, [motion]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTap = () => {
    if (busy.current || !tappable) return;
    const choices = pet.taps.filter((m) => m !== lastTap.current);
    const move = choices[Math.floor(Math.random() * choices.length)];
    lastTap.current = move;
    run(TAP[move], 'tap');
  };

  // animated nodes of the current motion (stable while it plays)
  const n = useMemo(() => {
    const num = (keys: Keys | undefined, scale: number, rest: Animated.Value) =>
      keys ? t.interpolate({ inputRange: keys[0], outputRange: keys[1].map((v) => v * scale) }) : rest;
    const deg = (keys: Keys | undefined) => (keys ? t.interpolate({ inputRange: keys[0], outputRange: keys[1].map((v) => `${v}deg`) }) : '0deg');
    const m = motion;
    const sy = Animated.multiply(Animated.multiply(num(m?.sy, 1, one), stageScale), breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }));
    const sx = Animated.multiply(Animated.multiply(Animated.multiply(num(m?.sx, 1, one), stageScale), breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] })), look);
    // stand on the floor: squash and stage size shrink toward the feet, not the middle
    const y = Animated.add(Animated.add(num(m?.y, size, zero), hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.07] })), Animated.multiply(Animated.subtract(1, sy), size / 2));
    const it = m?.item;
    const item = it ? { x: num(it.x, size, zero), y: num(it.y, size, zero), r: deg(it.r), s: num(it.s, 1, one) } : null;
    // the shadow on the floor shrinks and fades while the pet is up in the air
    const air = m?.y ? t.interpolate({ inputRange: m.y[0], outputRange: m.y[1].map((v) => Math.max(0.35, Math.min(1, 1 + v * 0.65))) }) : one;
    const shadow = Animated.multiply(Animated.multiply(air, hop.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] })), stageScale);
    return {
      x: num(m?.x, size, zero), y, r: deg(m?.r), sx, sy, item, shadow, air,
      glow: m?.glow ? num(m.glow, 1, zero) : null, flash: m?.flash ? num(m.flash, 1, zero) : null, swap: m?.swap ? num(m.swap, 1, zero) : null,
    };
  }, [motion, size]); // eslint-disable-line react-hooks/exhaustive-deps

  const it = motion?.item;
  const itemArt = it ? ART[id][it.kind] : null;
  const ik = itemArt && it ? (size * (it.kind === 'food' ? 0.34 : 0.44)) / Math.max(itemArt.w, itemArt.h) : 0;
  const itemView = it && itemArt && n.item ? (
    <Animated.Image source={itemArt.src} resizeMode="contain" testID={`pet-${it.kind}-item`}
      style={{ position: 'absolute', left: size / 2 - (itemArt.w * ik) / 2, top: cy - (itemArt.h * ik) / 2, width: itemArt.w * ik, height: itemArt.h * ik,
        transform: [{ translateX: n.item.x }, { translateY: n.item.y }, { rotate: n.item.r }, { scale: n.item.s }] }} />
  ) : null;

  const orbit = motion?.orbit;
  const orbitView = orbit ? Array.from({ length: orbit.n }, (_, i) => {
    const steps = 13;
    const ts = Array.from({ length: steps }, (_, j) => orbit.from + ((orbit.to - orbit.from) * j) / (steps - 1));
    const a0 = (i / orbit.n) * Math.PI * 2;
    const ang = (j: number) => a0 + (j / (steps - 1)) * Math.PI * 2;
    const inR = [0, ...ts, 1];
    const xs = [0, ...ts.map((_, j) => Math.cos(ang(j)) * orbit.r * size), 0];
    const ys = [0, ...ts.map((_, j) => Math.sin(ang(j)) * orbit.r * size * 0.75 - size * 0.12), 0];
    const ss = size * 0.12;
    return (
      <Animated.Text key={'orbit' + i} pointerEvents="none"
        style={{ position: 'absolute', left: size / 2 - ss / 2, top: cy - ss / 2, width: ss, fontSize: ss * 0.8, lineHeight: ss, textAlign: 'center',
          opacity: t.interpolate({ inputRange: [0, orbit.from, orbit.from + 0.05, orbit.to - 0.05, orbit.to, 1], outputRange: [0, 0, 1, 1, 0, 0] }),
          transform: [{ translateX: t.interpolate({ inputRange: inR, outputRange: xs }) }, { translateY: t.interpolate({ inputRange: inR, outputRange: ys }) }] }}>
        {orbit.emoji}
      </Animated.Text>
    );
  }) : null;

  const egg = ART[id].egg;
  const eh = size * 0.5;
  const grow = motion?.grow;
  const art = stageArt(id, stage);
  const box = boxOf(art);
  const old = grow ? stageArt(id, grow[0]) : null;
  const oldBox = old ? boxOf(old) : null;
  const tiltDeg = tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] });
  const body = (
    <>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: size * 0.25, top: size * 0.92, width: size * 0.5, height: size * 0.08, borderRadius: size,
        backgroundColor: 'rgba(36,48,74,0.10)', opacity: n.air, transform: [{ scaleX: n.shadow }, { scaleY: n.shadow }] }} />
      {pet.gold ? (
        // a golden pet glows softly where it stands
        <View pointerEvents="none" style={{ position: 'absolute', left: box.left + box.w * 0.02, top: box.top + box.h * 0.2, width: box.w * 0.96, height: box.h * 0.8, borderRadius: size, backgroundColor: '#FFE27A', opacity: 0.18 }} />
      ) : null}
      {n.glow ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: size * 0.05, top: size * 0.05, width: size * 0.9, height: size * 0.9, borderRadius: size,
          backgroundColor: '#FFF6B0', opacity: n.glow, transform: [{ scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.25, 1] }) }] }} />
      ) : null}
      {it?.behind ? itemView : null}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size,
        transform: [{ scale: pop }, { translateX: n.x }, { translateY: n.y }, { rotate: n.r }, { rotate: tiltDeg }, { scaleX: n.sx }, { scaleY: n.sy }] }}>
        {!grow && outfit?.length ? <Clothes pet={id} look={stage} items={outfit} box={box} size={size} layer="back" /> : null}
        {old && oldBox && n.swap ? (
          <Animated.Image source={old.src} resizeMode="contain" style={{ position: 'absolute', left: oldBox.left, top: oldBox.top, width: oldBox.w, height: oldBox.h, opacity: Animated.subtract(1, n.swap) }} />
        ) : null}
        <Animated.Image testID={`pet-look-${stage}`} source={art.src} resizeMode="contain"
          style={{ position: 'absolute', left: box.left, top: box.top, width: box.w, height: box.h, opacity: n.swap ?? 1 }} />
        {pet.gold && !grow ? <View pointerEvents="none" style={{ position: 'absolute', left: box.left, top: box.top }}><GoldShine w={box.w} h={box.h} testID="gold-shine" /></View> : null}
        {!grow && outfit?.length ? <Clothes pet={id} look={stage} items={outfit} box={box} size={size} layer="front" /> : null}
      </Animated.View>
      {shell && stage === 0 && !grow ? (
        // just hatched: the bottom of its egg is still around its feet
        <View pointerEvents="none" testID="baby-shell" style={{ position: 'absolute', left: (size - (eh * egg.w) / egg.h) / 2, top: size - eh + size * 0.05 }}>
          <EggPart id={id} height={eh} part="bottom" />
        </View>
      ) : null}
      {it && !it.behind ? itemView : null}
      {orbitView}
      {n.flash ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: size * 0.05, width: size, height: size, borderRadius: size, backgroundColor: '#FFFFFF',
          opacity: n.flash, transform: [{ scale: t.interpolate({ inputRange: [0, 0.41, 0.56, 1], outputRange: [0.3, 0.3, 1.25, 1.25] }) }] }} />
      ) : null}
      <Sparks parts={parts} />
    </>
  );
  // only shown (a card, Home): no button of its own, so a tap reaches the button around it
  if (!tappable) return <View testID={testID} pointerEvents="none" style={{ width: size, height: size }}>{body}</View>;
  return (
    <Pressable onPress={onTap} testID={testID} accessibilityRole="button" accessibilityLabel={P.petName(pet.id)} style={{ width: size, height: size }}>
      {body}
    </Pressable>
  );
}
