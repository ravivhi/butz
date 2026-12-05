/* Pets (חַיּוֹת הַמַּחְמָד): two pages only, the collection and a pet's own page. An egg hatches on its pet's page; a tap
   on the food or the toy pays its price (always shown) and the pet eats or plays at once (no shop page); a full row
   closes until the pet grows. The strip on top shows the three looks (baby, young, grown): the ones reached can be
   seen again. A grown pet gets clothes instead of food and toys. Few words (one or two per button), big pictures, lots
   of motion, soft sounds only when something happens (owner, 2 Dec 2026), no text while something moves, and never
   hunger, sadness or "must" (requests of 1 Dec 2026). Lines said to the child are gendered (R-N7). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { GOLDEN, PET, PETS, REGULAR, type ByPet, type PetInfo } from '../engine/content/pets';
import {
  EGG_POINTS, buyEgg, canCare, carePrice, dress, eggsOpen, feed, growGoal, hatch, hearEggs, isGolden, pay, petStatus, play, tellEggs, unheardEgg, untoldEggs, worn,
  type CareResult, type Stage,
} from '../engine/pets';
import { g, type Gender } from '../engine/phrases';
import { sfx } from '../services/sfx';
import { say as speak } from '../services/speech';
import { back, current, go, home, updateProfile, useProfile } from '../state/store';
import { Big, Card, Coin, CoinAmount, ListenButton, Screen, TopBar, Txt } from '../ui/kit';
import { OUTFITS, type OutfitItem } from '../engine/content/outfits';
import { ClothesIcon } from '../ui/Clothes';
import { EggCracks, EggPart, GoldEgg, PetStage, Sparks, Sprite, useSparks, type PetAct } from '../ui/PetStage';
import { ART, STAGE_KIND } from '../ui/petArt';
import { DIR, ROW, useLayout, usePalette, useSettings } from '../ui/theme';
import { P as PACK, T } from '../ui/i18n';

const native = Platform.OS !== 'web';
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const forPet = <T,>(v: ByPet<T>, pet: PetInfo): T => v[pet.gender];

/** The high score: points won by games without a mistake (only grows; room for 4 digits). Bumps when it grows. */
export function PointsPill({ n }: { n: number }) {
  const pal = usePalette();
  const { s } = useLayout();
  const bump = useRef(new Animated.Value(1)).current;
  const prev = useRef(n);
  useEffect(() => {
    if (n > prev.current) Animated.sequence([Animated.timing(bump, { toValue: 1.35, duration: 160, useNativeDriver: native }), Animated.spring(bump, { toValue: 1, useNativeDriver: native })]).start();
    prev.current = n;
  }, [n, bump]);
  return (
    <Animated.View testID="points" accessibilityLabel={`🏆 ${n}`} style={{ transform: [{ scale: bump }], flexDirection: ROW, alignItems: 'center', gap: s(4), backgroundColor: '#FFD3A1', borderRadius: s(30), borderWidth: s(3), borderColor: pal.line, paddingHorizontal: s(10), paddingVertical: s(4) }}>
      <Text style={{ fontSize: s(22) }}>🏆</Text>
      <Txt size={22} font="uiHeavy" style={{ minWidth: s(54) }}>{n}</Txt>
    </Animated.View>
  );
}

/** A gentle wobble, for eggs that wait to be hatched. */
function useWobble(on = true) {
  const reduced = useSettings().reducedMotion;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on || reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 160, useNativeDriver: native }),
      Animated.timing(v, { toValue: -1, duration: 160, useNativeDriver: native }),
      Animated.timing(v, { toValue: 1, duration: 160, useNativeDriver: native }),
      Animated.timing(v, { toValue: 0, duration: 160, useNativeDriver: native }),
      Animated.delay(1300),
    ]));
    loop.start();
    return () => loop.stop();
  }, [on, reduced, v]);
  return v.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] });
}

