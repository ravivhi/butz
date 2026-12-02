/* Butz (בּוּץ, with shuruk) the owl: the guide character. Pure SVG so it scales and works offline; bobs gently unless motion is reduced.
   On Home he does a funny move with every line he says (keyframes below). */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Text } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { useSettings } from './theme';
import type { Trick } from '../engine/phrases';

const nd = Platform.OS !== 'web';
type Keys = [number[], number[]];
const K = (...pairs: [number, number][]): Keys => [pairs.map((p) => p[0]), pairs.map((p) => p[1])];
/** A funny move: keyframes on its timeline (0..1); x, y in his size, r in degrees, s/sx/sy scales. `toward`: x and r lean
    his way (toward the pets); wings up or flapping; `joy`: happy shut eyes; `pops`: hearts or stars popping out. */
interface Move { d: number; x?: Keys; y?: Keys; r?: Keys; s?: Keys; sx?: Keys; sy?: Keys; toward?: boolean; wings?: 'up' | 'flap'; joy?: boolean; pops?: { at: number; emoji: string }[] }
const MOVES: Record<Trick, Move> = {
  spin: { d: 1000, y: K([0, 0], [0.5, -0.25], [1, 0]), r: K([0, 0], [1, 360]), s: K([0, 1], [0.5, 1.2], [1, 1]), joy: true },
  shake: { d: 800, x: K([0, 0], [0.1, -0.06], [0.2, 0.06], [0.3, -0.06], [0.4, 0.06], [0.5, -0.06], [0.6, 0.06], [0.7, -0.06], [0.8, 0.06], [0.9, -0.03], [1, 0]), r: K([0, 0], [0.1, -14], [0.2, 14], [0.3, -14], [0.4, 14], [0.5, -14], [0.6, 14], [0.7, -14], [0.8, 14], [0.9, -6], [1, 0]) },
  fly: { d: 2200, y: K([0, 0], [0.2, -0.6], [0.4, -0.45], [0.6, -0.65], [0.8, -0.3], [1, 0]), x: K([0, 0], [0.3, 0.15], [0.6, -0.15], [1, 0]), r: K([0, 0], [0.3, 10], [0.6, -10], [1, 0]), wings: 'flap', joy: true },
  // "there's a baby here!": he leans over the box for a good look
  peek: { d: 1400, toward: true, r: K([0, 0], [0.25, 18], [0.7, 18], [1, 0]), x: K([0, 0], [0.25, 0.1], [0.7, 0.1], [1, 0]), y: K([0, 0], [0.25, 0.06], [0.7, 0.06], [1, 0]), s: K([0, 1], [0.3, 1], [0.4, 1.08], [0.5, 1], [1, 1]) },
  // "oh, how cute!": a dreamy sway
  sway: { d: 1700, r: K([0, 0], [0.2, 12], [0.45, -12], [0.7, 12], [0.9, -4], [1, 0]), joy: true, pops: [{ at: 0.25, emoji: '💕' }, { at: 0.6, emoji: '💗' }] },
  // "mine! mine!": stomping with his wings up
  stomp: { d: 1300, wings: 'up', y: K([0, 0], [0.08, -0.08], [0.16, 0], [0.28, -0.08], [0.36, 0], [0.48, -0.08], [0.56, 0], [0.68, -0.08], [0.76, 0], [1, 0]), r: K([0, 0], [0.08, -8], [0.28, 8], [0.48, -8], [0.68, 8], [0.8, 0], [1, 0]), sy: K([0, 1], [0.16, 0.9], [0.2, 1], [0.36, 0.9], [0.4, 1], [0.56, 0.9], [0.6, 1], [0.76, 0.9], [0.8, 1], [1, 1]) },
  // "give me a puppy!": grabbing at the box, twice
  grab: { d: 1500, toward: true, wings: 'up', x: K([0, 0], [0.2, 0.12], [0.35, 0], [0.5, 0.12], [0.65, 0], [1, 0]), r: K([0, 0], [0.2, 14], [0.35, 0], [0.5, 14], [0.65, 0], [1, 0]) },
  // "I'm bursting with cuteness!": he puffs up... and pops
  puff: { d: 1600, s: K([0, 1], [0.45, 1.45], [0.5, 1.5], [0.55, 0.9], [0.65, 1.1], [0.75, 0.96], [0.85, 1], [1, 1]), x: K([0, 0], [0.3, 0], [0.34, 0.02], [0.38, -0.02], [0.42, 0.02], [0.46, -0.02], [0.5, 0], [1, 0]), pops: [{ at: 0.52, emoji: '💥' }, { at: 0.55, emoji: '✨' }, { at: 0.6, emoji: '💖' }] },
  // "so teeny-tiny!": he gets tiny too (shrinking toward his head: behind the carton only his head shows)
  tiny: { d: 1500, s: K([0, 1], [0.25, 0.55], [0.7, 0.55], [0.82, 1.1], [0.92, 0.97], [1, 1]), y: K([0, 0], [0.25, -0.1], [0.7, -0.1], [0.82, 0], [1, 0]) },
  // "come to me, little ones!": calling them with flapping wings
  flap: { d: 1600, wings: 'flap', joy: true, y: K([0, 0], [0.15, -0.06], [0.3, 0], [0.45, -0.06], [0.6, 0], [0.75, -0.06], [0.9, 0], [1, 0]), r: K([0, 0], [0.25, 6], [0.5, -6], [0.75, 6], [1, 0]) },
  // "my heart is melting!": he melts flat and wide over the carton's edge, and back
  melt: { d: 2100, joy: true, sy: K([0, 1], [0.45, 0.62], [0.75, 0.62], [0.88, 1.06], [1, 1]), sx: K([0, 1], [0.45, 1.3], [0.75, 1.3], [0.88, 0.96], [1, 1]), y: K([0, 0], [0.45, -0.06], [0.75, -0.06], [0.88, 0], [1, 0]), pops: [{ at: 0.2, emoji: '💗' }, { at: 0.45, emoji: '💕' }, { at: 0.65, emoji: '💗' }] },
  // "I want one!": three big jumps
  jump: { d: 1300, wings: 'up', joy: true, y: K([0, 0], [0.15, -0.3], [0.3, 0], [0.45, -0.3], [0.6, 0], [0.75, -0.3], [0.9, 0], [1, 0]), sy: K([0, 1], [0.3, 0.88], [0.34, 1], [0.6, 0.88], [0.64, 1], [0.9, 0.88], [0.95, 1], [1, 1]) },
  // "enough, I'm melting!": he faints backwards, and pops up again
  faint: { d: 2100, toward: true, joy: true, r: K([0, 0], [0.3, -80], [0.7, -80], [0.82, 6], [0.9, -3], [1, 0]), x: K([0, 0], [0.3, -0.12], [0.7, -0.12], [0.82, 0], [1, 0]), y: K([0, 0], [0.3, 0.12], [0.7, 0.12], [0.82, 0], [1, 0]), pops: [{ at: 0.35, emoji: '💫' }, { at: 0.5, emoji: '💗' }] },
  // "I'm in love!": he floats up among hearts
  dreamy: { d: 2300, wings: 'flap', joy: true, y: K([0, 0], [0.35, -0.32], [0.75, -0.32], [1, 0]), r: K([0, 0], [0.3, 8], [0.55, -8], [0.8, 6], [1, 0]), pops: [{ at: 0.15, emoji: '💘' }, { at: 0.4, emoji: '💕' }, { at: 0.6, emoji: '💖' }, { at: 0.8, emoji: '💗' }] },
  // "can I pet them?!": he leans way over the box and pats
  reach: { d: 1900, toward: true, wings: 'up', r: K([0, 0], [0.3, 26], [0.4, 22], [0.5, 28], [0.6, 22], [0.7, 26], [0.82, 0], [1, 0]), x: K([0, 0], [0.3, 0.16], [0.72, 0.16], [0.85, 0], [1, 0]), y: K([0, 0], [0.3, 0.08], [0.72, 0.08], [0.85, 0], [1, 0]) },
  // "who's the sweetest here?": he looks this way and that
  look: { d: 1700, sx: K([0, 1], [0.12, -1], [0.38, -1], [0.5, 1], [0.75, 1], [1, 1]), y: K([0, 0], [0.82, 0], [0.9, -0.1], [1, 0]), pops: [{ at: 0.86, emoji: '❓' }] },
  // "I want to hug!": wings open wide, then a big squeeze
  hug: { d: 1800, wings: 'up', joy: true, sx: K([0, 1], [0.4, 1.05], [0.52, 0.8], [0.8, 0.8], [0.9, 1.04], [1, 1]), sy: K([0, 1], [0.52, 1.06], [0.8, 1.06], [0.9, 0.98], [1, 1]), pops: [{ at: 0.55, emoji: '💞' }, { at: 0.7, emoji: '💗' }] },
};

