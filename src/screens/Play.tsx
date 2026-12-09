/* Play: one game chosen on the map; the end screen (stars, points, the way to the pets); the playful starting check
   (Hebrew only: new children start in Hebrew). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { GameHost, type SessionResult } from '../games/GameHost';
import { Mechanic, type HostItem } from '../games/mechanics';
import { GAME, type GameId } from '../engine/curriculum';
import { answerPlacement, currentItem, startPlacement, type PlacementState } from '../engine/placement';
import { STARS, storyLeft } from '../engine/economy';
import { eggWaiting as anEggWaits, untoldEggs } from '../engine/pets';
import { EggIcon, NewEggCard } from './Pets';
import { makeRng } from '../engine/rng';
import { SAY, g } from '../engine/phrases';
import { back, home, isLocked, knownFor, learnerOf, replace, updateProfile, useProfile, useRoute } from '../state/store';
import { Big, Burst, Card, CoinAmount, Dots, ListenButton, Screen, TopBar, Txt } from '../ui/kit';
import { Butz } from '../ui/Butz';
import { ROW, useLayout, usePalette } from '../ui/theme';
import { P, T } from '../ui/i18n';
import { RATE, say, stopSpeech } from '../services/speech';
import { sfx } from '../services/sfx';

export function Play({ game }: { game: string }) {
  const p = useProfile()!;
  const [result, setResult] = useState<SessionResult | null>(null);
  const [run, setRun] = useState(0);
  const plan = useMemo(() => {
    const spine = P.lang === 'he' && p.spine?.length ? p.spine : P.spine;
    return P.GAME[game] && !isLocked(p, game) ? [P.openPlaySpec(game as GameId, learnerOf(p), knownFor(p), makeRng(), spine)] : [];
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  if (Platform.OS === 'web') (globalThis as any).__butzPlan = plan;
  useEffect(() => { if (!plan.length) back(); }, [plan]);
  if (result) return <SessionEnd result={result} again={() => { setResult(null); setRun((r) => r + 1); }} />;
  if (!plan.length) return null;
  return <GameHost key={run} plan={plan} onFinish={setResult} onExit={() => { stopSpeech(); back(); }} />;
}

function SessionEnd({ result, again }: { result: SessionResult; again: () => void }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s, short } = useLayout();
  const [burst] = useState(1);
  const said = useRef(false);
  const won = result.stars > 0;
  // nothing won: only "nice try" (owner, 7 Dec 2026), never why; the penalty after three story quits says why
  const [noneId, none] = result.lost ? ['prize-lost', P.SAY.prizeLost] : ['nice-try', P.SAY.niceTry];
  // an egg the child can hatch (a new one, or one still waiting) makes the pets button glow
  const eggWaiting = untoldEggs(p.pets) > 0 || anEggWaits(p.pets);
  // this game's point opened a new egg: "ביצה חדשה!" right away
  const newEgg = result.points > 0 && untoldEggs(p.pets) > 0;
  if (!said.current) {
    said.current = true;
    if (won) sfx('win');
    if (p.settings.autoSpeak) say(g(!won ? none : result.early ? P.SAY.sessionEndEarly : P.SAY.sessionEnd, p.gender), { rate: RATE.talk });
  }
  return (
    <Screen testID="session-end">
      <TopBar onClose={home} closeEmoji="🏠" stars={p.wallet.stars} gold={result.gold || p.wallet.gold ? p.wallet.gold ?? 0 : undefined} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-evenly', padding: s(14) }}>
        {/* tapping Butz explains the coins and the points (owner, 3 Dec 2026: no 👂 button here) */}
        <Pressable testID="help" accessibilityRole="button" accessibilityLabel={T.explain} onPress={() => say(g(P.SAY.sessionEndHelp, p.gender))}>
          <Butz size={Math.min(s(200), short * 0.4)} mood={won ? 'cheer' : 'happy'} />
        </Pressable>
        {won ? (
          <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(22), flexWrap: 'wrap', justifyContent: 'center' }}>
            <CoinAmount n={result.stars} plus size={44} testID="session-stars" />
            {result.points ? <View testID="session-points"><Txt size={44} font="uiHeavy">{`+${result.points} 🏆`}</Txt></View> : null}
            {result.gold ? <CoinAmount n={result.gold} kind="gold" plus size={44} testID="session-gold" /> : null}
          </View>
        ) : <View testID={noneId} style={{ maxWidth: s(560), paddingHorizontal: s(12) }}><Txt size={26} font="read">{g(none, p.gender)}</Txt></View>}
        {newEgg ? <NewEggCard gender={p.gender} /> : null}
        <View style={{ flexDirection: ROW, gap: s(14), flexWrap: 'wrap', justifyContent: 'center' }}>
          <Big label={P.PET_SAY.home} icon={<EggIcon size={s(40)} wobble={eggWaiting} />} color={pal.purple} glow={eggWaiting} onPress={() => replace({ name: 'pets' })} testID="end-pets" />
          <Big label={T.more} emoji="▶️" color={pal.green} onPress={again} testID="again" />
          <Big emoji="🏠" color={pal.blue} onPress={home} testID="home-btn" />
        </View>
      </View>
      {won ? <Burst run={burst} emojis={result.gold ? ['✨', '🎉', '🌟', '🏆'] : ['✨', '🎉', '⭐', '🏆']} /> : null}
    </Screen>
  );
}

