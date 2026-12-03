/* English letter strokes for the writing game (the English version, owner 3 Dec 2026): capital and small print letters
   in the simple school style children learn first (straight lines and round circles, single-storey a and g, like the
   Andika reading font), each stroke in the order and direction it is written: start at the top, pull down, slide right,
   circle back (counter-clockwise from the top right), circle forward from a line. A 300×300 board with four guide lines:
   top (capitals, tall letters), middle (small letters), baseline, and the line tails go down to. en.test.ts checks the
   directions. Pure TypeScript. */

export const EN_LINES = { top: 50, mid: 135, base: 220, desc: 285 } as const;

const r1 = (n: number) => Math.round(n * 10) / 10;
const rad = (a: number) => (a * Math.PI) / 180;

/** An elliptical arc as quadratic segments: centre, radii, from/to angles in degrees (0° = right, 90° = up; to > from
    goes counter-clockwise on the screen). Starts with M unless it continues a path. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, cont = false): string {
  const pt = (a: number) => `${r1(cx + rx * Math.cos(rad(a)))} ${r1(cy - ry * Math.sin(rad(a)))}`;
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / 30));
  let d = cont ? '' : `M ${pt(from)}`;
  for (let i = 0; i < n; i++) {
    const a0 = from + ((to - from) * i) / n, a1 = from + ((to - from) * (i + 1)) / n, am = (a0 + a1) / 2;
    const k = 1 / Math.cos(rad((a1 - a0) / 2));
    d += ` Q ${r1(cx + rx * k * Math.cos(rad(am)))} ${r1(cy - ry * k * Math.sin(rad(am)))} ${pt(a1)}`;
  }
  return d;
}

/** A small letter's round body (the circle of a, c, d, g, o, q; b and p circle forward from their line). */
const BODY = { cx: 150, cy: 177.5, rx: 42, ry: 42.5 };
const body = (from: number, to: number) => arc(BODY.cx, BODY.cy, BODY.rx, BODY.ry, from, to);

const UPPER: Record<string, string[]> = {
  A: ['M 150 50 L 90 220', 'M 150 50 L 210 220', 'M 111 160 L 189 160'],
  B: ['M 95 50 L 95 220', `M 95 50 L 145 50${arc(145, 92.5, 50, 42.5, 90, -90, true)} L 95 135`, `M 95 135 L 150 135${arc(150, 177.5, 55, 42.5, 90, -90, true)} L 95 220`],
  C: [arc(150, 135, 72, 85, 45, 315)],
  D: ['M 95 50 L 95 220', `M 95 50 L 125 50${arc(125, 135, 85, 85, 90, -90, true)} L 95 220`],
  E: ['M 100 50 L 100 220', 'M 100 50 L 200 50', 'M 100 135 L 185 135', 'M 100 220 L 200 220'],
  F: ['M 100 50 L 100 220', 'M 100 50 L 200 50', 'M 100 135 L 185 135'],
  G: [`${arc(150, 135, 72, 85, 45, 360)} L 172 135`],
  H: ['M 95 50 L 95 220', 'M 205 50 L 205 220', 'M 95 135 L 205 135'],
  I: ['M 150 50 L 150 220', 'M 110 50 L 190 50', 'M 110 220 L 190 220'],
  J: [`M 185 50 L 185 175${arc(140, 175, 45, 45, 0, -165, true)}`],
  K: ['M 100 50 L 100 220', 'M 200 50 L 100 145', 'M 135 112 L 205 220'],
  L: ['M 105 50 L 105 220 L 200 220'],
  M: ['M 85 50 L 85 220', 'M 85 50 L 150 165 L 215 50 L 215 220'],
  N: ['M 95 50 L 95 220', 'M 95 50 L 205 220 L 205 50'],
  O: [arc(150, 135, 75, 85, 90, 450)],
  P: ['M 95 50 L 95 220', `M 95 50 L 145 50${arc(145, 95, 55, 45, 90, -90, true)} L 95 140`],
  Q: [arc(150, 135, 75, 85, 90, 450), 'M 168 178 L 218 228'],
  R: ['M 95 50 L 95 220', `M 95 50 L 145 50${arc(145, 95, 55, 45, 90, -90, true)} L 95 140`, 'M 140 140 L 205 220'],
  S: [arc(150, 92.5, 52, 42.5, 30, 270) + arc(150, 177.5, 55, 42.5, 90, -150, true)],
  T: ['M 150 50 L 150 220', 'M 90 50 L 210 50'],
  U: [`M 95 50 L 95 165${arc(150, 165, 55, 55, 180, 360, true)} L 205 50`],
  V: ['M 90 50 L 150 220 L 210 50'],
  W: ['M 75 50 L 112 220 L 150 90 L 188 220 L 225 50'],
  X: ['M 95 50 L 205 220', 'M 205 50 L 95 220'],
  Y: ['M 95 50 L 150 135', 'M 205 50 L 150 135 L 150 220'],
  Z: ['M 95 50 L 205 50 L 95 220 L 205 220'],
};

