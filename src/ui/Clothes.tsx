/* Clothes on a pet's look (content/outfits.ts), all drawn here in the pet's own colours (the same on every device) and
   placed by the look's landmarks (petGrown.ts, made by scripts/grow-pets.py). A hat sits down on the head, a pacifier
   on the mouth, a held thing has its grip in the paw that holds it (that bit of the picture is drawn again over it), a
   shirt follows the body's outline, and a swim ring or a skirt goes around the pet (its far half behind it). A thing
   put on floats down into place; one taken off flies away. Things worn on the back (a cape, wings, a backpack) are
   drawn behind the pet. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Image as SvgImage, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { OUTFIT_COLORS, outfitItem, type OutfitKind, type Slot } from '../engine/content/outfits';
import type { Stage } from '../engine/pets';
import { stageArt, type Art } from './petArt';
import { GROWN } from './petGrown';
import { useSettings } from './theme';

const native = Platform.OS !== 'web';
const INK = '#24304A';
const GOLD = '#FFC83D', GOLD_D = '#E3A21A', WOOD = '#C08A55', WOOD_D = '#8A5A33', BEAR = '#C68B59', BEAR_L = '#F1C9A5';
type Colors = [string, string];

/** A drawing: its viewBox (vw × vh), the anchor point that sits on the landmark (for a held thing: its grip), the
    picture in the pet's colours (`pet`: for things knitted for each pet), and for a thing around the pet the half behind
    it (`back`). */
interface Drawing { vw: number; vh: number; ax: number; ay: number; draw: (c: Colors, pet?: string) => ReactNode; back?: (c: Colors) => ReactNode }

const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ') + ' Z';
const heart = (cx: number, cy: number, r: number) =>
  `M${cx},${cy + r * 0.9} C${cx - r * 1.6},${cy - r * 0.1} ${cx - r * 0.7},${cy - r * 1.3} ${cx},${cy - r * 0.45} C${cx + r * 0.7},${cy - r * 1.3} ${cx + r * 1.6},${cy - r * 0.1} ${cx},${cy + r * 0.9} Z`;
const flower = (x: number, y: number, r: number, petal: string, key: string) => (
  <G key={key}>
    {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.62} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.62} r={r * 0.5} fill={petal} stroke={INK} strokeWidth={1.2} />)}
    <Circle cx={x} cy={y} r={r * 0.36} fill="#FFD54F" stroke={INK} strokeWidth={1.2} />
  </G>
);
const lenses = (c: Colors, shape: (cx: number) => ReactNode, frame: string) => (
  <G>
    <Path d="M10,16 L2,10 M90,16 L98,10" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    {shape(25)}{shape(75)}
    <Path d="M40,17 Q50,9 60,17" fill="none" stroke={frame} strokeWidth={5} strokeLinecap="round" />
  </G>
);
const glint = <Path d="M16,16 Q20,10 27,10 M66,16 Q70,10 77,10" fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={3} strokeLinecap="round" />;

/** A fluffy ball: a circle with `n` soft bumps. */
const fluff = (cx: number, cy: number, r: number, n = 11) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI, b = ((i + 0.5) / n) * 2 * Math.PI;
    const p = (ang: number, rr: number) => `${(cx + Math.cos(ang) * rr).toFixed(1)},${(cy + Math.sin(ang) * rr).toFixed(1)}`;
    return `${i ? '' : `M${p(a, r)} `}Q${p(b, r * 1.28)} ${p(((i + 1) / n) * 2 * Math.PI, r)}`;
  }).join(' ') + ' Z';

/** The babies' wool hats (owner, 5 Dec 2026), each knitted for its pet: the pattern round it, what sits on top (the
    dragon's spikes, the unicorn's horn, the whale's spout, the phoenix's flame, bear, fox or owl ears...), a stripe, ear
    flaps with tassels (the penguin, and the alpaca's Andean chullo), and the pompom's colour. */
interface Wool {
  motif: 'scales' | 'hearts' | 'snow' | 'leaves' | 'rainbow' | 'waves' | 'zigzag' | 'stars' | 'bubbles' | 'dots' | 'hex';
  top: 'pompom' | 'spikes' | 'horn' | 'spout' | 'flame' | 'star' | 'bearEars' | 'foxEars' | 'tufts';
  stripe?: boolean; flaps?: boolean; pom?: string;
}
const WOOL: Record<string, Wool> = {
  bobo: { motif: 'scales', top: 'spikes' },
  mimi: { motif: 'hearts', top: 'pompom', pom: '#FFFFFF' },
  pingo: { motif: 'snow', top: 'pompom', stripe: true, flaps: true, pom: '#FFFFFF' },
  fifi: { motif: 'leaves', top: 'foxEars' },
  luna: { motif: 'rainbow', top: 'horn' },
  splash: { motif: 'waves', top: 'spout' },
  sunny: { motif: 'zigzag', top: 'flame' },
  twinkle: { motif: 'stars', top: 'star' },
  bubbles: { motif: 'bubbles', top: 'pompom' },
  coco: { motif: 'dots', top: 'bearEars' },
  oliver: { motif: 'scales', top: 'tufts' },
  tiko: { motif: 'hex', top: 'pompom', stripe: true },
  fluffy: { motif: 'zigzag', top: 'pompom', flaps: true },
  // the golden pets
  goldie: { motif: 'stars', top: 'bearEars' },
  zohara: { motif: 'rainbow', top: 'horn' },
  paz: { motif: 'stars', top: 'spikes' },
};
/** Half the width of the hat's crown at height y (its sides are two curves meeting at the top, x = 55). */
const CROWN: [number, number][] = [[24, 0], [28, 18.7], [38, 31.7], [47, 36.9], [54, 39.2], [64, 40.8], [76, 41]];
const crownHalf = (y: number) => {
  const i = CROWN.findIndex(([cy]) => cy >= y);
  if (i <= 0) return i === 0 ? 0 : 41;
  const [y0, w0] = CROWN[i - 1], [y1, w1] = CROWN[i];
  return w0 + ((y - y0) / (y1 - y0)) * (w1 - w0);
};
/** A knitted band round the crown between heights y0 and y1. */
const band = (y0: number, y1: number) =>
  `M${55 - crownHalf(y0)},${y0} Q55,${y0 - 4} ${55 + crownHalf(y0)},${y0} L${55 + crownHalf(y1)},${y1} Q55,${y1 - 4} ${55 - crownHalf(y1)},${y1} Z`;
const inCrown = (x: number, y: number, room: number) => Math.abs(x - 55) <= crownHalf(y) - room;
/** A part drawn on the left side and again, mirrored, on the right. */
const pair = (part: ReactNode) => <G>{part}<G transform="translate(110 0) scale(-1 1)">{part}</G></G>;