/* ------------------------------------------------------------------ story games left before their end (owner, 5 Dec 2026) */

/** Over every screen: a story game that was on when the child is no longer playing was left before its end (✕, the back
    button, or the app closed). The third time in a row, a message says the next story won gives no points. */
export function QuitNotice() {
  const r = useRoute();
  const p = useProfile();
  const pal = usePalette();
  const { s, short } = useLayout();
  const left = !!p?.wallet.storyOpen && r.name !== 'play';
  useEffect(() => { if (left) updateProfile((q) => { storyLeft(q.wallet); }); }, [left]);
  if (!p?.wallet.quitNotice || r.name === 'play') return null;
  const text = g(P.SAY.quitWarn, p.gender);
  const close = () => { stopSpeech(); updateProfile((q) => { q.wallet.quitNotice = false; }); };
  return (
    <Pressable onPress={close} accessibilityLabel={T.close} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(36,48,74,0.55)', alignItems: 'center', justifyContent: 'center', padding: s(16) }}>
      <View testID="quit-notice">
        <Card style={{ alignItems: 'center', gap: s(12), maxWidth: s(540) }}>
          <Butz size={Math.min(s(130), short * 0.26)} mood="think" />
          <Txt size={24} font="read">{text}</Txt>
          <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(14) }}>
            <ListenButton onPress={() => say(text, { rate: RATE.talk })} attention={false} size={56} testID="quit-notice-listen" />
            <Big label={T.gotIt} emoji="👍" color={pal.green} onPress={close} testID="quit-ok" />
          </View>
        </Card>
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ playful starting check (SPEC §7.1) */