/** "ביצה חדשה!": shown on Home and at the end of a game while a newly opened egg has not been seen. */
export function NewEggCard({ gender, maxW }: { gender: Gender; maxW?: number }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const rot = useWobble();
  const egg = REGULAR[Math.max(0, eggsOpen(p.pets.points) - 1)];
  const see = () => { updateProfile((pp) => tellEggs(pp.pets)); go({ name: 'pets' }); };
  // a soft chime once per new egg (not each time the card shows), after the end-of-game sound
  useEffect(() => {
    if (!unheardEgg(p.pets)) return;
    updateProfile((pp) => hearEggs(pp.pets));
    const tm = setTimeout(() => sfx('egg'), 900);
    return () => clearTimeout(tm);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card color="#FFF8E1" style={{ flexDirection: ROW, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: s(12), paddingVertical: s(8), maxWidth: maxW }}>
      <View testID="new-egg" style={{ flexDirection: ROW, alignItems: 'center', gap: s(12) }}>
        <Animated.View style={{ transform: [{ rotate: rot }] }}><Sprite id={egg.id} kind="egg" size={s(64)} /></Animated.View>
        <View style={{ gap: s(2) }}>
          <Txt size={22} font="read">{PACK.PET_SAY.newEgg}</Txt>
          <Txt size={17} font="read" color={pal.soft}>{g(PACK.PET_SAY.newEggFriend, gender)}</Txt>
        </View>
      </View>
      <Big label={PACK.PET_SAY.see} color={pal.green} size="s" glow onPress={see} testID="new-egg-see" />
    </Card>
  );
}

/** The egg on Home's pets button: the next egg to hatch (or to open); it wobbles while one waits. */
export function EggIcon({ size, wobble }: { size: number; wobble: boolean }) {
  const p = useProfile()!;
  const rot = useWobble(wobble);
  const egg = PETS.find((pet) => petStatus(p.pets, pet.id) !== 'mine') ?? PETS[0];
  return <Animated.View testID="pets-egg" style={{ transform: [{ rotate: rot }] }}>{egg.gold ? <GoldEgg id={egg.id} size={size} /> : <Sprite id={egg.id} kind="egg" size={size} />}</Animated.View>;
}

/** A paw print stamped on the carton. */
const paw = (x: number, y: number, r: number, key: string) => (
  <G key={key} opacity={0.4}>
    <Ellipse cx={x} cy={y + r * 0.35} rx={r * 0.62} ry={r * 0.5} fill="#7A4A1E" />
    {[-0.62, -0.22, 0.22, 0.62].map((dx, i) => <Circle key={i} cx={x + dx * r} cy={y - r * (i === 0 || i === 3 ? 0.22 : 0.55)} r={r * 0.22} fill="#7A4A1E" />)}
  </G>
);

/** Home's pets carton: every pet the child has, as a baby (even when it has grown), wearing the baby things that are
    on; a tap tickles one and it laughs its own way. The babies peek out of an open cardboard box, in up to three rows;
    `butz` stands behind the box at its right end, looking over them. */
export function PetBox({ maxW, butz }: { maxW: number; butz?: { size: number; node: ReactNode } }) {
  const p = useProfile()!;
  const { s } = useLayout();
  const [tickled, setTickled] = useState<Record<string, number>>({});
  const mine = PETS.filter((pet) => p.pets.pets[pet.id]);
  if (!mine.length) return null;
  // Butz sticks out a little at the right and above the box
  const over = butz ? butz.size * 0.3 : 0, lift = butz ? butz.size * 0.5 : 0;
  maxW -= over;
  const rows = mine.length <= 4 ? 1 : mine.length <= 9 ? 2 : 3;
  // the front row has the first pets; a row behind has as many or one fewer
  const sizes = Array.from({ length: rows }, (_, r) => Math.floor(mine.length / rows) + (rows - 1 - r < mine.length % rows ? 1 : 0));
  const per = Math.max(...sizes);
  const side = s(14);
  // a baby is about 0.62 of its stage wide: they sit shoulder to shoulder (rows behind sit half a place aside)
  const places = per + (rows > 1 ? 0.5 : 0);
  const P = Math.min(s(124), (maxW - side * 2) / (places * 0.62));
  // a few babies get a smaller box
  const W = Math.min(maxW, Math.max(s(230), places * P * 0.62 + side * 2 + s(24)));
  const spacing = P * 0.62, step = P * 0.4, flapH = s(28);
  const rowTop = (r: number) => flapH - P * 0.3 + r * step;
  // the front hides only the feet: what a baby holds shows over it
  const panelTop = rowTop(rows - 1) + P * 0.9;
  const panelH = Math.max(s(58), P * 0.45);
  const H = panelTop + panelH;
  // every other row half a place aside, so each baby peeks out between the two in front of it
  const aside = (r: number) => {
    const natural = ((sizes[rows - 1] - sizes[r]) % 2) * 0.5;
    return ((((rows - 1 - r) % 2) * 0.5 - natural + 1) % 1) - (rows > 1 ? 0.25 : 0);
  };
  const babies: { pet: PetInfo; r: number; x: number }[] = [];
  let k = 0;
  for (let r = rows - 1; r >= 0; r--) {
    const n = sizes[r];
    for (let i = 0; i < n; i++) babies.push({ pet: mine[k++], r, x: W / 2 + (i - (n - 1) / 2 + aside(r)) * spacing });
  }
  const back = [...babies].sort((a, b) => a.r - b.r);
  const R = s(12);
  return (
    <View testID="pet-box" style={{ width: W + over, height: H + lift }}>
      {butz ? <View style={{ position: 'absolute', left: W + over - butz.size, top: 0 }}>{butz.node}</View> : null}
      <View style={{ position: 'absolute', left: 0, top: lift, width: W, height: H }}>
      {/* the carton's inside and its open flaps, behind the babies */}
      <Svg width={W} height={panelTop + s(6)} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={`M${s(10)},${flapH} L0,${s(5)} L${W * 0.47},0 L${W * 0.5},${flapH} Z`} fill="#D29A5E" stroke="#8D5A2B" strokeWidth={s(2.5)} strokeLinejoin="round" />
        <Path d={`M${W - s(10)},${flapH} L${W},${s(5)} L${W * 0.53},0 L${W * 0.5},${flapH} Z`} fill="#D29A5E" stroke="#8D5A2B" strokeWidth={s(2.5)} strokeLinejoin="round" />
        <Rect x={s(10)} y={flapH} width={W - s(20)} height={panelTop - flapH + s(6)} fill="#A8743F" stroke="#7A4E24" strokeWidth={s(2.5)} />
        <Rect x={s(10)} y={flapH} width={W - s(20)} height={s(8)} fill="#8F5F30" />
      </Svg>
      {back.map(({ pet, r, x }) => {
        const st = p.pets.pets[pet.id];
        const n = tickled[pet.id];
        return (
          <View key={pet.id} pointerEvents="none" style={{ position: 'absolute', left: x - P / 2, top: rowTop(r) }}>
            <PetStage id={pet.id} stage={0} size={P} tappable={false} act={n ? { kind: 'tickle', n } : null} outfit={worn(pet.id, st, 0)} />
          </View>
        );
      })}
      {/* the front of the carton: a handle hole, air holes and paw prints */}
      <Svg width={W} height={panelH} style={{ position: 'absolute', left: 0, top: panelTop }} pointerEvents="none">
        <Path d={`M0,0 H${W} V${panelH - R} Q${W},${panelH} ${W - R},${panelH} H${R} Q0,${panelH} 0,${panelH - R} Z`} fill="#D9A066" stroke="#8D5A2B" strokeWidth={s(3)} strokeLinejoin="round" />
        <Rect x={0} y={0} width={W} height={s(8)} fill="#C68A4C" stroke="#8D5A2B" strokeWidth={s(2)} />
        <Rect x={W * 0.4} y={panelH * 0.3} width={W * 0.2} height={panelH * 0.17} rx={panelH * 0.085} fill="#6D4320" />
        {[0.1, 0.16, 0.22, 0.78, 0.84, 0.9].map((fx) => <Circle key={fx} cx={W * fx} cy={panelH * 0.38} r={s(3.5)} fill="#6D4320" />)}
        {paw(W * 0.16, panelH * 0.72, s(10), 'p1')}{paw(W * 0.84, panelH * 0.72, s(10), 'p2')}
        <Path d={`M${W / 2},${panelH * 0.86} C${W / 2 - s(13)},${panelH * 0.74} ${W / 2 - s(6)},${panelH * 0.6} ${W / 2},${panelH * 0.68} C${W / 2 + s(6)},${panelH * 0.6} ${W / 2 + s(13)},${panelH * 0.74} ${W / 2},${panelH * 0.86} Z`} fill="#E57373" />
      </Svg>
      {/* where a tap tickles each baby: its head and body that show (front rows on top) */}
      {back.map(({ pet, r, x }) => (
        <Pressable key={pet.id} testID={'box-pet-' + pet.id} accessibilityRole="button" accessibilityLabel={PACK.petName(pet.id)}
          onPress={() => setTickled((t) => ({ ...t, [pet.id]: Date.now() }))}
          style={{ position: 'absolute', left: x - spacing / 2, top: rowTop(r) + P * 0.36, width: spacing, height: r < rows - 1 ? step : H - (rowTop(r) + P * 0.36) }} />
      ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ the collection: החיות שלי */

/** A golden pet's card frame: gold all round, so the golden eggs and pets stand out. */
const GOLD_CARD = { borderColor: '#D9A400', borderWidth: 4, backgroundColor: '#FFF4CC' };

function PetCard({ pet, index }: { pet: PetInfo; index: number }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const status = petStatus(p.pets, pet.id);
  const rot = useWobble(status === 'egg');
  const W = s(150), H = s(205);
  const badge = (e: string) => <Text style={{ position: 'absolute', top: s(6), right: s(8), fontSize: s(22) }}>{e}</Text>;
  if (status === 'mine') {
    const st = p.pets.pets[pet.id];
    return (
      <Pressable testID={'pet-card-' + pet.id} accessibilityLabel={PACK.petName(pet.id)} onPress={() => go({ name: 'pet', id: pet.id })}>
        <Card color={pet.color} style={[{ width: W, height: H, alignItems: 'center', justifyContent: 'flex-end', gap: s(4), padding: s(8) }, pet.gold ? { ...GOLD_CARD, borderWidth: s(4) } : null]}>
          <PetStage id={pet.id} stage={st.stage} size={s(130)} tappable={false} shell outfit={worn(pet.id, st)} />
          <Txt size={20} font="read">{PACK.petName(pet.id)}</Txt>
          {badge('🐾')}
        </Card>
      </Pressable>
    );
  }
  if (status === 'egg') {
    return (
      <Card color="#FFF8E1" style={[{ width: W, height: H, alignItems: 'center', justifyContent: 'space-between', padding: s(8) }, pet.gold ? { ...GOLD_CARD, borderWidth: s(4) } : null]}>
        <View testID={'egg-ready-' + pet.id} style={{ alignItems: 'center' }}>
          <Animated.View style={{ transform: [{ rotate: rot }] }}>{pet.gold ? <GoldEgg id={pet.id} size={s(80)} /> : <Sprite id={pet.id} kind="egg" size={s(80)} />}</Animated.View>
          <Txt size={15} font="read">{g(PACK.PET_SAY.yourEgg, p.gender)}</Txt>
          <Txt size={14} font="read" color={pal.soft}>{PACK.PET_SAY.letsHatch}</Txt>
        </View>
        {/* it hatches on its own page */}
        <Big label={PACK.PET_SAY.hatch} size="s" color={pal.green} glow onPress={() => go({ name: 'pet', id: pet.id })} testID={'hatch-' + pet.id} />
        {badge('🐣')}
      </Card>
    );
  }
  // locked: only the next egg shows the high score that opens it (not how much is missing); later ones show a lock
  const next = index === eggsOpen(p.pets.points);
  return (
    <Card color="#ECE7F3" style={{ width: W, height: H, alignItems: 'center', justifyContent: 'center', gap: s(8), padding: s(8) }}>
      <View testID={'egg-locked-' + pet.id} accessibilityLabel={next ? PACK.PET_SAY.egg : PACK.PET_SAY.locked}><Sprite id={pet.id} kind="egg" size={s(92)} dim /></View>
      {next ? (
        <View testID={'egg-need-' + pet.id} style={{ flexDirection: ROW, alignItems: 'center', gap: s(4) }}>
          <Text style={{ fontSize: s(20) }}>🏆</Text>
          <Txt size={24} font="uiHeavy">{EGG_POINTS[index]}</Txt>
        </View>
      ) : <Text testID={'egg-lock-' + pet.id} style={{ fontSize: s(26), lineHeight: s(34) }}>🔒</Text>}
      {next ? badge('🥚') : null}
    </Card>
  );
}

export function PetsScreen() {
  const p = useProfile()!;
  const { s } = useLayout();
  // a golden egg tapped: how to earn gold coins (`need`: its price when there are too few)
  const [info, setInfo] = useState<{ locked: boolean; need?: number } | null>(null);
  // the child sees the new eggs here: no more "ביצה חדשה!" for them
  useEffect(() => { if (untoldEggs(p.pets)) updateProfile((pp) => tellEggs(pp.pets)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Screen testID="pets" bg="#F6F0FF">
      <TopBar onClose={home} closeEmoji="🏠" stars={p.wallet.stars} gold={p.wallet.gold ?? 0}>
        <Txt size={26} font="read">{PACK.PET_SAY.title}</Txt>
      </TopBar>
      {/* the high score that opens the eggs */}
      <View style={{ alignItems: 'center' }}><PointsPill n={p.pets.points} /></View>
      <ScrollView contentContainerStyle={{ flexDirection: ROW, flexWrap: 'wrap', justifyContent: 'center', gap: s(12), padding: s(12) }}>
        {REGULAR.map((pet, i) => <PetCard key={pet.id} pet={pet} index={i} />)}
        {GOLDEN.map((pet) => (petStatus(p.pets, pet.id) === 'mine' || petStatus(p.pets, pet.id) === 'egg'
          ? <PetCard key={pet.id} pet={pet} index={-1} />
          : <GoldEggCard key={pet.id} pet={pet} onInfo={setInfo} />))}
      </ScrollView>
      {info ? <GoldInfo locked={info.locked} need={info.need} onClose={() => setInfo(null)} /> : null}
    </Screen>
  );
}

/** A golden egg not bought yet: for sale (its price in gold coins, and "Buy!") or, until the golden egg before it has
    hatched, behind a golden lock with no price. A tap on the egg says how to earn gold coins. */
function GoldEggCard({ pet, onInfo }: { pet: PetInfo; onInfo: (i: { locked: boolean; need?: number }) => void }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const shop = petStatus(p.pets, pet.id) === 'shop';
  const rot = useWobble(shop);
  const W = s(150), H = s(205);
  const buy = () => {
    let r = 'none';
    updateProfile((pp) => { r = buyEgg(pp.wallet, pp.pets, pet.id); });
    if (r === 'ok') { sfx('gold'); go({ name: 'pet', id: pet.id }); }
    else if (r === 'coins') onInfo({ locked: false, need: pet.gold });
  };
  return (
    <Card color="#FFF4CC" style={{ ...GOLD_CARD, borderWidth: s(4), width: W, height: H, alignItems: 'center', justifyContent: 'space-between', padding: s(8) }}>
      <Pressable testID={(shop ? 'gold-egg-tap-' : 'gold-lock-') + pet.id} accessibilityRole="button" accessibilityLabel={shop ? PACK.PET_SAY.egg : PACK.PET_SAY.locked}
        onPress={() => onInfo({ locked: !shop })} style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Animated.View style={{ transform: [{ rotate: rot }] }}><GoldEgg id={pet.id} size={s(shop ? 92 : 84)} dim={!shop} /></Animated.View>
        {shop ? null : (
          // a golden lock, and no price yet
          <View style={{ position: 'absolute', width: s(46), height: s(46), borderRadius: s(23), backgroundColor: '#FFD54F', borderWidth: s(3), borderColor: '#B37800', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: s(24), lineHeight: s(30) }}>🔒</Text>
          </View>
        )}
      </Pressable>
      {shop ? (
        <View style={{ alignItems: 'center', gap: s(4) }}>
          <CoinAmount n={pet.gold!} kind="gold" size={22} testID={'gold-price-' + pet.id} />
          <Big label={PACK.PET_SAY.buy} size="s" color={pal.gold} glow onPress={buy} testID={'buy-' + pet.id} />
        </View>
      ) : null}
      <Text style={{ position: 'absolute', top: s(6), right: s(8), fontSize: s(20) }}>✨</Text>
    </Card>
  );
}

/** How to earn gold coins (a golden egg tapped): a story game with no mistake gives one. A 🔊 reads it; 🎮 goes to
    the games. With too few coins it shows how many the egg needs. */
function GoldInfo({ locked, need, onClose }: { locked: boolean; need?: number; onClose: () => void }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const text = [g(PACK.PET_SAY.goldEgg, p.gender), ...(locked ? [PACK.PET_SAY.goldEggLocked] : [])];
  return (
    <Pressable onPress={onClose} accessibilityLabel={T.close} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(36,48,74,0.55)', alignItems: 'center', justifyContent: 'center', padding: s(16) }}>
      <View testID="gold-info">
        <Card color="#FFF8DC" style={{ ...GOLD_CARD, borderWidth: s(4), alignItems: 'center', gap: s(10), maxWidth: s(520) }}>
          <Coin kind="gold" size={s(64)} />
          {text.map((t) => <Txt key={t} size={22} font="read">{t}</Txt>)}
          {need ? (
            <View testID="gold-need" style={{ flexDirection: ROW, alignItems: 'center', gap: s(8) }}>
              <CoinAmount n={p.wallet.gold ?? 0} kind="gold" size={24} />
              <Txt size={24} font="uiHeavy">/</Txt>
              <CoinAmount n={need} kind="gold" size={24} />
            </View>
          ) : null}
          <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(14) }}>
            <ListenButton onPress={() => speak(text)} attention={false} size={56} testID="gold-info-listen" />
            <Big emoji="🎮" color={pal.green} onPress={() => { onClose(); go({ name: 'map' }); }} testID="gold-info-games" />
          </View>
        </Card>
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ hatching, on the pet's own page (no text while it happens) */

type Keys = [number[], number[]];
const K = (...pairs: [number, number][]): Keys => [pairs.map((q) => q[0]), pairs.map((q) => q[1])];
const HATCH_MS = 5600;

/** The egg wobbles, jumps, cracks and splits; the baby pops out and looks around. It ends where the pet then stands. */
function Hatching({ id, size: S, onDone }: { id: string; size: number; onDone: () => void }) {
  const pal = usePalette();
  const reduced = useSettings().reducedMotion;
  const pet = PET[id];
  const eh = S * 0.5;
  const ew = (eh * ART[id].egg.w) / ART[id].egg.h;
  const h = useRef(new Animated.Value(0)).current;
  const [crack, setCrack] = useState(0);
  const { parts, spawn } = useSparks(S);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const ms = reduced ? 600 : HATCH_MS;
    const at = (f: number, fn: () => void) => setTimeout(fn, f * ms);
    const timers = [
      at(0.375, () => setCrack(1)), at(0.43, () => setCrack(2)), at(0.48, () => setCrack(3)),
      // two little cracks just before the shell splits, then a "pip-pip" as the baby pops out
      at(0.52, () => sfx('hatch')),
      at(0.536, () => { if (!reduced) { spawn(pet.spark, S / 2, S - eh / 2, 10, 0.6); spawn(['✨'], S / 2, S - eh / 2, 6, 0.5); } }),
    ];
    const anim = Animated.timing(h, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: native });
    anim.start(({ finished }) => { if (finished) doneRef.current(); });
    return () => { anim.stop(); timers.forEach(clearTimeout); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const num = (k: Keys, scale = 1) => h.interpolate({ inputRange: k[0], outputRange: k[1].map((v) => v * scale) });
  const deg = (k: Keys) => h.interpolate({ inputRange: k[0], outputRange: k[1].map((v) => `${v}deg`) });
  const wob = deg(K([0, 0], [0.04, -8], [0.08, 8], [0.12, -8], [0.16, 8], [0.2, -12], [0.24, 12], [0.28, -5], [0.3, 0], [0.375, 0], [0.385, -4], [0.395, 4], [0.405, 0], [0.43, 0], [0.44, -4], [0.45, 4], [0.46, 0], [0.48, 0], [0.49, -5], [0.5, 5], [0.51, 0], [1, 0]));
  const jump = num(K([0, 0], [0.3, 0], [0.34, -0.12], [0.375, 0], [1, 0]), S);
  const whole = num(K([0, 1], [0.535, 1], [0.536, 0], [1, 0]));
  const halves = num(K([0, 0], [0.535, 0], [0.536, 1], [1, 1]));
  const top = { x: num(K([0, 0], [0.536, 0], [0.68, -0.22], [1, -0.22]), S), y: num(K([0, 0], [0.536, 0], [0.68, -0.75], [1, -0.75]), S), r: deg(K([0, 0], [0.536, 0], [0.68, -60], [1, -60])), o: num(K([0, 0], [0.535, 0], [0.536, 1], [0.6, 1], [0.68, 0], [1, 0])) };
  const baby = num(K([0, 0], [0.55, 0], [0.62, 1.15], [0.7, 1], [0.89, 1], [0.935, 1.15], [0.98, 1], [1, 1]));
  const babyY = h.interpolate({ inputRange: [0, 0.55, 0.62, 0.7, 1], outputRange: [S * 0.5, S * 0.5, -S * 0.075, 0, 0] });
  const flip = num(K([0, 1], [0.71, 1], [0.74, -1], [0.84, -1], [0.87, 1], [1, 1]));
  const flashS = num(K([0, 0.2], [0.536, 0.2], [0.65, 1.8], [1, 1.8]));
  const flashO = num(K([0, 0], [0.535, 0], [0.54, 0.9], [0.65, 0], [1, 0]));
  const eggBox = { position: 'absolute' as const, left: (S - ew) / 2, top: S - eh + S * 0.05, width: ew, height: eh };
  return (
    <View testID="hatching" accessibilityLabel={PACK.PET_SAY.hatching} style={{ width: S, height: S }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: S * 0.1, top: S * 0.2, width: S * 0.8, height: S * 0.8, borderRadius: S, backgroundColor: '#FFFFFF', opacity: flashO, transform: [{ scale: flashS }] }} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: S, height: S, transform: [{ translateY: babyY }, { scale: baby }, { scaleX: flip }] }}>
        <PetStage id={id} stage={0} size={S} tappable={false} />
      </Animated.View>
      <Animated.View style={[eggBox, { opacity: halves }]} pointerEvents="none"><EggPart id={id} height={eh} part="bottom" /></Animated.View>
      <Animated.View style={[eggBox, { opacity: whole, transform: [{ translateY: jump }, { rotate: wob }] }]} pointerEvents="none">
        {pet.gold ? <GoldEgg id={id} size={eh} /> : <Sprite id={id} kind="egg" size={eh} />}
        <EggCracks id={id} height={eh} level={crack} color={pal.yellow} />
      </Animated.View>
      <Animated.View style={[eggBox, { opacity: top.o, transform: [{ translateX: top.x }, { translateY: top.y }, { rotate: top.r }] }]} pointerEvents="none">
        <EggPart id={id} height={eh} part="top" />
      </Animated.View>
      <Sparks parts={parts} />
    </View>
  );
}

/* ------------------------------------------------------------------ a pet's own page */

/** The three looks (baby, young, grown): a look reached can be tapped to see it again; the next ones are a secret. */
function StageStrip({ pet, stage, view, onView, hidden, disabled }: { pet: PetInfo; stage: Stage; view: Stage; onView: (i: Stage) => void; hidden: boolean; disabled: boolean }) {
  const pal = usePalette();
  const { s } = useLayout();
  const names = forPet(PACK.PET_SAY.stages, pet);
  return (
    <View testID={hidden ? undefined : 'stages'} style={{ flexDirection: ROW, alignItems: 'flex-end', justifyContent: 'center', gap: s(6), opacity: hidden ? 0 : 1 }}>
      {([0, 1, 2] as Stage[]).map((i) => {
        const reached = i <= stage;
        const shown = i === view;
        return (
          <View key={i} style={{ flexDirection: ROW, alignItems: 'flex-end', gap: s(6) }}>
            {i > 0 ? <Text style={{ fontSize: s(16), color: pal.soft, marginBottom: s(22) }}>{DIR === 'rtl' ? '◀' : '▶'}</Text> : null}
            <Pressable testID={'stage-' + i} accessibilityRole="button" accessibilityLabel={names[i]} disabled={!reached || hidden || disabled} onPress={() => onView(i)}
              style={{ alignItems: 'center', borderRadius: s(14), paddingHorizontal: s(6), paddingTop: s(2), minWidth: s(54),
                backgroundColor: shown ? 'rgba(255,255,255,0.85)' : reached ? 'rgba(255,255,255,0.35)' : 'transparent', borderWidth: s(shown ? 3 : 0), borderColor: pal.glow }}>
              <View testID={i === stage && !hidden ? 'stage-now' : undefined}>
                <Sprite id={pet.id} kind={STAGE_KIND[i]} size={s(30 + i * 8)} shadow={!reached} />
              </View>
              {reached ? <Txt size={14} font="read">{names[i]}</Txt> : <Text style={{ fontSize: s(14), lineHeight: s(22) }}>🔒</Text>}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

/** A short word after something happened (never while it happens). */
function Bubble({ text }: { text: string }) {
  const pal = usePalette();
  const { s } = useLayout();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, useNativeDriver: native, bounciness: 12 }).start(); }, [v]);
  return (
    <Animated.View testID="pet-bubble" pointerEvents="none" style={{ position: 'absolute', top: s(4), alignSelf: 'center', transform: [{ scale: v }],
      backgroundColor: '#FFFFFF', borderRadius: s(22), borderWidth: s(3), borderColor: pal.line, paddingHorizontal: s(16), paddingVertical: s(6) }}>
      <Txt size={28} font="read">{text}</Txt>
    </Animated.View>
  );
}

/** A small price (or ✅ / ✓) at a button's corner. */
function Tag({ text, color }: { text: string; color: string }) {
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <View style={{ position: 'absolute', top: -s(10), left: -s(10), backgroundColor: color, borderRadius: s(14), borderWidth: s(2), borderColor: pal.line, paddingHorizontal: s(7) }}>
      <Txt size={15} font="uiHeavy">{text}</Txt>
    </View>
  );
}

/** A price at a button's corner, with its coin: silver, or gold for a golden pet. */
function PriceTag({ n, gold }: { n: number; gold: boolean }) {
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <View style={{ position: 'absolute', top: -s(10), left: -s(10), backgroundColor: gold ? '#FFE7A0' : '#E8EDF2', borderRadius: s(14), borderWidth: s(2), borderColor: gold ? '#C98A00' : pal.line, paddingHorizontal: s(6), paddingVertical: s(1) }}>
      <CoinAmount n={n} kind={gold ? 'gold' : 'silver'} size={15} />
    </View>
  );
}

/** The food or the toy, always with its price; ✅ once this stage has had enough of it (closed until it grows). */
function CareButton({ id, kind, label, price, done, onPress, disabled, testID }: { id: string; kind: 'food' | 'toy'; label: string; price: number; done: boolean; onPress: () => void; disabled: boolean; testID: string }) {
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled || done}
      style={{ alignItems: 'center', gap: s(2), backgroundColor: '#FFFFFF', borderRadius: s(24), borderWidth: s(3), borderColor: pal.line, paddingHorizontal: s(14), paddingVertical: s(8), opacity: disabled || done ? 0.5 : 1,
        shadowColor: pal.line, shadowOffset: { width: 0, height: s(4) }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 }}>
      <Sprite id={id} kind={kind} size={s(58)} />
      <Txt size={20} font="read">{label}</Txt>
      <View testID={testID + '-tag'} style={{ marginTop: s(8) }}>{done ? <Tag text="✅" color="#FFFFFF" /> : <PriceTag n={price} gold={isGolden(id)} />}</View>
    </Pressable>
  );
}

/** A thing for one of the looks of a grown pet: its price until bought, then ✓ while it is worn (a tap takes it off or on). */
function OutfitButton({ pet, item, owned, on, onPress, disabled }: { pet: string; item: OutfitItem; owned: boolean; on: boolean; onPress: () => void; disabled: boolean }) {
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <Pressable testID={'wear-' + item.id} accessibilityRole="button" accessibilityLabel={PACK.outfitName(pet, item.kind, item.id)} accessibilityState={{ selected: on }} onPress={onPress} disabled={disabled}
      style={{ alignItems: 'center', justifyContent: 'center', gap: s(2), width: s(92), minHeight: s(104), backgroundColor: on ? '#E9FBEF' : '#FFFFFF', borderRadius: s(20), borderWidth: s(3), borderColor: on ? pal.green : pal.line,
        paddingVertical: s(6), paddingHorizontal: s(4), opacity: disabled ? 0.5 : 1, shadowColor: pal.line, shadowOffset: { width: 0, height: s(4) }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 }}>
      <View style={{ height: s(46), justifyContent: 'center' }}><ClothesIcon pet={pet} kind={item.kind} size={s(46)} /></View>
      <Txt size={15} font="read" lines={2}>{PACK.outfitName(pet, item.kind, item.id)}</Txt>
      {!owned ? <View testID={`wear-${item.id}-price`} style={{ marginTop: s(8) }}><PriceTag n={item.price} gold={!!item.gold} /></View> : on ? <Tag text="✓" color="#B9F6CA" /> : null}
    </Pressable>
  );
}

export function PetScreen({ id }: { id: string }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s, landscape } = useLayout();
  const pet = PET[id];
  const status = pet ? petStatus(p.pets, id) : 'locked';
  const st = p.pets.pets[id];
  // an egg that is open but not hatched yet hatches right here (the child tapped "לבקוע!")
  const [hatching, setHatching] = useState(status === 'egg');
  const [hello, setHello] = useState(false);
  const [act, setAct] = useState<PetAct | null>(null);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [bubble, setBubble] = useState<{ text: string; n: number } | null>(null);
  const [grew, setGrew] = useState(false);
  const [noStars, setNoStars] = useState(false);
  const [gone, setGone] = useState(false);
  // a younger look the child chose to see again in the strip (null = as it is now)
  const [view, setView] = useState<Stage | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { if (status === 'locked' || status === 'shop') back(); }, [status]);
  useEffect(() => () => clearTimeout(bubbleTimer.current), []);
  useEffect(() => { if (!gone) return; const tm = setTimeout(() => setGone(false), 2200); return () => clearTimeout(tm); }, [gone]);
  if (!pet || status === 'locked' || (!st && !hatching)) return null;

  const busy = !!act || grew || hatching || hello;
  const say = (text: string) => {
    setBubble({ text, n: Date.now() });
    clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(null), 1700);
  };
  const hatched = () => {
    updateProfile((pp) => hatch(pp.pets, id));
    setHatching(false);
    setHello(true);
  };
  // a tap pays (always the price on the button) and the pet eats or plays at once
  const start = (kind: 'feed' | 'play') => {
    if (busy) return;
    let r = 'none';
    updateProfile((pp) => { r = pay(pp.wallet, pp.pets, id, kind === 'feed' ? 'food' : 'toy'); });
    if (r === 'stars') { setNoStars(true); return; }
    if (r !== 'ok') return;
    setView(null);
    setBubble(null);
    setAct({ kind, n: Date.now() });
  };
  // a grown pet's clothes: the first tap buys and puts on, later taps take off and put on again
  const wear = (item: string) => {
    if (busy) return;
    let r = 'none';
    updateProfile((pp) => { r = dress(pp.wallet, pp.pets, id, item); });
    if (r === 'stars') { setNoStars(true); return; }
    // only buying is celebrated; put back on, the thing just floats back onto the pet (owner, 2 Dec 2026)
    if (r === 'bought') { setBubble(null); setAct({ kind: 'wear', n: Date.now(), item }); }
  };
  const onDone = (kind: PetAct['kind']) => {
    if (kind === 'grow') { setAct(null); setGrew(true); return; }
    if (kind === 'wear') { setAct(null); say(forPet(PACK.PET_SAY.fancy, pet)); return; }
    const before = st.stage;
    let res: CareResult = { ok: false };
    updateProfile((pp) => { res = kind === 'feed' ? feed(pp.pets, id) : play(pp.pets, id); });
    const r = res as CareResult;
    if (r.ok && r.grew) { setAct({ kind: 'grow', n: Date.now(), from: before, to: (before + 1) as Stage }); return; }
    setAct(null);
    const after = current()?.pets.pets[id];
    const rowDone = r.ok && !!after && !canCare(after, kind === 'feed' ? 'food' : 'toy');
    say(rowDone ? PACK.PET_SAY.nice : kind === 'feed' ? pick([...PACK.PET_SAY.yum, ...PACK.PET_SAY.eating]) : pick(PACK.PET_SAY.fun));
    const w = current()?.wallet;
    if ((pet.gold ? w?.gold ?? 0 : w?.stars ?? 0) === 0) setGone(true);
  };

  const stage = (act?.kind === 'grow' ? act.to : st?.stage ?? 0) as Stage;
  const shown = view ?? stage;
  const goal = st ? growGoal(st) : null;
  // the pet fills the room it gets (phone, tablet, landscape); the side panel keeps its size so it never jumps
  const size = area ? Math.min(area.w * 0.85, area.h * 0.92, s(420)) : 0;
  const row = (kind: 'food' | 'toy', have: number, need: number, testID: string) => (
    <View testID={testID} style={{ flexDirection: ROW, alignItems: 'center', gap: s(6) }}>
      <Sprite id={id} kind={kind} size={s(34)} />
      <Txt size={22} font="uiHeavy">{`${have}/${need}`}</Txt>
      {have >= need ? <Text style={{ fontSize: s(20) }}>✅</Text> : null}
    </View>
  );
  return (
    <Screen testID="pet" bg={pet.color}>
      <TopBar onClose={back} closeEmoji="↩️" stars={pet.gold ? undefined : p.wallet.stars} gold={pet.gold ? p.wallet.gold ?? 0 : undefined}>
        {hatching ? null : <Txt size={28} font="read">{PACK.petName(pet.id)}</Txt>}
      </TopBar>
      <View style={{ flex: 1, flexDirection: landscape ? ROW : 'column' }}>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <StageStrip pet={pet} stage={stage} view={shown} onView={(i) => setView(i === stage ? null : i)} hidden={hatching} disabled={busy} />
          <View style={{ flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}
            onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            {size ? (
              <View style={{ width: size, height: size }}>
                {hatching ? (
                  <>
                    <View style={{ position: 'absolute', bottom: -size * 0.03, left: size * 0.15, width: size * 0.7, height: size * 0.1, borderRadius: size, backgroundColor: 'rgba(36,48,74,0.10)' }} />
                    <Hatching id={id} size={size} onDone={hatched} />
                  </>
                ) : (
                  // a younger look shown again pops in on its own (no food or toys there; it can be dressed)
                  <PetStage key={view === null ? 'now' : 'look' + view} id={id} stage={shown} size={size} act={view === null || act?.kind === 'wear' ? act : null} onDone={onDone} shell enter
                    outfit={worn(id, st, shown)} testID="pet-stage" />
                )}
              </View>
            ) : null}
            {bubble ? <Bubble key={bubble.n} text={bubble.text} /> : null}
          </View>
        </View>
        <View style={{ alignItems: 'center', justifyContent: 'center', gap: s(10), padding: s(12), ...(landscape ? { width: s(330) } : { minHeight: s(240) }) }}>
          {hatching ? null : hello ? (
            <View testID="hello" style={{ alignItems: 'center', gap: s(6) }}>
              <Txt size={34} font="read">{g(forPet(PACK.PET_SAY.cute, pet), p.gender)}</Txt>
              <Txt size={22} font="read">{g(forPet(PACK.PET_SAY.newFriend, pet), p.gender)}</Txt>
              <Big label={PACK.PET_SAY.letsGo} color={pal.green} glow onPress={() => setHello(false)} testID="hatch-done" />
            </View>
          ) : st.stage === 2 ? (
            // grown: clothes instead of food and toys
            <View testID="outfit" style={{ flexDirection: ROW, flexWrap: 'wrap', justifyContent: 'center', gap: s(12), maxWidth: s(330) }}>
              {OUTFITS[id][shown].map((o) => (
                <OutfitButton key={o.id} pet={id} item={o} owned={!!st.outfit && o.id in st.outfit} on={!!st.outfit?.[o.id]} onPress={() => wear(o.id)} disabled={busy} />
              ))}
            </View>
          ) : (
            <>
              {goal && !grew ? (
                <View style={{ alignItems: 'center', gap: s(2) }}>
                  {/* the pet's own food and toy show how much is still needed to grow */}
                  <View testID="progress" style={{ flexDirection: ROW, gap: s(22), backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: s(20), paddingHorizontal: s(16), paddingVertical: s(4) }}>
                    {row('food', st.fed, goal.food, 'progress-food')}
                    {row('toy', st.played, goal.play, 'progress-play')}
                  </View>
                  <Txt size={17} font="read" color={pal.soft}>{PACK.PET_SAY.almost}</Txt>
                </View>
              ) : null}
              <View style={{ flexDirection: ROW, justifyContent: 'center', gap: s(18) }}>
                <CareButton id={id} kind="food" label={PACK.PET_SAY.feed} price={carePrice(id, 'food')} done={!canCare(st, 'food')} onPress={() => start('feed')} disabled={busy} testID="pet-feed" />
                <CareButton id={id} kind="toy" label={PACK.PET_SAY.play} price={carePrice(id, 'toy')} done={!canCare(st, 'toy')} onPress={() => start('play')} disabled={busy} testID="pet-play" />
              </View>
            </>
          )}
        </View>
      </View>
      {grew ? <GrewOverlay pet={pet} stage={st.stage} gender={p.gender} onClose={() => setGrew(false)} /> : null}
      {noStars ? <NoStars gold={!!pet.gold} onClose={() => setNoStars(false)} /> : null}
      {gone ? (
        <View pointerEvents="none" testID="stars-gone" style={{ position: 'absolute', top: s(70), alignSelf: 'center', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: s(18), borderWidth: s(3), borderColor: pal.line, paddingHorizontal: s(14), paddingVertical: s(6) }}>
          <Txt size={20} font="read">{PACK.PET_SAY.allStarsGone}</Txt>
          <Txt size={16} font="read" color={pal.soft}>{PACK.PET_SAY.goOn}</Txt>
        </View>
      ) : null}
    </Screen>
  );
}