const LOWER: Record<string, string[]> = {
  a: [body(30, 390), 'M 192 135 L 192 220'],
  b: ['M 108 50 L 108 220', body(180, -180)],
  c: [body(45, 315)],
  d: [body(30, 390), 'M 192 50 L 192 220'],
  e: [`M 108 177.5 L 192 177.5${arc(BODY.cx, BODY.cy, BODY.rx, BODY.ry, 0, 320, true)}`],
  f: [`${arc(165, 82, 30, 32, 20, 180)} L 135 220`, 'M 108 135 L 172 135'],
  g: [body(30, 390), `M 192 135 L 192 250${arc(155, 250, 37, 35, 0, -160, true)}`],
  h: ['M 108 50 L 108 220', `M 108 175${arc(150, 175, 42, 40, 180, 0, true)} L 192 220`],
  i: ['M 150 135 L 150 220', 'M 150 92 L 150 106'],
  j: [`M 165 135 L 165 250${arc(130, 250, 35, 35, 0, -160, true)}`, 'M 165 92 L 165 106'],
  k: ['M 108 50 L 108 220', 'M 185 135 L 108 185', 'M 135 168 L 192 220'],
  l: ['M 150 50 L 150 220'],
  m: ['M 80 135 L 80 220', `M 80 172${arc(112, 172, 32, 37, 180, 0, true)} L 144 220`, `M 144 172${arc(176, 172, 32, 37, 180, 0, true)} L 208 220`],
  n: ['M 108 135 L 108 220', `M 108 175${arc(150, 175, 42, 40, 180, 0, true)} L 192 220`],
  o: [body(90, 450)],
  p: ['M 108 135 L 108 285', body(180, -180)],
  q: [body(30, 390), 'M 192 135 L 192 285'],
  r: ['M 112 135 L 112 220', `M 112 175${arc(150, 175, 38, 40, 180, 40, true)}`],
  s: [arc(150, 156.25, 36, 21.25, 30, 270) + arc(150, 198.75, 38, 21.25, 90, -150, true)],
  t: ['M 150 75 L 150 220', 'M 112 135 L 188 135'],
  u: [`M 108 135 L 108 178${arc(150, 178, 42, 42, 180, 360, true)} L 192 135`, 'M 192 135 L 192 220'],
  v: ['M 105 135 L 150 220 L 195 135'],
  w: ['M 78 135 L 112 220 L 150 150 L 188 220 L 222 135'],
  x: ['M 108 135 L 192 220', 'M 192 135 L 108 220'],
  y: ['M 105 135 L 150 220', 'M 195 135 L 120 285'],
  z: ['M 108 135 L 192 135 L 108 220 L 192 220'],
};

/** Stroke paths of a letter written as a capital ('A') or a small letter ('a'), in writing order. */
export const enStrokes = (ch: string): string[] => UPPER[ch] ?? LOWER[ch] ?? [];
export const EN_STROKE_CHARS = [...Object.keys(UPPER), ...Object.keys(LOWER)];