export function Placement() {
  const p = useProfile()!;
  const pal = usePalette();
  const { s, short } = useLayout();
  const rng = useMemo(() => makeRng(), []);
  const ctx = () => ({ learner: p.learner, known: knownFor(p), rng, fewerChoices: false, audioBad: new Set(p.audioBad) });
  const st = useRef<PlacementState | null>(null);
  const [stage, setStage] = useState<'intro' | 'play' | 'done'>('intro');
  const [, force] = useState(0);
  const [locked, setLocked] = useState(false);
  const item = st.current ? (currentItem(st.current) as HostItem | undefined) : undefined;
  if (Platform.OS === 'web') (globalThis as any).__butzGame = { item, phase: stage === 'play' ? 'play' : stage, game: item?.game };

  const auto = p.settings.autoSpeak;
  const speakItem = (it: HostItem | undefined) => {
    if (!it) return;
    say([...(it.say ?? []), ...(it.nameOptions ? it.options.map((o) => o.say) : [])], { rate: RATE.stimulus, gap: 150 });
  };
  const begin = () => {
    stopSpeech();
    st.current = startPlacement(ctx());
    setStage('play');
    if (auto) speakItem(currentItem(st.current));
  };
  const answer = async (ok: boolean) => {
    if (!st.current || locked) return;
    setLocked(true);
    if (ok) sfx('correct');
    if (auto) await say(g(ok ? SAY.placementOk : SAY.placementNext, p.gender), { rate: RATE.talk });
    else await new Promise((r) => setTimeout(r, 450));
    updateProfile((pp) => answerPlacement(st.current!, pp.learner, { ...ctx(), known: knownFor(pp) }, ok, Date.now()));
    setLocked(false);
    const next = currentItem(st.current);
    if (!next) {
      updateProfile((pp) => { pp.wallet.stars += STARS.placement; });
      setStage('done');
      sfx('win');
      if (auto) say(g(SAY.placementDone, p.gender), { rate: RATE.talk });
    } else {
      force((x) => x + 1);
      if (auto) speakItem(next);
    }
  };

  if (stage === 'intro') {
    return (
      <Screen testID="placement-intro">
        <TopBar onClose={home} closeEmoji="🏠" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-evenly' }}>
          <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(12) }}>
            <Butz size={Math.min(s(200), short * 0.42)} mood="talk" />
          </View>
          <View testID="placement-text" style={{ maxWidth: s(640), paddingHorizontal: s(12) }}><Txt size={24} font="read">{g(SAY.placementHelp, p.gender)}</Txt></View>
          <Big label={p.gender === 'girl' ? 'בּוֹאִי נְשַׂחֵק!' : 'בּוֹא נְשַׂחֵק!'} emoji="▶️" size="xl" color={pal.green} onPress={begin} testID="placement-start" glow />
        </View>
      </Screen>
    );
  }
  if (stage === 'done' || !item) {
    return (
      <Screen testID="placement-done">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-evenly' }}>
          <Butz size={Math.min(s(200), short * 0.42)} mood="cheer" />
          <CoinAmount n={STARS.placement} plus size={44} />
          <Big label="יוֹצְאִים לַהַרְפַּתְקָה!" emoji="▶️" size="l" color={pal.green} onPress={() => replace({ name: 'map' })} testID="placement-continue" />
        </View>
        <Burst run={1} />
      </Screen>
    );
  }
  const total = 22;
  return (
    <Screen testID="placement">
      <TopBar onClose={home} closeEmoji="🏠">
        <Dots n={Math.min(10, total)} i={Math.min(9, Math.floor((st.current!.total / total) * 10))} />
      </TopBar>
      <View style={{ flexDirection: ROW, alignItems: 'center', justifyContent: 'center', gap: s(8) }}>
        <Text style={{ fontSize: s(26) }}>{GAME[item.game].icon}</Text>
        <Txt size={18} font="uiMed" color={pal.soft}>{GAME[item.game].name}</Txt>
        {item.say?.length || item.nameOptions ? <ListenButton key={'listen-' + st.current!.total} onPress={() => speakItem(item)} size={50} attention={!auto} /> : null}
      </View>
      <View testID="instruction" style={{ paddingHorizontal: s(14) }}><Txt size={18} font="read" color={pal.soft} lines={3}>{GAME[item.game].mission[p.gender === 'girl' ? 1 : 0]}</Txt></View>
      <View style={{ flex: 1, padding: s(10) }}>
        <Mechanic key={item.id + ':' + st.current!.total} item={item} help={0} easy={false} highlight={null} known={knownFor(p)} auto={auto}
          onRight={async () => { await answer(true); }} onWrong={() => { answer(false); }} onNext={() => answer(true)}
          replay={() => speakItem(item)} />
      </View>
    </Screen>
  );
}