function woolHat(m: string, a: string, w: Wool): ReactNode {
  const ink = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const };
  const pom = w.pom ?? a;
  // knit stitches: rows of little Vs over the crown, not under the pattern or the stripe
  const rows = w.stripe ? [33, 40, 64] : [33, 40, 58, 65];
  const stitches = rows.flatMap((y) => [27, 41, 55, 69, 83].filter((x) => inCrown(x, y, 7)).map((x) => `M${x - 4},${y} L${x},${y + 4} L${x + 4},${y}`)).join(' ');
  const spots: [number, number][] = [[33, 49], [55, 46], [77, 49]];
  const motif = (() => {
    switch (w.motif) {
      case 'scales': return <Path d={[44, 52].flatMap((y, r) => [25, 37, 49, 61, 73, 85].map((x) => x + r * 6).filter((x) => inCrown(x, y, 8)).map((x) => `M${x - 6},${y} A6,6 0 0,0 ${x + 6},${y}`)).join(' ')} fill="none" stroke={a} strokeWidth={3} strokeLinecap="round" />;
      case 'hearts': return spots.map(([x, y]) => <Path key={x} d={heart(x, y, 5.5)} fill={a} stroke={INK} strokeWidth={1.5} />);
      case 'snow': return spots.map(([x, y]) => <Path key={x} d={[0, 60, 120].map((deg) => { const r = (deg * Math.PI) / 180, dx = Math.cos(r) * 7, dy = Math.sin(r) * 7; return `M${x - dx},${y - dy} L${x + dx},${y + dy}`; }).join(' ')} stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />);
      case 'leaves': return spots.map(([x, y]) => <G key={x}><Path d={`M${x - 7},${y + 2} Q${x - 1},${y - 9} ${x + 7},${y - 2} Q${x + 1},${y + 9} ${x - 7},${y + 2} Z`} fill={a} stroke={INK} strokeWidth={1.5} /><Path d={`M${x - 5},${y + 1} L${x + 5},${y - 1}`} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.5} /></G>);
      case 'rainbow': return [['#FF8A80', 43], ['#FFD54F', 48], ['#81D4FA', 53]].map(([c, y]) => <Path key={c} d={band(y as number, (y as number) + 5)} fill={c as string} />);
      case 'waves': return <Path d="M18,50 q6,-7 12,0 t12,0 t12,0 t12,0 t12,0 t12,0" fill="none" stroke={a} strokeWidth={3.5} strokeLinecap="round" />;
      case 'zigzag': return <Path d="M17,52 L24,44 L31,52 L38,44 L45,52 L52,44 L59,52 L66,44 L73,52 L80,44 L87,52 L93,46" fill="none" stroke={a} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />;
      case 'stars': return spots.map(([x, y]) => <Path key={x} d={star(x, y, 6.5)} fill={a} stroke={INK} strokeWidth={1.2} />);
      case 'bubbles': return [[30, 50, 5], [44, 44, 3.5], [58, 49, 6], [74, 44, 4], [84, 52, 3.5]].map(([x, y, r]) => <G key={x}><Circle cx={x} cy={y} r={r} fill="#FFFFFF" fillOpacity={0.75} stroke={INK} strokeWidth={1.2} /><Circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#FFFFFF" /></G>);
      case 'dots': return [44, 53].flatMap((y, r) => [26, 37, 48, 59, 70, 81].map((x) => x + r * 5.5).filter((x) => inCrown(x, y, 6)).map((x) => <Circle key={`${x},${y}`} cx={x} cy={y} r={3.2} fill={a} />));
      case 'hex': return spots.map(([x, y]) => <Path key={x} d={Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${(x + Math.cos((i * Math.PI) / 3) * 6).toFixed(1)},${(y + Math.sin((i * Math.PI) / 3) * 6).toFixed(1)}`).join(' ') + ' Z'} fill="none" stroke={a} strokeWidth={2.6} strokeLinejoin="round" />);
    }
  })();
  // what sits on the top of the hat: behind the crown (its foot hidden), or in front (a pompom, a star)
  const ear = (d: string, inner: string) => pair(<G><Path d={d} fill={m} {...ink} /><Path d={inner} fill={a} /></G>);
  const behind = (() => {
    switch (w.top) {
      case 'spikes': return [[37, 31, 15], [55, 27, 20], [73, 31, 15]].map(([x, y, h]) => <Path key={x} d={`M${x - 9},${y} Q${x - 3},${y - h * 0.6} ${x},${y - h} Q${x + 3},${y - h * 0.6} ${x + 9},${y} Z`} fill={a} {...ink} />);
      case 'horn': return <G><Path d="M46,30 L55,1 L64,30 Z" fill={GOLD} {...ink} /><Path d="M48,23 L61,18 M50,15 L59,11" stroke={GOLD_D} strokeWidth={2.5} strokeLinecap="round" /></G>;
      case 'spout': return <G><Path d="M55,28 C53,18 47,12 39,12 C46,9 52,12 55,17 C58,12 64,9 71,12 C63,12 57,18 55,28 Z" fill="#81D4FA" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" /><Circle cx={37} cy={5} r={3} fill="#81D4FA" stroke={INK} strokeWidth={1.5} /><Circle cx={73} cy={5} r={3} fill="#81D4FA" stroke={INK} strokeWidth={1.5} /></G>;
      case 'flame': return <G><Path d="M55,30 C42,26 42,12 49,3 C49,11 53,13 55,8 C59,14 64,16 62,4 C71,13 70,26 55,30 Z" fill="#FF9800" {...ink} /><Path d="M55,27 C48,24 48,17 52,12 C53,17 56,18 58,15 C62,20 61,25 55,27 Z" fill="#FFE082" /></G>;
      case 'bearEars': return ear('M18,34 A13,13 0 1,1 42,26 Z', 'M23,31 A7,7 0 1,1 36,26 Z');
      case 'foxEars': return ear('M20,42 L19,7 Q33,13 46,28 Z', 'M25,34 L25,16 Q32,20 39,28 Z');
      case 'tufts': return ear('M26,38 L13,5 Q29,12 43,27 Z', 'M27,30 L20,14 Q29,18 36,26 Z');
      default: return null;
    }
  })();
  const front = w.top === 'pompom'
    ? <G><Path d={fluff(55, 17, 12)} fill={pom} {...ink} /><Path d="M49,12 Q52,9 56,10 M50,19 Q53,21 57,20" fill="none" stroke={INK} strokeOpacity={0.18} strokeWidth={2} strokeLinecap="round" /></G>
    : w.top === 'star' ? <G><Path d={star(55, 14, 14)} fill={a} {...ink} /><Path d="M51,9 L54,6" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" /></G> : null;
  // ear flaps with a tassel on a string (the alpaca's chullo: long ones)
  const tail = w.motif === 'zigzag' ? 116 : 112;
  return (
    <G>
      {w.flaps ? pair(<G>
        <Path d="M15,84 L15,100 Q15,108 25,108 Q35,108 35,100 L35,86 Z" fill={m} {...ink} />
        <Path d={`M25,108 L25,${tail}`} stroke={a} strokeWidth={3} strokeLinecap="round" />
        <Path d={fluff(25, tail + 3, 4, 7)} fill={pom} stroke={INK} strokeWidth={1.5} />
      </G>) : null}
      {behind}
      <Path d="M14,76 Q12,26 55,24 Q98,26 96,76 Z" fill={m} {...ink} />
      {w.stripe ? <Path d={band(56, 63)} fill={a} /> : null}
      <Path d={stitches} fill="none" stroke={INK} strokeOpacity={0.16} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {motif}
      <Path d="M24,50 Q25,38 37,31" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={4} strokeLinecap="round" />
      <Rect x={8} y={68} width={94} height={22} rx={11} fill={a === '#FFFFFF' || w.motif === 'rainbow' ? '#FFFFFF' : a} {...ink} />
      <Path d={Array.from({ length: 15 }, (_, i) => `M${15 + i * 5.7},72 L${15 + i * 5.7},86`).join(' ')} stroke={INK} strokeOpacity={0.16} strokeWidth={2.4} strokeLinecap="round" />
      {front}
    </G>
  );
}

const DRAW: Record<OutfitKind, Drawing> = {
  // ------------------------------------------------------------------ head (the anchor sits on the top of the head)
  woolhat: { vw: 110, vh: 124, ax: 55, ay: 88, draw: ([m, a], pet) => woolHat(m, a, WOOL[pet ?? ''] ?? WOOL.mimi) },
  beanie: { vw: 100, vh: 92, ax: 50, ay: 80, draw: ([m, a]) => (
    <G>
      <Path d="M10,78 Q10,24 50,22 Q90,24 90,78 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M30,30 L30,66 M50,24 L50,66 M70,30 L70,66" stroke={INK} strokeOpacity={0.18} strokeWidth={4} />
      <Rect x={6} y={62} width={88} height={20} rx={9} fill={a} stroke={INK} strokeWidth={3} />
      <Circle cx={50} cy={16} r={13} fill={a} stroke={INK} strokeWidth={3} />
    </G>
  ) },
  captain: { vw: 100, vh: 66, ax: 50, ay: 56, draw: ([m, a]) => (
    <G>
      <Path d="M4,30 Q50,2 96,30 L84,48 L16,48 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={16} y={40} width={68} height={12} fill={m === '#FFFFFF' ? '#1A237E' : m} stroke={INK} strokeWidth={2.5} />
      <Path d="M18,52 Q50,68 82,52 L80,50 Q50,58 20,50 Z" fill="#263238" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={50} cy={34} r={7} fill={a === '#FFFFFF' ? '#FFD54F' : a} stroke={INK} strokeWidth={2} />
    </G>
  ) },
  helmet: { vw: 100, vh: 80, ax: 50, ay: 68, draw: ([m, a]) => (
    <G>
      <Path d="M6,70 Q6,8 50,6 Q94,8 94,70 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M42,7 L58,7 L58,68 L42,68 Z" fill={a} stroke={INK} strokeWidth={2} />
      <Path d="M20,30 Q30,20 40,18" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
      <Rect x={2} y={62} width={96} height={12} rx={6} fill={INK} />
    </G>
  ) },
  pirate: { vw: 120, vh: 64, ax: 60, ay: 54, draw: ([, a]) => (
    <G>
      <Path d="M4,46 Q28,4 60,8 Q92,4 116,46 Q92,36 60,56 Q28,36 4,46 Z" fill="#2B2B33" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M18,42 Q60,24 102,42" fill="none" stroke={a} strokeWidth={4} />
      <Circle cx={60} cy={28} r={8} fill="#FFFFFF" />
      <Path d="M50,38 L70,46 M70,38 L50,46" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" />
    </G>
  ) },
  flowers: { vw: 120, vh: 44, ax: 60, ay: 34, draw: ([m, a]) => (
    <G>
      <Path d="M6,28 Q60,42 114,28" fill="none" stroke="#66BB6A" strokeWidth={5} strokeLinecap="round" />
      {[[14, 26, m], [37, 32, a], [60, 34, '#FFFFFF'], [83, 32, m], [106, 26, a]].map(([x, y, col], i) => flower(x as number, y as number, 11, col as string, 'f' + i))}
    </G>
  ) },
  beret: { vw: 100, vh: 52, ax: 50, ay: 44, draw: ([m, a]) => (
    <G>
      <Ellipse cx={46} cy={26} rx={44} ry={18} fill={m} stroke={INK} strokeWidth={3} />
      <Path d="M44,8 L48,2" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Path d="M14,40 Q50,52 86,40" fill="none" stroke={a} strokeWidth={6} strokeLinecap="round" />
    </G>
  ) },
  tiara: { vw: 100, vh: 46, ax: 50, ay: 40, draw: ([m, a]) => (
    <G>
      <Path d="M6,40 L14,18 L30,30 L50,4 L70,30 L86,18 L94,40 Z" fill="#FFD54F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={50} cy={22} r={6} fill={m} stroke={INK} strokeWidth={2} />
      <Circle cx={22} cy={30} r={4} fill={a} /><Circle cx={78} cy={30} r={4} fill={a} />
    </G>
  ) },
  tophat: { vw: 100, vh: 84, ax: 50, ay: 72, draw: ([m, a]) => (
    <G>
      <Path d="M24,70 L27,14 Q28,6 36,6 L64,6 Q72,6 73,14 L76,70 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={25.5} y={50} width={49} height={12} fill={a} stroke={INK} strokeWidth={2.5} />
      <Path d="M34,14 L32,44" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" />
      <Ellipse cx={50} cy={72} rx={47} ry={10} fill={m} stroke={INK} strokeWidth={3} />
    </G>
  ) },
  wizard: { vw: 100, vh: 110, ax: 50, ay: 98, draw: ([m, a]) => (
    <G>
      <Path d="M56,4 Q70,8 64,16 Q62,44 82,94 L18,94 Q40,44 56,4 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d={star(46, 56, 8)} fill={a} /><Path d={star(62, 76, 6)} fill={a} /><Path d={star(54, 34, 5)} fill={a} />
      <Ellipse cx={50} cy={96} rx={47} ry={9} fill={m} stroke={INK} strokeWidth={3} />
    </G>
  ) },
  chefhat: { vw: 100, vh: 92, ax: 50, ay: 82, draw: () => (
    <G>
      <Circle cx={28} cy={36} r={22} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Circle cx={72} cy={36} r={22} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Circle cx={50} cy={26} r={26} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Rect x={20} y={46} width={60} height={38} rx={4} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Path d="M36,56 L36,80 M50,56 L50,80 M64,56 L64,80" stroke={INK} strokeOpacity={0.2} strokeWidth={3} />
    </G>
  ) },
  // the visor looks the way the pets look (to the right)
  cap: { vw: 124, vh: 66, ax: 49, ay: 56, draw: ([m, a]) => (
    <G>
      <Path d="M80,50 Q104,47 121,56 Q119,65 100,65 L80,61 Z" fill={a === '#FFFFFF' ? m : a} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M8,58 Q6,8 49,6 Q92,8 90,58 Q49,48 8,58 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M49,7 L49,52 M28,14 Q22,34 26,55 M70,14 Q76,34 72,55" fill="none" stroke={INK} strokeOpacity={0.22} strokeWidth={2.5} />
      <Circle cx={49} cy={7} r={5} fill={a === '#FFFFFF' ? m : a} stroke={INK} strokeWidth={2} />
      <Path d="M20,26 Q28,14 40,12" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={4} strokeLinecap="round" />
    </G>
  ) },
  crown: { vw: 100, vh: 70, ax: 50, ay: 62, draw: ([m, a]) => (
    <G>
      <Path d="M10,56 L6,16 L30,36 L50,6 L70,36 L94,16 L90,56 Z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M22,32 L21,48 M50,18 L50,44" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
      <Rect x={8} y={50} width={84} height={16} rx={6} fill={GOLD_D} stroke={INK} strokeWidth={3} />
      <Circle cx={6} cy={14} r={5} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <Circle cx={50} cy={5} r={5} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <Circle cx={94} cy={14} r={5} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <Circle cx={29} cy={58} r={4.5} fill={m} stroke={INK} strokeWidth={1.5} />
      <Ellipse cx={50} cy={58} rx={6.5} ry={5} fill={a === '#FFFFFF' ? '#E53935' : a} stroke={INK} strokeWidth={1.5} />
      <Circle cx={71} cy={58} r={4.5} fill={m} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  strawhat: { vw: 140, vh: 62, ax: 70, ay: 47, draw: ([m, a]) => (
    <G>
      <Ellipse cx={70} cy={48} rx={66} ry={12} fill="#F2D27A" stroke={INK} strokeWidth={3} />
      <Path d="M16,48 Q70,58 124,48" fill="none" stroke="#C9A24A" strokeWidth={2} />
      <Path d="M40,48 Q38,10 70,8 Q102,10 100,48 Z" fill="#F2D27A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M52,18 Q70,24 88,18" fill="none" stroke="#C9A24A" strokeWidth={2} />
      <Path d="M40,35 Q70,43 100,35 L100,46 Q70,54 40,46 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      {flower(97, 40, 9, a === '#FFFFFF' ? '#FFD54F' : a, 'sf')}
    </G>
  ) },
  gradcap: { vw: 120, vh: 80, ax: 60, ay: 64, draw: () => (
    <G>
      <Path d="M30,40 L30,64 Q60,76 90,64 L90,40 Z" fill="#2B2F3A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M60,10 L116,30 L60,50 L4,30 Z" fill="#3A4050" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M28,24 L56,15" stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={4} strokeLinecap="round" />
      <Path d="M60,30 Q92,33 99,38 L99,62" fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
      <Path d="M95,60 L103,60 L105,75 L93,75 Z" fill={GOLD} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <Circle cx={60} cy={30} r={4} fill={GOLD} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  // the band on the top of the head, the ear cups (y 74) at the eyes' height
  headphones: { vw: 130, vh: 100, ax: 65, ay: 10, draw: ([m, a]) => (
    <G>
      <Path d="M16,70 Q12,8 65,8 Q118,8 114,70" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <Path d="M16,70 Q12,8 65,8 Q118,8 114,70" fill="none" stroke={m} strokeWidth={8} strokeLinecap="round" />
      <Rect x={2} y={54} width={26} height={40} rx={12} fill={m} stroke={INK} strokeWidth={3} />
      <Rect x={102} y={54} width={26} height={40} rx={12} fill={m} stroke={INK} strokeWidth={3} />
      <Rect x={20} y={60} width={10} height={28} rx={5} fill={a === '#FFFFFF' ? '#37474F' : a} stroke={INK} strokeWidth={2} />
      <Rect x={100} y={60} width={10} height={28} rx={5} fill={a === '#FFFFFF' ? '#37474F' : a} stroke={INK} strokeWidth={2} />
      <Path d="M32,22 Q46,13 62,12" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // ------------------------------------------------------------------ eyes (the anchor sits between the eyes)
  glasses: { vw: 100, vh: 40, ax: 50, ay: 20, draw: ([m]) => (
    <G>{lenses([m, m], (cx) => <Circle key={cx} cx={cx} cy={20} r={15} fill="#FFFFFF" fillOpacity={0.25} stroke={m} strokeWidth={5} />, m)}{glint}</G>
  ) },
  sunglasses: { vw: 100, vh: 40, ax: 50, ay: 20, draw: ([m]) => (
    <G>{lenses([m, m], (cx) => <Circle key={cx} cx={cx} cy={20} r={15} fill="#2B2F5E" fillOpacity={0.88} stroke={m} strokeWidth={5} />, m)}{glint}</G>
  ) },
  heartglasses: { vw: 100, vh: 40, ax: 50, ay: 20, draw: ([m, a]) => (
    <G>{lenses([m, a], (cx) => <Path key={cx} d={heart(cx, 20, 13)} fill={m} fillOpacity={0.85} stroke={a === '#FFFFFF' ? INK : a} strokeWidth={4} strokeLinejoin="round" />, m)}</G>
  ) },
  starglasses: { vw: 100, vh: 40, ax: 50, ay: 20, draw: ([m, a]) => (
    <G>{lenses([m, a], (cx) => <Path key={cx} d={star(cx, 21, 18)} fill={a === '#FFFFFF' ? '#FFD54F' : a} fillOpacity={0.9} stroke={m} strokeWidth={3.5} strokeLinejoin="round" />, m)}</G>
  ) },
  eyepatch: { vw: 100, vh: 40, ax: 50, ay: 20, draw: () => (
    <G>
      <Path d="M2,6 L98,30" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Ellipse cx={25} cy={20} rx={17} ry={14} fill="#26262E" stroke={INK} strokeWidth={2} />
    </G>
  ) },
  snowgoggles: { vw: 120, vh: 50, ax: 60, ay: 25, draw: ([m]) => (
    <G>
      <Path d="M2,24 L118,24" stroke={m} strokeWidth={9} strokeLinecap="round" />
      <Rect x={12} y={5} width={96} height={40} rx={19} fill="#2B2F3A" stroke={INK} strokeWidth={3} />
      <Rect x={18} y={10} width={84} height={30} rx={14} fill="#FF9F43" />
      <Path d="M18,25 L102,25 Q102,40 88,40 L32,40 Q18,40 18,25 Z" fill="#8E5BD8" fillOpacity={0.75} />
      <Path d="M51,45 Q60,33 69,45 Z" fill="#2B2F3A" />
      <Path d="M28,18 Q40,13 54,14" fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={4} strokeLinecap="round" />
    </G>
  ) },
  swimgoggles: { vw: 110, vh: 44, ax: 55, ay: 22, draw: ([m]) => (
    <G>
      <Path d="M2,20 L108,20" stroke={m} strokeWidth={5} strokeLinecap="round" />
      <Path d="M48,22 Q55,15 62,22" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Ellipse cx={30} cy={22} rx={15} ry={12} fill="#4FC3F7" fillOpacity={0.7} stroke={m} strokeWidth={5} />
      <Ellipse cx={80} cy={22} rx={15} ry={12} fill="#4FC3F7" fillOpacity={0.7} stroke={m} strokeWidth={5} />
      <Path d="M23,17 Q27,13 33,13 M73,17 Q77,13 83,13" fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // ------------------------------------------------------------------ mouth (the anchor is the middle of the mouth)
  pacifier: { vw: 64, vh: 56, ax: 32, ay: 22, draw: ([m, a]) => (
    <G>
      <Path d="M22,34 Q20,52 32,52 Q44,52 42,34" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <Path d="M22,34 Q20,52 32,52 Q44,52 42,34" fill="none" stroke={a === '#FFFFFF' ? GOLD : a} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M4,22 Q4,6 32,8 Q60,6 60,22 Q60,38 32,36 Q4,38 4,22 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={14} cy={22} r={3.5} fill="#FFFFFF" fillOpacity={0.85} />
      <Circle cx={50} cy={22} r={3.5} fill="#FFFFFF" fillOpacity={0.85} />
      <Circle cx={32} cy={22} r={9} fill={a === '#FFFFFF' ? GOLD : a} stroke={INK} strokeWidth={2.5} />
      <Path d="M12,14 Q20,10 28,11" fill="none" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // ------------------------------------------------------------------ neck (the anchor sits under the chin)
  bib: { vw: 100, vh: 80, ax: 50, ay: 8, draw: ([m, a]) => (
    <G>
      <Path d="M10,8 Q50,26 90,8 Q100,50 70,74 Q50,82 30,74 Q0,50 10,8 Z" fill="#FFFFFF" stroke={m} strokeWidth={5} strokeLinejoin="round" />
      <Path d={heart(50, 48, 11)} fill={a === '#FFFFFF' ? m : a} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  bowtie: { vw: 80, vh: 40, ax: 40, ay: 20, draw: ([m, a]) => (
    <G>
      <Path d="M40,20 L6,4 Q2,20 6,36 Z M40,20 L74,4 Q78,20 74,36 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={18} cy={14} r={2.5} fill="#FFFFFF" /><Circle cx={16} cy={26} r={2.5} fill="#FFFFFF" /><Circle cx={62} cy={14} r={2.5} fill="#FFFFFF" /><Circle cx={64} cy={26} r={2.5} fill="#FFFFFF" />
      <Rect x={32} y={12} width={16} height={16} rx={5} fill={a === '#FFFFFF' ? m : a} stroke={INK} strokeWidth={3} />
    </G>
  ) },
  tie: { vw: 40, vh: 110, ax: 20, ay: 2, draw: ([m]) => (
    <G>
      <Path d="M15,17 L25,17 L34,84 L20,107 L6,84 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M17,33 L27,43 M13,57 L29,73 M10,80 L22,92" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" />
      <Path d="M11,2 L29,2 L26,17 L14,17 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    </G>
  ) },
  // wrapped round the neck, its end hanging down on the side the pet looks to
  scarf: { vw: 120, vh: 96, ax: 60, ay: 14, draw: ([m, a]) => {
    const s = a === '#FFFFFF' ? '#FFFFFF' : a;
    return (
      <G>
        <Path d="M74,30 L68,82 L88,86 L92,32 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M70,58 L90,61 M69,70 L89,73" stroke={s} strokeWidth={5} />
        <Path d="M69,84 L67,93 M75,85 L74,95 M81,86 L81,95 M87,87 L88,95" stroke={m} strokeWidth={3} strokeLinecap="round" />
        <Path d="M6,8 Q60,30 114,8 Q117,21 112,30 Q60,50 8,30 Q3,21 6,8 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M10,18 Q60,40 110,18" fill="none" stroke={s} strokeWidth={5} />
        <Ellipse cx={82} cy={33} rx={11} ry={9} fill={m} stroke={INK} strokeWidth={3} />
      </G>
    );
  } },
  bandana: { vw: 100, vh: 64, ax: 50, ay: 6, draw: ([m]) => (
    <G>
      <Path d="M12,12 Q50,28 88,12 L50,60 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M4,4 Q50,22 96,4 L92,14 Q50,30 8,14 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={40} cy={30} r={3} fill="#FFFFFF" /><Circle cx={58} cy={32} r={3} fill="#FFFFFF" /><Circle cx={50} cy={44} r={3} fill="#FFFFFF" />
    </G>
  ) },
  pearls: { vw: 100, vh: 52, ax: 50, ay: 6, draw: ([m]) => (
    <G>
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10, x = 8 + 84 * t, y = 6 + 34 * Math.sin(Math.PI * t);
        return <Circle key={i} cx={x} cy={y} r={5} fill="#FFF8F0" stroke={INK} strokeWidth={1.5} />;
      })}
      <Path d="M50,42 Q42,50 50,51 Q58,50 50,42 Z" fill={m} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  lei: { vw: 110, vh: 60, ax: 55, ay: 6, draw: ([m, a]) => (
    <G>{Array.from({ length: 7 }, (_, i) => {
      const t = i / 6, x = 10 + 90 * t, y = 8 + 40 * Math.sin(Math.PI * t);
      return flower(x, y, 10, [m, a, '#FFFFFF'][i % 3], 'l' + i);
    })}</G>
  ) },
  medal: { vw: 60, vh: 100, ax: 30, ay: 4, draw: ([m, a]) => (
    <G>
      <Path d="M8,2 L22,2 L34,56 L24,58 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M52,2 L38,2 L26,56 L36,58 Z" fill={a === '#FFFFFF' ? '#E53935' : a} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={30} cy={74} r={22} fill={GOLD} stroke={INK} strokeWidth={3} />
      <Circle cx={30} cy={74} r={15} fill="none" stroke={GOLD_D} strokeWidth={3} />
      <Path d={star(30, 75, 10)} fill="#FFF3C4" stroke={GOLD_D} strokeWidth={1.5} strokeLinejoin="round" />
    </G>
  ) },
  // ------------------------------------------------------------------ body: shirts hang from under the chin, wider than
  // any body (the outline trims their sides); a skirt and a swim ring go around (their far half is drawn behind the pet)
  vest: { vw: 200, vh: 100, ax: 100, ay: 6, draw: ([m, a]) => (
    <G>
      <Path d="M90,6 L48,-6 Q14,-10 2,10 Q-4,50 6,88 Q46,102 100,104 L100,48 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M110,6 L152,-6 Q186,-10 198,10 Q204,50 194,88 Q154,102 100,104 L100,48 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M48,72 L76,72" stroke={INK} strokeOpacity={0.35} strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M86,12 L94,40 M114,12 L106,40" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />
      {[60, 74, 88].map((y) => <Circle key={y} cx={108} cy={y} r={3.5} fill={a === '#FFFFFF' ? GOLD : a} stroke={INK} strokeWidth={1.5} />)}
    </G>
  ) },
  hawaii: { vw: 200, vh: 100, ax: 100, ay: 6, draw: ([m, a]) => (
    <G>
      <Path d="M2,10 Q14,-10 48,-6 L84,2 L100,28 L116,2 L152,-6 Q186,-10 198,10 Q204,50 196,94 Q100,108 4,94 Q-4,50 2,10 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      {flower(30, 30, 9, a, 'h1')}{flower(62, 56, 8, '#FFFFFF', 'h2')}{flower(28, 78, 9, '#FFFFFF', 'h3')}{flower(82, 86, 7, a, 'h4')}
      {flower(140, 24, 8, '#FFFFFF', 'h5')}{flower(134, 66, 9, a, 'h6')}{flower(172, 44, 8, a, 'h7')}{flower(166, 86, 8, '#FFFFFF', 'h8')}
      <Path d="M100,28 L100,104" stroke={INK} strokeOpacity={0.3} strokeWidth={2} />
      {[46, 66, 86].map((y) => <Circle key={y} cx={104} cy={y} r={2.8} fill="#FFFFFF" stroke={INK} strokeWidth={1.2} />)}
      <Path d="M84,2 L100,28 L90,36 L72,8 Z M116,2 L100,28 L110,36 L128,8 Z" fill={a} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    </G>
  ) },
  tutu: { vw: 120, vh: 54, ax: 60, ay: 18,
    back: ([m]) => <Path d="M4,30 Q8,6 60,6 Q112,6 116,30 Q100,20 60,18 Q20,20 4,30 Z" fill={m} fillOpacity={0.8} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />,
    draw: ([m, a]) => (
      <G>
        <Path d="M10,14 Q60,28 110,14 L118,36 Q110,48 100,40 Q92,52 80,42 Q70,54 60,42 Q50,54 40,42 Q28,52 20,40 Q10,48 2,36 Z" fill={m} fillOpacity={0.95} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M24,30 L22,42 M42,32 L40,46 M60,33 L60,46 M78,32 L80,46 M96,30 L98,42" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" />
        <Path d="M10,12 Q60,26 110,12 L110,20 Q60,34 10,20 Z" fill={a === '#FFFFFF' ? GOLD : a} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      </G>
    ) },
  ring: { vw: 130, vh: 60, ax: 65, ay: 30,
    back: ([m]) => (
      <G>
        <Path d="M12,30 A53,19 0 0,1 118,30" fill="none" stroke={INK} strokeWidth={23} />
        <Path d="M12,30 A53,19 0 0,1 118,30" fill="none" stroke={m} strokeWidth={18} />
        <Path d="M12,30 A53,19 0 0,1 118,30" fill="none" stroke="#FFFFFF" strokeWidth={18} strokeDasharray="18 24" />
      </G>
    ),
    draw: ([m]) => (
      <G>
        <Path d="M12,30 A53,19 0 0,0 118,30" fill="none" stroke={INK} strokeWidth={23} />
        <Path d="M12,30 A53,19 0 0,0 118,30" fill="none" stroke={m} strokeWidth={18} />
        <Path d="M12,30 A53,19 0 0,0 118,30" fill="none" stroke="#FFFFFF" strokeWidth={18} strokeDasharray="18 24" strokeDashoffset={9} />
        <Path d="M30,46 Q48,53 66,53" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={4} strokeLinecap="round" />
      </G>
    ) },
  // a bib apron over the front, its ties round the waist
  apron: { vw: 200, vh: 100, ax: 100, ay: 6, draw: ([m, a]) => (
    <G>
      <Path d="M76,18 L66,-4 M124,18 L134,-4" stroke={m} strokeWidth={4} strokeLinecap="round" />
      <Path d="M-10,42 Q100,52 210,42 L210,50 Q100,60 -10,50 Z" fill={m} stroke={INK} strokeWidth={1.5} />
      <Path d="M74,14 Q100,10 126,14 L128,44 Q148,46 152,54 L148,94 Q146,104 136,104 L64,104 Q54,104 52,94 L48,54 Q52,46 72,44 Z" fill="#FFFFFF" stroke={m} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M50,50 Q100,58 150,50" fill="none" stroke={m} strokeWidth={3} />
      <Rect x={84} y={66} width={32} height={22} rx={5} fill="none" stroke={m} strokeWidth={3} />
      <Path d={heart(100, 28, 7)} fill={a} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  // ------------------------------------------------------------------ back (behind the pet)
  cape: { vw: 120, vh: 140, ax: 60, ay: 8, draw: ([m, a]) => (
    <G>
      <Path d="M38,6 Q60,16 82,6 L112,130 Q60,142 8,130 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M20,118 Q60,130 100,118" fill="none" stroke={a} strokeWidth={6} strokeLinecap="round" />
    </G>
  ) },
  wings: { vw: 160, vh: 100, ax: 80, ay: 50, draw: ([m]) => (
    <G>
      <Ellipse cx={42} cy={34} rx={38} ry={26} fill="#FFFFFF" fillOpacity={0.85} stroke={m} strokeWidth={3} transform="rotate(-20 42 34)" />
      <Ellipse cx={48} cy={72} rx={26} ry={18} fill="#FFFFFF" fillOpacity={0.85} stroke={m} strokeWidth={3} transform="rotate(20 48 72)" />
      <Ellipse cx={118} cy={34} rx={38} ry={26} fill="#FFFFFF" fillOpacity={0.85} stroke={m} strokeWidth={3} transform="rotate(20 118 34)" />
      <Ellipse cx={112} cy={72} rx={26} ry={18} fill="#FFFFFF" fillOpacity={0.85} stroke={m} strokeWidth={3} transform="rotate(-20 112 72)" />
    </G>
  ) },
  backpack: { vw: 80, vh: 96, ax: 40, ay: 44, draw: ([m, a]) => (
    <G>
      <Path d="M28,14 Q40,0 52,14" fill="none" stroke={INK} strokeWidth={5} />
      <Rect x={8} y={12} width={64} height={80} rx={18} fill={m} stroke={INK} strokeWidth={3} />
      <Path d="M8,42 Q40,54 72,42 L72,30 Q72,12 54,12 L26,12 Q8,12 8,30 Z" fill={a === '#FFFFFF' ? m : a} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={20} y={60} width={40} height={24} rx={8} fill={m} stroke={INK} strokeWidth={2.5} />
      <Circle cx={40} cy={48} r={4} fill={GOLD} stroke={INK} strokeWidth={1.5} />
    </G>
  ) },
  // ------------------------------------------------------------------ feet (the anchor is the middle of the sole)
  sneakers: { vw: 64, vh: 34, ax: 32, ay: 32, draw: ([m, a]) => (
    <G>
      <Path d="M5,24 Q4,10 18,9 L30,9 Q36,15 46,16 Q60,18 60,26 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M3,24 L61,24 Q62,32 54,32 L9,32 Q2,32 3,24 Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M22,12 L28,18 M28,10 L34,16" stroke={a === '#FFFFFF' ? '#FFFFFF' : a} strokeWidth={2.5} strokeLinecap="round" />
    </G>
  ) },
  boots: { vw: 60, vh: 56, ax: 30, ay: 54, draw: ([m, a]) => (
    <G>
      <Path d="M12,6 L38,6 L40,36 Q56,38 57,48 L57,52 L5,52 L8,36 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={9} y={4} width={32} height={8} rx={3} fill={a === '#FFFFFF' ? '#FFD54F' : a} stroke={INK} strokeWidth={2} />
      <Rect x={4} y={48} width={54} height={6} rx={3} fill={INK} />
    </G>
  ) },
  shoes: { vw: 64, vh: 30, ax: 32, ay: 28, draw: ([m]) => (
    <G>
      <Path d="M4,22 Q4,10 20,9 L34,9 Q42,13 52,15 Q62,17 62,24 L62,26 L4,26 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M14,13 Q20,11 28,12" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
      <Rect x={3} y={24} width={60} height={5} rx={2.5} fill={INK} />
    </G>
  ) },
  flippers: { vw: 70, vh: 36, ax: 35, ay: 32, draw: ([m]) => (
    <G>
      <Path d="M6,28 Q4,14 18,12 L40,10 Q60,2 68,14 Q70,30 60,32 L10,32 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M36,14 L40,30 M48,12 L52,30 M58,12 L62,28" stroke={INK} strokeOpacity={0.35} strokeWidth={2.5} />
    </G>
  ) },
  flipflops: { vw: 64, vh: 24, ax: 32, ay: 22, draw: ([m, a]) => (
    <G>
      <Ellipse cx={32} cy={18} rx={29} ry={5.5} fill={a === '#FFFFFF' ? '#FFD54F' : a} stroke={INK} strokeWidth={2.5} />
      <Path d="M44,15 L30,4 L18,15" fill="none" stroke={m} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  ) },
  skates: { vw: 60, vh: 56, ax: 30, ay: 54, draw: ([m]) => (
    <G>
      <Path d="M12,4 L36,4 L38,30 Q56,32 56,40 L56,44 L8,44 L10,30 Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M16,12 L32,12 M16,20 L32,20" stroke={m} strokeWidth={3} />
      <Path d="M16,44 L16,50 M48,44 L48,50" stroke="#9E9E9E" strokeWidth={3} />
      <Path d="M4,50 L58,50 Q60,54 56,54 L6,54" fill="none" stroke="#9E9E9E" strokeWidth={3.5} strokeLinecap="round" />
    </G>
  ) },
  // ------------------------------------------------------------------ hand (the anchor is the grip, in the paw; drawn
  // upright, for the right paw)
  rattle: { vw: 40, vh: 72, ax: 20, ay: 50, draw: ([m, a]) => (
    <G>
      <Rect x={16} y={30} width={8} height={32} rx={4} fill={a === '#FFFFFF' ? '#FFD54F' : a} stroke={INK} strokeWidth={2} />
      <Circle cx={20} cy={64} r={6} fill="none" stroke={INK} strokeWidth={3} />
      <Circle cx={20} cy={18} r={16} fill={m} stroke={INK} strokeWidth={3} />
      <Circle cx={14} cy={14} r={3} fill="#FFFFFF" /><Circle cx={25} cy={20} r={3} fill="#FFFFFF" /><Circle cx={18} cy={25} r={2.5} fill="#FFFFFF" />
    </G>
  ) },
  bottle: { vw: 44, vh: 100, ax: 22, ay: 66, draw: ([m]) => (
    <G>
      <Path d="M15,20 Q14,4 22,4 Q30,4 29,20 Z" fill="#F5C48A" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={8} y={30} width={28} height={66} rx={11} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Path d="M10.5,58 L33.5,58 L33.5,84 Q33.5,93.5 24,93.5 L20,93.5 Q10.5,93.5 10.5,84 Z" fill="#FFF1D0" />
      <Path d="M26,44 L33,44 M26,56 L33,56 M26,68 L33,68" stroke="#90A4AE" strokeWidth={2} strokeLinecap="round" />
      <Rect x={5} y={18} width={34} height={13} rx={5} fill={m} stroke={INK} strokeWidth={2.5} />
    </G>
  ) },
  teddy: { vw: 76, vh: 86, ax: 38, ay: 62, draw: ([m]) => (
    <G>
      <Ellipse cx={38} cy={62} rx={21} ry={19} fill={BEAR} stroke={INK} strokeWidth={3} />
      <Ellipse cx={38} cy={65} rx={11} ry={10} fill={BEAR_L} />
      <Ellipse cx={16} cy={58} rx={7} ry={11} fill={BEAR} stroke={INK} strokeWidth={2.5} transform="rotate(25 16 58)" />
      <Ellipse cx={60} cy={58} rx={7} ry={11} fill={BEAR} stroke={INK} strokeWidth={2.5} transform="rotate(-25 60 58)" />
      <Ellipse cx={25} cy={80} rx={10} ry={6} fill={BEAR} stroke={INK} strokeWidth={2.5} />
      <Ellipse cx={51} cy={80} rx={10} ry={6} fill={BEAR} stroke={INK} strokeWidth={2.5} />
      <Circle cx={20} cy={13} r={9} fill={BEAR} stroke={INK} strokeWidth={2.5} /><Circle cx={20} cy={13} r={4} fill={BEAR_L} />
      <Circle cx={56} cy={13} r={9} fill={BEAR} stroke={INK} strokeWidth={2.5} /><Circle cx={56} cy={13} r={4} fill={BEAR_L} />
      <Circle cx={38} cy={28} r={19} fill={BEAR} stroke={INK} strokeWidth={3} />
      <Ellipse cx={38} cy={35} rx={9} ry={7} fill={BEAR_L} />
      <Ellipse cx={38} cy={32} rx={3.5} ry={2.6} fill={INK} />
      <Circle cx={31} cy={24} r={2.6} fill={INK} /><Circle cx={45} cy={24} r={2.6} fill={INK} />
      <Path d="M34,38 Q38,41 42,38" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M38,47 L28,41 L28,53 Z M38,47 L48,41 L48,53 Z" fill={m} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={38} cy={47} r={3.5} fill={m} stroke={INK} strokeWidth={2} />
    </G>
  ) },
  duck: { vw: 88, vh: 70, ax: 40, ay: 60, draw: () => (
    <G>
      <Path d="M6,36 Q2,64 40,66 Q76,66 80,44 Q80,34 68,36 Q60,42 50,40 Q36,38 26,34 Q12,30 6,36 Z" fill="#FFD54F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={58} cy={24} r={17} fill="#FFD54F" stroke={INK} strokeWidth={3} />
      <Path d="M72,24 Q86,22 86,30 Q82,36 70,32 Z" fill="#FF8A3D" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={62} cy={20} r={3.2} fill={INK} /><Circle cx={63} cy={19} r={1.1} fill="#FFFFFF" />
      <Circle cx={55} cy={30} r={3} fill="#FF8A80" fillOpacity={0.7} />
      <Path d="M24,46 Q36,38 50,48 Q38,56 24,46 Z" fill="#FFC107" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M48,14 Q54,9 60,9" fill="none" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // on a string: the balloon floats up and sways
  balloon: { vw: 64, vh: 160, ax: 32, ay: 156, draw: ([m]) => (
    <G>
      <Path d="M32,70 Q24,92 34,110 Q44,130 32,156" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <Path d="M27,72 L37,72 L32,64 Z" fill={m} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M32,4 C52,4 62,22 60,38 C58,54 44,66 32,66 C20,66 6,54 4,38 C2,22 12,4 32,4 Z" fill={m} stroke={INK} strokeWidth={3} />
      <Path d="M15,24 Q18,13 29,11" fill="none" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" />
    </G>
  ) },
  ball: { vw: 60, vh: 60, ax: 30, ay: 54, draw: () => (
    <G>
      <Circle cx={30} cy={30} r={27} fill="#FFFFFF" />
      <Path d="M30,19 L40,26.5 L36.5,38 L23.5,38 L20,26.5 Z" fill={INK} />
      <Path d="M30,19 L30,6 M40,26.5 L53,22 M36.5,38 L44,50 M23.5,38 L16,50 M20,26.5 L7,22" stroke={INK} strokeWidth={2} />
      <Path d="M24,4 L36,4 L33,9 L27,9 Z M52,14 L57,25 L52,27 L50,20 Z M8,14 L3,25 L8,27 L10,20 Z M40,53 L47,48 L50,54 L44,57 Z M20,53 L13,48 L10,54 L16,57 Z" fill={INK} />
      <Path d="M48,12 A27,27 0 0,1 30,57 A24,24 0 0,0 48,12 Z" fill="#CFD8DC" fillOpacity={0.45} />
      <Circle cx={30} cy={30} r={27} fill="none" stroke={INK} strokeWidth={3} />
    </G>
  ) },
  beachball: { vw: 60, vh: 60, ax: 30, ay: 54, draw: ([m, a]) => (
    <G>
      <Circle cx={30} cy={30} r={27} fill="#FFFFFF" />
      <Path d="M30,3 Q12,30 30,57 A27,27 0 0,1 30,3 Z" fill={m} />
      <Path d="M30,3 Q48,30 30,57 A27,27 0 0,0 30,3 Z" fill={a === '#FFFFFF' ? '#FFD54F' : a} />
      <Circle cx={30} cy={30} r={27} fill="none" stroke={INK} strokeWidth={3} />
      <Ellipse cx={30} cy={8} rx={5} ry={3} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
      <Path d="M11,20 Q15,11 23,8" fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // flying high on its string
  kite: { vw: 100, vh: 190, ax: 14, ay: 186, draw: ([m, a]) => {
    const t = a === '#FFFFFF' ? '#FFD54F' : a;
    return (
      <G>
        <Path d="M60,76 Q44,120 34,148 Q26,170 14,186" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M60,76 Q70,96 62,112 Q54,128 64,146" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <Path d="M67,94 L59,88 L59,100 Z M67,94 L75,88 L75,100 Z M58,122 L50,116 L50,128 Z M58,122 L66,116 L66,128 Z M64,144 L56,138 L56,150 Z M64,144 L72,138 L72,150 Z" fill={t} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        <Path d="M60,4 L94,40 L60,76 L26,40 Z" fill={m} />
        <Path d="M60,4 L94,40 L60,40 Z M60,40 L60,76 L26,40 Z" fill={t} />
        <Path d="M60,4 L60,76 M26,40 L94,40" stroke={INK} strokeWidth={2} />
        <Path d="M60,4 L94,40 L60,76 L26,40 Z" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      </G>
    );
  } },
  wand: { vw: 48, vh: 120, ax: 24, ay: 98, draw: ([m, a]) => (
    <G>
      <Path d="M20.5,40 L27.5,40 L27,113 Q24,118 21,113 Z" fill="#4A3B7A" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M21,54 L27,50 M21,66 L27,62 M21,78 L27,74" stroke={a === '#FFFFFF' ? GOLD : a} strokeWidth={2.5} />
      <Path d={star(24, 24, 21)} fill="#FFD54F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M17,20 Q20,14 25,13" fill="none" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" />
      <Path d="M42,2 L43.5,6 L47.5,7.5 L43.5,9 L42,13 L40.5,9 L36.5,7.5 L40.5,6 Z M6,36 L7,39 L10,40 L7,41 L6,44 L5,41 L2,40 L5,39 Z" fill="#FFFFFF" stroke={m} strokeWidth={1.2} />
    </G>
  ) },
  book: { vw: 110, vh: 78, ax: 55, ay: 72, draw: ([m]) => (
    <G>
      <Path d="M3,14 L55,22 L107,14 L107,68 L55,76 L3,68 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M8,9 Q32,3 55,16 L55,70 Q32,58 8,64 Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M102,9 Q78,3 55,16 L55,70 Q78,58 102,64 Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M15,20 Q30,16 47,24 M15,30 Q30,26 47,34 M15,40 Q30,36 47,44 M15,50 Q28,46 40,51 M63,24 Q80,16 95,20 M63,34 Q80,26 95,30 M63,44 Q80,36 95,40 M70,51 Q82,46 95,50" fill="none" stroke="#B0BEC5" strokeWidth={2.5} strokeLinecap="round" />
    </G>
  ) },
  // held by the neck
  guitar: { vw: 64, vh: 150, ax: 32, ay: 58, draw: ([m]) => (
    <G>
      <Rect x={27} y={14} width={10} height={70} fill={WOOD_D} stroke={INK} strokeWidth={2} />
      <Path d="M27,30 L37,30 M27,44 L37,44 M27,58 L37,58 M27,70 L37,70" stroke="#E0E0E0" strokeWidth={1.5} />
      <Path d="M24,2 L40,2 L41,18 L23,18 Z" fill={WOOD_D} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M23,7 L19,7 M23,13 L19,13 M41,7 L45,7 M41,13 L45,13" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <Path d="M32,78 C14,78 10,94 16,104 C6,112 4,140 32,146 C60,140 58,112 48,104 C54,94 50,78 32,78 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={32} cy={110} r={8} fill="#3E2A1E" stroke={INK} strokeWidth={2} />
      <Rect x={24} y={126} width={16} height={5} rx={2} fill={WOOD_D} />
      <Path d="M30,16 L30,128 M32,16 L32,128 M34,16 L34,128" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.8} />
      <Path d="M16,96 Q14,108 20,120" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // held from behind (no paw over it)
  shield: { vw: 84, vh: 100, ax: 42, ay: 50, draw: ([m, a]) => (
    <G>
      <Path d="M42,4 L80,16 Q80,64 42,96 Q4,64 4,16 Z" fill={m} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M42,13 L71,22 Q71,60 42,85 Q13,60 13,22 Z" fill="none" stroke={a === '#FFFFFF' ? GOLD : a} strokeWidth={4} strokeLinejoin="round" />
      <Path d={star(42, 46, 16)} fill={a === '#FFFFFF' ? GOLD : a} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M15,24 Q17,40 23,52" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={4} strokeLinecap="round" />
    </G>
  ) },
  umbrella: { vw: 110, vh: 132, ax: 55, ay: 100, draw: ([m, a]) => {
    const t = a === '#FFFFFF' ? '#FFFFFF' : a;
    return (
      <G>
        <Path d="M55,54 L55,114 Q55,126 45,126 Q37,126 37,118" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <Path d="M55,54 L55,114 Q55,126 45,126 Q37,126 37,118" fill="none" stroke={WOOD} strokeWidth={3.5} strokeLinecap="round" />
        <Path d="M6,54 Q8,10 55,6 Q102,10 104,54 Q92,46 80,54 Q68,46 55,54 Q42,46 30,54 Q18,46 6,54 Z" fill={m} />
        <Path d="M55,6 Q38,22 30,54 Q42,46 55,54 Z M55,6 Q72,22 80,54 Q92,46 104,54 Q102,10 55,6 Z" fill={t} />
        <Path d="M55,6 Q38,22 30,54 M55,6 L55,54 M55,6 Q72,22 80,54" fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={2} />
        <Path d="M6,54 Q8,10 55,6 Q102,10 104,54 Q92,46 80,54 Q68,46 55,54 Q42,46 30,54 Q18,46 6,54 Z" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M55,6 L55,0" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </G>
    );
  } },
  honey: { vw: 76, vh: 74, ax: 38, ay: 66, draw: () => (
    <G>
      <Path d="M50,20 L64,2" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M50,20 L64,2" stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
      <Path d="M14,26 Q2,42 9,58 Q17,72 38,72 Q59,72 67,58 Q74,42 62,26 Z" fill="#F0A43A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={9} y={17} width={58} height={12} rx={6} fill="#F0A43A" stroke={INK} strokeWidth={3} />
      <Path d="M13,28 L63,28 L63,32 Q59,42 55,32 Q51,46 45,32 Q40,38 35,32 Q29,44 24,32 Q19,40 13,32 Z" fill="#FFCE3C" />
      <Ellipse cx={38} cy={52} rx={15} ry={10} fill="#FFF3D6" stroke={INK} strokeWidth={2} />
      <Path d="M31,52 L45,52" stroke="#F0A43A" strokeWidth={3} strokeLinecap="round" />
      <Path d="M16,40 Q14,50 18,58" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // on a plate, held from below
  cake: { vw: 84, vh: 90, ax: 42, ay: 84, draw: ([m, a]) => (
    <G>
      <Ellipse cx={42} cy={82} rx={39} ry={6.5} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
      <Path d="M14,46 L14,74 Q42,84 70,74 L70,46 Z" fill="#F8D9AC" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M14,65 Q42,73 70,65" fill="none" stroke="#FFFFFF" strokeWidth={4} />
      <Path d="M14,46 Q14,58 20,58 Q24,50 28,60 Q34,52 38,62 Q44,52 50,60 Q56,52 60,58 Q66,50 70,46 Q42,36 14,46 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Ellipse cx={42} cy={45} rx={28} ry={8} fill={m} stroke={INK} strokeWidth={2.5} />
      <Rect x={38} y={20} width={8} height={24} rx={2} fill={a === '#FFFFFF' ? '#90CAF9' : a} stroke={INK} strokeWidth={2} />
      <Path d="M42,4 Q51,14 42,20 Q33,14 42,4 Z" fill="#FFB300" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <Circle cx={26} cy={44} r={3.5} fill="#E53935" /><Circle cx={58} cy={44} r={3.5} fill="#E53935" />
    </G>
  ) },
  lollipop: { vw: 56, vh: 122, ax: 28, ay: 100, draw: ([m, a]) => (
    <G>
      <Rect x={25} y={44} width={6} height={74} rx={3} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <Circle cx={28} cy={26} r={24} fill={m} stroke={INK} strokeWidth={3} />
      <Path d="M25,26 a3,3 0 1,1 6,0 a6.5,6.5 0 1,1 -13,0 a10.5,10.5 0 1,1 21,0 a14.5,14.5 0 1,1 -29,0 a18.5,18.5 0 1,1 37,0" fill="none" stroke={a === '#FFFFFF' ? '#FFFFFF' : a} strokeWidth={4} strokeLinecap="round" />
      <Path d="M12,16 Q16,8 24,6" fill="none" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  // held by its rolled end
  map: { vw: 112, vh: 82, ax: 10, ay: 62, draw: () => (
    <G>
      <Path d="M12,10 L100,6 L100,72 L12,76 Z" fill="#F6E3B4" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M30,30 Q40,20 52,28 Q58,40 46,46 Q32,48 30,30 Z" fill="#A5D6A7" stroke="#7CB342" strokeWidth={1.5} />
      <Path d="M30,62 Q44,40 60,52 Q74,62 82,30" fill="none" stroke="#C0392B" strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" />
      <Path d="M77,18 L89,30 M89,18 L77,30" stroke="#C0392B" strokeWidth={4} strokeLinecap="round" />
      <Rect x={2} y={6} width={16} height={74} rx={8} fill="#E9CB86" stroke={INK} strokeWidth={2.5} />
      <Rect x={94} y={2} width={16} height={74} rx={8} fill="#E9CB86" stroke={INK} strokeWidth={2.5} />
    </G>
  ) },
  magnifier: { vw: 64, vh: 122, ax: 32, ay: 100, draw: () => (
    <G>
      <Path d="M27,56 L37,56 L36.5,114 Q32,121 27.5,114 Z" fill={WOOD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={26} y={52} width={12} height={8} rx={2} fill="#90A4AE" stroke={INK} strokeWidth={2} />
      <Circle cx={32} cy={30} r={25} fill="#CDEBFF" fillOpacity={0.55} />
      <Circle cx={32} cy={30} r={25} fill="none" stroke={INK} strokeWidth={9} />
      <Circle cx={32} cy={30} r={25} fill="none" stroke="#5C6B7A" strokeWidth={5.5} />
      <Path d="M18,24 Q22,14 32,12" fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={4} strokeLinecap="round" />
    </G>
  ) },
  spyglass: { vw: 44, vh: 128, ax: 22, ay: 96, draw: ([m]) => (
    <G>
      <Path d="M14,100 L30,100 L28,124 L16,124 Z" fill="#5D4037" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M11,60 L33,60 L31,98 L13,98 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={10} y={94} width={24} height={8} rx={2} fill={GOLD} stroke={INK} strokeWidth={2} />
      <Path d="M8,14 L36,14 L34,58 L10,58 Z" fill={m} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={7} y={54} width={30} height={9} rx={2} fill={GOLD} stroke={INK} strokeWidth={2} />
      <Rect x={5} y={4} width={34} height={13} rx={3} fill={GOLD} stroke={INK} strokeWidth={2.5} />
      <Path d="M14,20 L13,52 M15,66 L15,92" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  trumpet: { vw: 132, vh: 60, ax: 56, ay: 50, draw: () => (
    <G>
      <Path d="M32,28 Q30,48 48,48 L76,48 Q86,48 86,38" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <Path d="M32,28 Q30,48 48,48 L76,48 Q86,48 86,38" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
      <Path d="M8,28 L88,28" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <Path d="M8,28 L88,28" stroke={GOLD} strokeWidth={7} strokeLinecap="round" />
      <Path d="M86,18 Q106,18 128,4 L128,52 Q106,38 86,38 Z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Ellipse cx={128} cy={28} rx={5} ry={24} fill={GOLD_D} stroke={INK} strokeWidth={2.5} />
      {[44, 56, 68].map((x) => (
        <G key={x}>
          <Rect x={x} y={12} width={8} height={18} rx={2} fill={GOLD} stroke={INK} strokeWidth={2} />
          <Rect x={x - 2} y={7} width={12} height={6} rx={2} fill={GOLD_D} stroke={INK} strokeWidth={1.5} />
        </G>
      ))}
      <Path d="M2,22 L9,25 L9,31 L2,34 Z" fill={GOLD_D} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M92,22 Q108,20 120,12" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  violin: { vw: 56, vh: 140, ax: 28, ay: 122, draw: () => (
    <G>
      <Circle cx={28} cy={9} r={6.5} fill={WOOD_D} stroke={INK} strokeWidth={2} />
      <Rect x={24} y={14} width={8} height={52} rx={2} fill="#3E2A1E" stroke={INK} strokeWidth={2} />
      <Path d="M28,58 C12,58 8,72 14,82 C6,88 6,104 10,112 C14,128 22,134 28,134 C34,134 42,128 46,112 C50,104 50,88 42,82 C48,72 44,58 28,58 Z" fill="#C8692C" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M20,90 Q16,98 20,106 M36,90 Q40,98 36,106" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <Rect x={22} y={100} width={12} height={4} rx={1} fill={WOOD} stroke={INK} strokeWidth={1} />
      <Path d="M24,112 L32,112 L30,128 L26,128 Z" fill="#3E2A1E" />
      <Path d="M26.5,14 L26.5,112 M29.5,14 L29.5,112" stroke="#E0E0E0" strokeWidth={0.8} />
      <Path d="M14,70 Q12,80 16,88" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  mic: { vw: 44, vh: 110, ax: 22, ay: 80, draw: ([m]) => (
    <G>
      <Path d="M14,40 L30,40 L26.5,103 Q22,110 17.5,103 Z" fill="#37474F" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={11} y={34} width={22} height={9} rx={3} fill={m} stroke={INK} strokeWidth={2} />
      <Circle cx={22} cy={20} r={18} fill="#B0BEC5" stroke={INK} strokeWidth={3} />
      {[12, 17, 22, 27, 32].flatMap((x) => [10, 15, 20, 25, 30].filter((y) => (x - 22) ** 2 + (y - 20) ** 2 < 170).map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.4} fill="#78909C" />))}
      <Path d="M10,14 Q14,6 22,5" fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  brush: { vw: 32, vh: 120, ax: 16, ay: 94, draw: ([m]) => (
    <G>
      <Path d="M12,52 L20,52 L19.5,114 Q16,120 12.5,114 Z" fill={WOOD} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Rect x={10} y={38} width={12} height={16} rx={2} fill="#B0BEC5" stroke={INK} strokeWidth={2} />
      <Path d="M10.5,40 Q8,20 16,3 Q24,20 21.5,40 Z" fill="#6D4C41" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M11.5,22 Q12,12 16,4 Q20,12 20.5,22 Q16,27 11.5,22 Z" fill={m} />
    </G>
  ) },
  // held by its stem
  trophy: { vw: 80, vh: 96, ax: 40, ay: 64, draw: () => (
    <G>
      <Path d="M18,14 Q4,14 6,26 Q8,38 22,38 M62,14 Q76,14 74,26 Q72,38 58,38" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <Path d="M18,14 Q4,14 6,26 Q8,38 22,38 M62,14 Q76,14 74,26 Q72,38 58,38" fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
      <Path d="M17,6 L63,6 L61,34 Q58,52 40,56 Q22,52 19,34 Z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M35,55 L45,55 L47,70 L33,70 Z" fill={GOLD_D} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={22} y={70} width={36} height={10} rx={2} fill={GOLD} stroke={INK} strokeWidth={2.5} />
      <Rect x={18} y={80} width={44} height={13} rx={2} fill="#6D4C41" stroke={INK} strokeWidth={2.5} />
      <Path d={star(40, 28, 9)} fill="#FFF3C4" />
      <Path d="M24,12 Q24,30 30,40" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
    </G>
  ) },
  hockey: { vw: 72, vh: 152, ax: 40, ay: 30, draw: ([m]) => (
    <G>
      <Path d="M38,2 L47,4 L31,124 L22,122 Z" fill={WOOD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M38,2 L47,4 L44,26 L35,24 Z" fill={m} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M22,121 L31,123 Q34,136 68,138 L68,148 Q24,152 17,134 Z" fill="#263238" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M31,135 L35,143 M41,138 L44,146 M51,140 L53,147" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} />
    </G>
  ) },
  fishing: { vw: 130, vh: 150, ax: 16, ay: 138, draw: () => (
    <G>
      <Path d="M120,6 Q128,60 112,93" fill="none" stroke={INK} strokeWidth={1.5} />
      <Path d="M12,144 L120,6" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />
      <Path d="M12,144 L120,6" stroke="#6D4C41" strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M8,148 L24,128" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <Path d="M8,148 L24,128" stroke={WOOD} strokeWidth={7} strokeLinecap="round" />
      <Circle cx={31} cy={127} r={7} fill="#B0BEC5" stroke={INK} strokeWidth={2} />
      <Circle cx={112} cy={100} r={7} fill="#FFFFFF" />
      <Path d="M105,100 A7,7 0 0,1 119,100 Z" fill="#E53935" />
      <Circle cx={112} cy={100} r={7} fill="none" stroke={INK} strokeWidth={2} />
    </G>
  ) },
};

/** How big each thing is, against its place's measure: head width (head, mouth, neck and held things), eye span, body
    width or foot width. */
const SIZE: Record<OutfitKind, number> = {
  woolhat: 1.08, beanie: 0.95, captain: 0.9, helmet: 1.04, pirate: 1.05, flowers: 0.95, beret: 0.85, tiara: 0.55,
  tophat: 0.7, wizard: 0.8, chefhat: 0.78, cap: 1.0, crown: 0.62, strawhat: 1.25, gradcap: 0.95, headphones: 1.2,
  glasses: 2, sunglasses: 2, heartglasses: 2, starglasses: 2, eyepatch: 2, snowgoggles: 2, swimgoggles: 2.2,
  pacifier: 0.36,
  bib: 0.62, bowtie: 0.36, tie: 0.22, scarf: 0.85, bandana: 0.62, pearls: 0.6, lei: 0.85, medal: 0.3,
  vest: 1.6, hawaii: 1.7, apron: 2.2, tutu: 1.45, ring: 1.45,
  cape: 1.7, wings: 2.3, backpack: 0.8,
  sneakers: 1.4, boots: 1.35, shoes: 1.3, flippers: 1.8, flipflops: 1.4, skates: 1.4,
  rattle: 0.3, bottle: 0.32, teddy: 0.55, duck: 0.5, balloon: 0.42, ball: 0.42, beachball: 0.48, kite: 0.6, wand: 0.36, book: 0.6,
  guitar: 0.55, shield: 0.6, umbrella: 0.85, honey: 0.48, cake: 0.55, lollipop: 0.36, map: 0.6, magnifier: 0.42, spyglass: 0.32,
  trumpet: 0.8, violin: 0.42, mic: 0.3, brush: 0.26, trophy: 0.5, hockey: 0.6, fishing: 0.95,
};
/** How far down a hat sits: 0 = on the top of the head, 1 = down to the eyes. */
const SINK: Partial<Record<OutfitKind, number>> = {
  woolhat: 0.5, beanie: 0.5, captain: 0.28, helmet: 0.5, pirate: 0.3, flowers: 0.15, beret: 0.22, tiara: 0.08,
  tophat: 0.12, wizard: 0.18, chefhat: 0.22, cap: 0.38, crown: 0.1, strawhat: 0.3, gradcap: 0.25,
};
/** A held thing: its turn in degrees (for the right paw; mirrored for the left one), whether the paw is drawn over it
    (not over a shield, held from behind), and how far it sways (a balloon or a kite on its string). */
const HELD: Partial<Record<OutfitKind, { turn: number; paw?: false; sway?: number }>> = {
  rattle: { turn: 15 }, bottle: { turn: -25 }, teddy: { turn: -8 }, duck: { turn: 0 }, balloon: { turn: 10, sway: 7 }, ball: { turn: 0 },
  beachball: { turn: 0 }, kite: { turn: 0, sway: 4 }, wand: { turn: 25 }, book: { turn: -6 }, guitar: { turn: -35 }, shield: { turn: 4, paw: false },
  umbrella: { turn: 10, sway: 2 }, honey: { turn: 0 }, cake: { turn: 0 }, lollipop: { turn: 15 }, map: { turn: -10 }, magnifier: { turn: 25 },
  spyglass: { turn: 35 }, trumpet: { turn: -15 }, violin: { turn: 18 }, mic: { turn: 15 }, brush: { turn: 25 }, trophy: { turn: -6 },
  hockey: { turn: 12 }, fishing: { turn: 0 },
};
/** Shirts: from under the chin down over the belly, kept on the body by its outline. */
const SHIRT = new Set<OutfitKind>(['vest', 'hawaii', 'apron']);
/** Hats on these pets sit lower and are smaller (the star's head is its narrow top point). */
const HAT_FIT: Record<string, { down: number; k: number }> = { twinkle: { down: 0.3, k: 0.85 } };
/** Held things are sized by the head: the whale's head is most of it. */
const HELD_K: Record<string, number> = { splash: 0.7 };

interface Box { left: number; top: number; w: number; h: number }
/** One drawn thing at pixels: its anchor point, its size and tilt, mirrored or not, and how far it sways. */
interface Place { x: number; y: number; w: number; h: number; tilt: number; flip?: boolean; sway?: number }

/** Where a thing goes on a look's picture `box`. */
function places(pet: string, look: Stage, kind: OutfitKind, slot: Slot, box: Box): Place[] {
  const f = GROWN[pet].fit[look];
  const at = (fx: number, fy: number) => ({ x: box.left + fx * box.w, y: box.top + fy * box.h });
  const d = DRAW[kind];
  const k = SIZE[kind];
  const headW = f.head[2] * box.w;
  const bw = f.body[2] * box.w, bh = f.body[3] * box.h;
  const sized = (w: number) => ({ w, h: (w * d.vh) / d.vw });
  switch (slot) {
    case 'head': {
      const top = at(f.head[0], f.head[1]), eyes = at(f.eyes[0], f.eyes[1]);
      const tilt = f.head[3] * 0.6;
      // the band on the top of the head, stretched so the ear cups come down to the eyes
      if (kind === 'headphones') return [{ ...top, w: k * headW, h: ((eyes.y - top.y + 0.06 * headW) * d.vh) / (74 - d.ay), tilt }];
      const hat = HAT_FIT[pet] ?? { down: 0, k: 1 };
      return [{ x: top.x, y: top.y + (eyes.y - top.y) * Math.min(0.9, (SINK[kind] ?? 0.3) + hat.down), ...sized(k * headW * hat.k), tilt }];
    }
    case 'eyes': return [{ ...at(f.eyes[0], f.eyes[1]), ...sized(k * f.eyes[2] * box.w), tilt: f.eyes[3] }];
    case 'mouth': return [{ ...at(f.mouth[0], f.mouth[1]), ...sized(k * headW), tilt: f.head[3] * 0.5 }];
    // a necklace hangs round the neck, a little behind the chin of a pet that looks aside
    case 'neck': return [{ ...at(kind === 'pearls' || kind === 'lei' ? f.neck[0] * 0.6 + f.body[0] * 0.4 : f.neck[0], f.neck[1]), ...sized(k * headW), tilt: 0 }];
    case 'hand': {
      // the grip in the paw: things are drawn for the right paw and mirrored for the left one
      const side = f.hand[0] >= f.body[0] ? 1 : -1;
      const h = HELD[kind];
      return [{ ...at(f.hand[0], f.hand[1]), ...sized(k * headW * (HELD_K[pet] ?? 1)), tilt: (h?.turn ?? 0) * side, flip: side < 0, sway: h?.sway }];
    }
    case 'feet': return [
      { ...at(f.feet[0], f.feet[1]), ...sized(k * f.feet[4] * box.w), tilt: 0, flip: true },
      { ...at(f.feet[2], f.feet[3]), ...sized(k * f.feet[4] * box.w), tilt: 0 },
    ];
    case 'body': {
      if (SHIRT.has(kind)) {
        // the neckline under the chin, the shirt centred between it and the body
        const neck = at(f.neck[0] * 0.5 + f.body[0] * 0.5, f.neck[1]);
        const hem = box.top + (f.body[1] + f.body[3] * (kind === 'apron' ? 0.62 : 0.52)) * box.h;
        return [{ ...neck, w: k * bw, h: hem - neck.y, tilt: 0 }];
      }
      // a skirt at the hips, a swim ring round the belly
      return [{ ...at(f.body[0], f.body[1] + f.body[3] * (kind === 'tutu' ? 0.25 : 0.05)), ...sized(k * bw), tilt: 0 }];
    }
    case 'back': {
      if (kind === 'cape') {
        const neck = at(f.neck[0], f.neck[1]);
        const floor = box.top + Math.max(f.feet[1], f.feet[3]) * box.h;
        return [{ ...neck, w: k * bw, h: Math.max(bh, (floor - neck.y) * 0.95), tilt: 0 }];
      }
      if (kind === 'wings') return [{ ...at(f.body[0], f.body[1] - f.body[3] * 0.3), ...sized(k * bw), tilt: 0 }];
      // a backpack on the back: the side away from where the pet looks
      const back = f.mouth[0] >= f.head[0] ? -1 : 1;
      return [{ x: box.left + f.body[0] * box.w + back * bw * 0.42, y: box.top + f.body[1] * box.h - bh * 0.15, ...sized(k * bw), tilt: back * 8 }];
    }
  }
}

/** A thing drawn on its own, `size` on its longer side (the clothes buttons). */
export function ClothesIcon({ pet, kind, size }: { pet: string; kind: OutfitKind; size: number }) {
  const d = DRAW[kind];
  const k = size / Math.max(d.vw, d.vh);
  const c = OUTFIT_COLORS[pet];
  return <Svg width={d.vw * k} height={d.vh * k} viewBox={`0 0 ${d.vw} ${d.vh}`}>{d.back?.(c)}{d.draw(c, pet)}</Svg>;
}

/** Where a thing sits on a look, as a point in `box` pixels (for the sparkles when it is put on). */
export function clothesAnchor(pet: string, look: Stage, item: string, box: Box): { x: number; y: number } | null {
  const it = outfitItem(pet, item)?.item;
  if (!it) return null;
  const ps = places(pet, look, it.kind, it.slot, box);
  return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps[0].y };
}

// drawn back to front (the `back` layer: cape, wings, a backpack, and the far half of a skirt or a swim ring)
const ORDER: Slot[] = ['back', 'body', 'feet', 'neck', 'hand', 'mouth', 'eyes', 'head'];

let maskSeq = 0;
const useMaskId = (prefix: string) => useMemo(() => `${prefix}${++maskSeq}`, []); // eslint-disable-line react-hooks/exhaustive-deps

/** The paw round a held thing's grip: that bit of the look's picture drawn again over the thing, fading out at its
    edge, so the paw closes round it. */
function PawOver({ src, box, paw }: { src: Art['src']; box: Box; paw: number[] }) {
  const id = useMaskId('paw');
  return (
    <Svg pointerEvents="none" width={box.w} height={box.h} style={{ position: 'absolute', left: box.left, top: box.top }}>
      <Defs>
        <RadialGradient id={id + 'g'} cx="50%" cy="50%" r="50%">
          <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
        <Mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={box.w} height={box.h}>
          <Ellipse cx={paw[0] * box.w} cy={paw[1] * box.h} rx={paw[2] * box.w * 1.2} ry={paw[3] * box.h * 1.2} fill={`url(#${id}g)`} />
        </Mask>
      </Defs>
      <SvgImage href={src} x={0} y={0} width={box.w} height={box.h} preserveAspectRatio="none" mask={`url(#${id})`} />
    </Svg>
  );
}

/** A shirt on the look's picture `box`, kept on the body by the look's outline `sil`. */
function Shirt({ sil, box, pl, d, colors }: { sil: number; box: Box; pl: Place; d: Drawing; colors: Colors }) {
  const id = useMaskId('shirt');
  const x = pl.x - box.left - (d.ax / d.vw) * pl.w, y = pl.y - box.top - (d.ay / d.vh) * pl.h;
  return (
    <Svg width={box.w} height={box.h}>
      <Defs>
        <Mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={box.w} height={box.h}>
          <SvgImage href={sil} x={0} y={0} width={box.w} height={box.h} preserveAspectRatio="none" />
        </Mask>
      </Defs>
      <G mask={`url(#${id})`}>
        <G transform={`translate(${x} ${y}) scale(${pl.w / d.vw} ${pl.h / d.vh})`}>{d.draw(colors)}</G>
      </G>
    </Svg>
  );
}

/** The clothes `items` worn by look `look` of pet `pet`, on its picture `box` (in the pet's moving frame). `layer`: the
    things behind the pet, or the ones in front. 0 → 1 = floating down into place, 1 → 2 = flying off. */
export function Clothes({ pet, look, items, box, size, layer }: { pet: string; look: Stage; items: string[]; box: Box; size: number; layer: 'back' | 'front' }) {
  const reduced = useSettings().reducedMotion;
  const mine = items.filter((id) => {
    const it = outfitItem(pet, id)?.item;
    return !!it && (layer === 'back' ? it.slot === 'back' || !!DRAW[it.kind].back : it.slot !== 'back');
  });
  const vals = useRef<Record<string, Animated.Value>>({});
  const [shown, setShown] = useState<string[]>(mine);
  const first = useRef(true);
  const key = mine.join();
  useEffect(() => {
    const now = new Set(mine);
    const on = (v: Animated.Value) => Animated.timing(v, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    for (const it of mine) {
      const v = vals.current[it];
      if (v && shown.includes(it)) { v.stopAnimation(); on(v).start(); continue; }
      const nv = new Animated.Value(first.current || reduced ? 1 : 0);
      vals.current[it] = nv;
      if (!first.current && !reduced) on(nv).start();
    }
    for (const it of shown) {
      if (now.has(it)) continue;
      const v = vals.current[it];
      if (!v || reduced) { setShown((s) => s.filter((x) => x !== it || now.has(x))); continue; }
      Animated.timing(v, { toValue: 2, duration: 450, easing: Easing.in(Easing.quad), useNativeDriver: native }).start(({ finished }) => {
        if (finished) setShown((s) => s.filter((x) => x !== it || now.has(x)));
      });
    }
    setShown((s) => [...s.filter((x) => !now.has(x)), ...mine]);
    first.current = false;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const sway = useRef(new Animated.Value(0)).current;
  const swings = layer === 'front' && mine.some((id) => { const k = outfitItem(pet, id)?.item.kind; return !!k && !!HELD[k]?.sway; });
  useEffect(() => {
    if (reduced || !swings) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(sway, { toValue: 1, duration: 1700, easing: ease, useNativeDriver: native }),
      Animated.timing(sway, { toValue: -1, duration: 1700, easing: ease, useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [swings, reduced, sway]);

  const colors = OUTFIT_COLORS[pet];
  const art = stageArt(pet, look);
  const fit = GROWN[pet].fit[look];
  const things = shown.map((id) => outfitItem(pet, id)?.item).filter((it): it is NonNullable<typeof it> => !!it && !!vals.current[it.id]);
  things.sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
  return (
    <>
      {things.map((it) => {
        const v = vals.current[it.id];
        const d = DRAW[it.kind];
        const draw = layer === 'back' && it.slot !== 'back' ? d.back! : d.draw;
        // the far half of a ring or a skirt has no test id of its own
        const testID = layer === 'front' || it.slot === 'back' ? 'worn-' + it.id : undefined;
        const drop = v.interpolate({ inputRange: [0, 1, 2], outputRange: [-size * 0.3, 0, -size * 0.4], extrapolate: 'clamp' });
        const opacity = v.interpolate({ inputRange: [0, 0.3, 1, 1.5, 2], outputRange: [0, 1, 1, 0.7, 0], extrapolate: 'clamp' });
        const scale = v.interpolate({ inputRange: [0, 1, 2], outputRange: [1.15, 1, 0.5], extrapolate: 'clamp' });
        const spin = v.interpolate({ inputRange: [0, 1, 2], outputRange: ['-10deg', '0deg', '40deg'], extrapolate: 'clamp' });
        const pls = places(pet, look, it.kind, it.slot, box);
        if (SHIRT.has(it.kind)) {
          return (
            <Animated.View key={it.id} testID={testID} pointerEvents="none"
              style={{ position: 'absolute', left: box.left, top: box.top, width: box.w, height: box.h, opacity, transform: [{ translateY: drop }] }}>
              <Shirt sil={GROWN[pet].sil[look]} box={box} pl={pls[0]} d={d} colors={colors} />
            </Animated.View>
          );
        }
        const views = pls.map((pl, j) => {
          const ax = d.ax / d.vw, ay = d.ay / d.vh;
          // turn, scale and mirror around the anchor, not the middle of the drawing
          const ox = (ax - 0.5) * pl.w, oy = (ay - 0.5) * pl.h;
          const swing = pl.sway ? [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: [`${-pl.sway}deg`, `${pl.sway}deg`] }) }] : [];
          return (
            <Animated.View key={it.id + j} testID={j === 0 ? testID : undefined} pointerEvents="none"
              style={{ position: 'absolute', left: pl.x - ax * pl.w, top: pl.y - ay * pl.h, width: pl.w, height: pl.h, opacity,
                transform: [{ translateY: drop }, { translateX: ox }, { translateY: oy }, { rotate: `${pl.tilt}deg` }, ...swing, { rotate: spin }, { scale }, { scaleX: pl.flip ? -1 : 1 }, { translateX: -ox }, { translateY: -oy }] }}>
              <Svg width={pl.w} height={pl.h} viewBox={`0 0 ${d.vw} ${d.vh}`} preserveAspectRatio="none">{draw(colors, pet)}</Svg>
            </Animated.View>
          );
        });
        if (layer === 'front' && it.slot === 'hand' && HELD[it.kind]?.paw !== false) views.push(<PawOver key={it.id + 'paw'} src={art.src} box={box} paw={fit.paw} />);
        return views;
      })}
    </>
  );
}