function GrewOverlay({ pet, stage, gender, onClose }: { pet: PetInfo; stage: Stage; gender: Gender; onClose: () => void }) {
  const pal = usePalette();
  const { s, short, landscape } = useLayout();
  // all grown up (its clothes are open now): a gentle chime as the card comes
  useEffect(() => { if (stage === 2) sfx('grown'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View testID="grew" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(36,48,74,0.55)', alignItems: 'center', justifyContent: 'center' }}>
      <Card color={pet.color} style={{ flexDirection: landscape ? ROW : 'column', alignItems: 'center', gap: s(10), paddingHorizontal: s(24) }}>
        <PetStage id={pet.id} stage={stage} size={Math.min(s(220), short * 0.4)} />
        <View style={{ alignItems: 'center', gap: s(8) }}>
          <Txt size={34} font="read">{`${PACK.PET_SAY.grew[1]} ${PACK.PET_SAY.grew[0]}`}</Txt>
          <Txt size={24} font="read">{g(forPet(PACK.PET_SAY.big, pet), gender)}</Txt>
          {/* grown up: the clothes it can get now */}
          {stage === 2 ? <View style={{ flexDirection: ROW, gap: s(8) }}>{OUTFITS[pet.id][2].map((o) => <ClothesIcon key={o.id} pet={pet.id} kind={o.kind} size={s(34)} />)}</View> : null}
          <Big label={PACK.PET_SAY.yay} color={pal.green} glow onPress={onClose} testID="grew-ok" />
        </View>
      </Card>
    </View>
  );
}

/** Too few coins: nothing is bought, and the way to earn more is one tap away (no scary message). A golden pet's (gold
    coins) also says how gold coins are earned. */
function NoStars({ gold, onClose }: { gold: boolean; onClose: () => void }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <Pressable onPress={onClose} accessibilityLabel={T.close} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(36,48,74,0.55)', alignItems: 'center', justifyContent: 'center' }}>
      <View testID="no-stars">
        <Card style={{ alignItems: 'center', gap: s(8), maxWidth: s(520) }}>
          <View style={{ opacity: 0.6 }}><Coin kind={gold ? 'gold' : 'silver'} size={s(54)} /></View>
          <Txt size={26} font="read">{PACK.PET_SAY.noStars}</Txt>
          {gold ? <Txt size={20} font="read" color={pal.soft}>{g(PACK.PET_SAY.goldEgg, p.gender)}</Txt> : null}
          <Big emoji="🎮" color={pal.green} onPress={() => { onClose(); go({ name: 'map' }); }} testID="earn-stars" />
        </Card>
      </View>
    </Pressable>
  );
}