export type Mood = 'happy' | 'cheer' | 'think' | 'talk';

/** `gaze`: where his pupils look ([x, y], in drawing units); `lean`: degrees he leans (toward the pets); `toward`: the
    side the pets are on (-1 = left), for the moves that go their way. */
export function Butz({ size = 140, mood: moodIn = 'happy', trick, gaze = [0, 0], lean = 0, toward = 1 }: {
  size?: number; mood?: Mood; trick?: { kind: Trick; n: number }; gaze?: [number, number]; lean?: number; toward?: -1 | 1;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  const reduced = useSettings().reducedMotion;
  // a funny move (Home): starts together with the line he says
  const t = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState<Trick | null>(null);
  const [pops, setPops] = useState<{ id: number; emoji: string; dx: number; v: Animated.Value }[]>([]);
  useEffect(() => {
    if (!trick || reduced) return;
    const m = MOVES[trick.kind];
    setBusy(trick.kind);
    t.setValue(0);
    const run = Animated.parallel([
      Animated.timing(t, { toValue: 1, duration: m.d, easing: Easing.linear, useNativeDriver: nd }),
      Animated.loop(Animated.sequence([
        Animated.timing(flap, { toValue: 1, duration: 110, useNativeDriver: false }),
        Animated.timing(flap, { toValue: 0, duration: 110, useNativeDriver: false }),
      ]), { iterations: Math.round(m.d / 220) }),
    ]);
    const timers = (m.pops ?? []).map((p, i) => setTimeout(() => {
      const v = new Animated.Value(0);
      const pop = { id: trick.n * 10 + i, emoji: p.emoji, dx: (Math.random() - 0.5) * 0.5, v };
      setPops((ps) => [...ps, pop]);
      Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: nd }).start(() => setPops((ps) => ps.filter((q) => q !== pop)));
    }, p.at * m.d));
    run.start(() => setBusy(null));
    return () => { run.stop(); timers.forEach(clearTimeout); setBusy(null); };
  }, [trick?.n, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = busy ? MOVES[busy] : null;
  const mood: Mood = move?.joy ? 'cheer' : moodIn;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: mood === 'cheer' ? 260 : 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(bob, { toValue: 0, duration: mood === 'cheer' ? 260 : 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob, mood, reduced]);
  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, mood === 'cheer' ? -size * 0.08 : -size * 0.03] });
  const dir = move?.toward ? toward : 1;
  const num = (k: Keys | undefined, scale: number, rest: number) => (k ? t.interpolate({ inputRange: k[0], outputRange: k[1].map((v) => v * scale) }) : rest);
  const up = num(move?.y, size, 0);
  const side = num(move?.x, size * dir, 0);
  const turn = move?.r ? t.interpolate({ inputRange: move.r[0], outputRange: move.r[1].map((v) => `${v * dir + lean}deg`) }) : `${lean}deg`;
  const grow = num(move?.s, 1, 1);
  const sx = num(move?.sx, 1, 1);
  const sy = num(move?.sy, 1, 1);
  // wings flap while he flies (up and down between the raised and the resting pose)
  const wingUp = move?.wings === 'flap' ? flap : null;
  const [wingPose, setWingPose] = useState(0);
  useEffect(() => {
    if (!wingUp) return;
    const id = wingUp.addListener(({ value }) => setWingPose(value > 0.5 ? 1 : 0));
    return () => wingUp.removeListener(id);
  }, [wingUp]);
  const raised = move?.wings === 'flap' ? wingPose === 1 : move?.wings === 'up' || mood === 'cheer';
  const wingL = raised ? 'rotate(-55 52 125)' : 'rotate(0)';
  const wingR = raised ? 'rotate(55 148 125)' : 'rotate(0)';
  const look = mood === 'think' ? -6 : 0;
  const [gx, gy] = gaze;
  return (
    <Animated.View style={{ width: size, height: size, zIndex: busy ? 5 : 0, transform: [{ translateY: ty }, { translateY: up }, { translateX: side }, { rotate: turn }, { scale: grow }, { scaleX: sx }, { scaleY: sy }] }}
      accessibilityLabel="Butz" testID={busy ? 'butz-' + busy : 'butz'}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Ellipse cx="100" cy="190" rx="52" ry="7" fill="rgba(0,0,0,0.12)" />
        <G transform={wingL}><Ellipse cx="45" cy="128" rx="18" ry="40" fill="#7A4A2E" /></G>
        <G transform={wingR}><Ellipse cx="155" cy="128" rx="18" ry="40" fill="#7A4A2E" /></G>
        <Path d="M52 58 L44 20 L80 46 Z" fill="#8D5A3B" />
        <Path d="M148 58 L156 20 L120 46 Z" fill="#8D5A3B" />
        <Ellipse cx="100" cy="115" rx="62" ry="72" fill="#A0673F" />
        <Ellipse cx="100" cy="148" rx="40" ry="36" fill="#F6D9A9" />
        <Path d="M84 140 q6 6 12 0 M104 140 q6 6 12 0 M94 156 q6 6 12 0" stroke="#D9B27A" strokeWidth="3" fill="none" />
        <Circle cx="74" cy="88" r="30" fill="#FFE9C7" />
        <Circle cx="126" cy="88" r="30" fill="#FFE9C7" />
        {mood === 'cheer' ? (
          <G>
            <Path d="M60 92 q14 -16 28 0" stroke="#24304A" strokeWidth="6" fill="none" strokeLinecap="round" />
            <Path d="M112 92 q14 -16 28 0" stroke="#24304A" strokeWidth="6" fill="none" strokeLinecap="round" />
          </G>
        ) : (
          <G>
            <Circle cx="74" cy="88" r="19" fill="#FFFFFF" />
            <Circle cx="126" cy="88" r="19" fill="#FFFFFF" />
            <Circle cx={76 + gx} cy={90 + look + gy} r="10" fill="#24304A" />
            <Circle cx={124 + gx} cy={90 + look + gy} r="10" fill="#24304A" />
            <Circle cx={80 + gx} cy={86 + look + gy} r="3.5" fill="#FFFFFF" />
            <Circle cx={128 + gx} cy={86 + look + gy} r="3.5" fill="#FFFFFF" />
          </G>
        )}
        <Path d={mood === 'talk' ? 'M90 108 L110 108 L100 126 Z' : 'M90 106 L110 106 L100 122 Z'} fill="#FFB300" />
        <Path d="M78 186 l6 -12 l6 12 M110 186 l6 -12 l6 12" stroke="#FF9800" strokeWidth="6" strokeLinecap="round" fill="none" />
      </Svg>
      {pops.map((p) => (
        <Animated.View key={p.id} pointerEvents="none" style={{ position: 'absolute', left: size * (0.38 + p.dx), top: size * 0.05, opacity: p.v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.45] }) }, { scale: p.v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.2, 1] }) }] }}>
          <Text style={{ fontSize: size * 0.2 }}>{p.emoji}</Text>
        </Animated.View>
      ))}
    </Animated.View>
  );
}
