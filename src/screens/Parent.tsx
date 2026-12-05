/* Parents area (owner request, 27 Nov 2026): ⚙️ on Home → a multiplication question (both numbers 6–9) → one simple
   screen: time played today, the week at a glance, and per game a colour (doing well / practising / finding it hard),
   the hidden level, and "צפה בדוגמה" (an example at the child's current level, nothing is recorded).
   Owner, 3 Dec 2026: the language the child plays in (Hebrew or English) at the top, and a lock on every game (a locked
   game is not in the games list; one stays open). Grown-up text is plain (no nikud), in the child's language. */
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { GameId } from '../engine/curriculum';
import type { Item } from '../engine/generators';
import { parentSummary, type GameStatus } from '../engine/report';
import { gameLevel, maxLevel } from '../engine/learner';
import { makeRng } from '../engine/rng';
import { LANGS, PACKS, type Lang } from '../engine/pack';
import { back, go, home, isLocked, knownFor, learnerOf, replace, setLanguage, toggleLock, useProfile, type Profile } from '../state/store';
import { Big, Card, CoinAmount, Screen, TopBar, Txt } from '../ui/kit';
import { ROW, useLayout, usePalette } from '../ui/theme';
import { LANG, P, T } from '../ui/i18n';
import { stopSpeech } from '../services/speech';
import { flatten } from '../games/GameHost';
import { Mechanic, type HostItem } from '../games/mechanics';
import type { Gender } from '../engine/phrases';

/* ------------------------------------------------------------------ gate */

const newQuestion = (): [number, number] => {
  const a = 6 + Math.floor(Math.random() * 4);
  let b = 6 + Math.floor(Math.random() * 4);
  while (b === a) b = 6 + Math.floor(Math.random() * 4);
  return [a, b];
};

export function Gate() {
  const pal = usePalette();
  const { s } = useLayout();
  const [q, setQ] = useState(newQuestion);
  const [ans, setAns] = useState('');
  const [bad, setBad] = useState(false);
  const check = () => {
    if (!ans) return;
    if (Number(ans) === q[0] * q[1]) { replace({ name: 'parent' }); return; }
    setBad(true);
    setAns('');
    setQ(newQuestion());
  };
  const press = (k: string) => {
    if (k === '⌫') setAns((x) => x.slice(0, -1));
    else if (k === '✓') check();
    else { setBad(false); setAns((x) => (x.length < 3 ? x + k : x)); }
  };
  const key = s(64);
  return (
    <Screen testID="gate">
      <TopBar onClose={home} closeEmoji="🏠" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: s(16), padding: s(12) }}>
        <Txt size={26} font="uiHeavy">{T.gateTitle}</Txt>
        <Txt size={18} font="uiMed" color={pal.soft}>{T.gateSub}</Txt>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: s(12), paddingHorizontal: s(24) }}>
          <Text testID="gate-q" style={{ fontSize: s(40), fontWeight: '800', color: pal.ink }}>{`${q[0]} × ${q[1]} =`}</Text>
          <Text testID="gate-answer" style={{ fontSize: s(40), fontWeight: '800', minWidth: s(70), textAlign: 'center', color: bad ? pal.bad : pal.blue }}>{ans || (bad ? '✗' : '?')}</Text>
        </Card>
        <View style={{ gap: s(10) }}>
          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', '✓']].map((row) => (
            <View key={row.join('')} style={{ flexDirection: 'row', gap: s(10) }}>
              {row.map((k) => (
                <Pressable key={k} testID={'key-' + k} accessibilityRole="button" accessibilityLabel={k} onPress={() => press(k)}
                  style={{ width: key, height: key, borderRadius: s(16), alignItems: 'center', justifyContent: 'center', borderWidth: s(3), borderColor: pal.line,
                    backgroundColor: k === '✓' ? pal.green : pal.card }}>
                  <Text style={{ fontSize: s(28), fontWeight: '800', color: k === '✓' ? '#FFFFFF' : pal.ink }}>{k}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

/* ------------------------------------------------------------------ the parents screen */

const DOT: Record<GameStatus, string> = { good: '🟢', ok: '🟡', hard: '🔴', new: '🔵', none: '⚪' };
const word = (st: GameStatus, g: Gender) => T.status[st][g === 'girl' ? 1 : 0];
/** A game may be locked while every language keeps at least one open game. */
const canLock = (p: Profile, game: string) => LANGS.every((l) => PACKS[l].mapOrder.some((x) => x !== game && !isLocked(p, x)));
const LANG_NAME: Record<Lang, string> = { he: 'עברית', en: 'English' };

function LevelDots({ level, max, size = 12 }: { level: number; max: number; size?: number }) {
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <View accessibilityLabel={T.levelOf(level, max)} style={{ flexDirection: ROW, gap: s(3) }}>
      {Array.from({ length: max }, (_, i) => (
        <View key={i} style={{ width: s(size), height: s(size), borderRadius: s(size / 2), backgroundColor: i < level ? pal.blue : 'transparent', borderWidth: s(2), borderColor: i < level ? pal.blue : pal.line }} />
      ))}
    </View>
  );
}

export function ParentArea() {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const sum = useMemo(() => parentSummary(learnerOf(p), p.playMs, p.sessions, Date.now(), P.mapOrder), [p]);
  const good = sum.games.filter((g) => g.status === 'good').length;
  const hard = sum.games.filter((g) => g.status === 'hard').length;
  const peak = Math.max(10, ...sum.week.map((d) => d.minutes));
  const barH = s(80);
  return (
    <Screen testID="parent">
      <TopBar onClose={home} closeEmoji="🏠">
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(8) }}>
          <Text style={{ fontSize: s(26) }}>{p.avatar}</Text>
          <Txt size={22} font="uiHeavy">{`${T.parents} · ${p.name}`}</Txt>
        </View>
      </TopBar>
      <ScrollView contentContainerStyle={{ padding: s(12), gap: s(12), alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: s(640), gap: s(12) }}>
          {/* the language the child plays in: both names always in their own language, so a parent can always switch back */}
          <Card style={{ gap: s(8) }}>
            <View style={{ flexDirection: ROW, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: s(8) }}>
              <Txt size={18} font="uiHeavy" center={false}>{`🌐 ${T.language}`}</Txt>
              <View style={{ flexDirection: ROW, gap: s(8) }}>
                {LANGS.map((l) => (
                  <Pressable key={l} testID={'lang-' + l} accessibilityRole="button" aria-selected={LANG === l} onPress={() => setLanguage(l)}
                    style={{ paddingHorizontal: s(16), paddingVertical: s(8), borderRadius: s(18), borderWidth: s(3), borderColor: LANG === l ? pal.blue : pal.line, backgroundColor: LANG === l ? pal.blue : pal.card }}>
                    <Txt size={18} font="uiHeavy" color={LANG === l ? '#FFFFFF' : pal.ink}>{(LANG === l ? '✓ ' : '') + LANG_NAME[l]}</Txt>
                  </Pressable>
                ))}
              </View>
            </View>
            <Txt size={14} font="uiMed" color={pal.soft} center={false}>{T.languageNote}</Txt>
          </Card>

          {/* today + the one-glance line */}
          <Card style={{ flexDirection: ROW, alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: s(10) }}>
            <View testID="today" style={{ alignItems: 'center' }}>
              <Txt size={16} font="uiMed" color={pal.soft}>{T.today}</Txt>
              <Txt size={34} font="uiHeavy">{`⏱️ ${sum.todayMin} ${T.min}`}</Txt>
            </View>
            <View style={{ alignItems: 'center', gap: s(4) }}>
              <Txt size={18} font="uiMed">{`🟢 ${T.doingIn(word('good', p.gender), good)}`}</Txt>
              <Txt size={18} font="uiMed">{`🔴 ${T.doingIn(word('hard', p.gender), hard)}`}</Txt>
            </View>
          </Card>

          {/* the week: one bar per day (minutes), today in blue */}
          <Card style={{ gap: s(8) }}>
            <View testID="week" />
            <Txt size={18} font="uiHeavy" center={false}>{T.week}</Txt>
            <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'flex-end' }}>
              {sum.week.map((d, i) => (
                <View key={d.day} style={{ alignItems: 'center', gap: s(3), flex: 1 }}>
                  <Txt size={13} font="uiMed" color={pal.soft}>{d.minutes ? String(d.minutes) : ''}</Txt>
                  <View style={{ height: barH, justifyContent: 'flex-end' }}>
                    <View style={{ width: s(22), height: Math.max(s(4), (d.minutes / peak) * barH), borderRadius: s(8), backgroundColor: d.minutes ? (i === 6 ? pal.blue : pal.green) : pal.line }} />
                  </View>
                  <Txt size={14} font={i === 6 ? 'uiHeavy' : 'uiMed'}>{T.days[d.weekday]}</Txt>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: ROW, justifyContent: 'center', gap: s(16), flexWrap: 'wrap' }}>
              <Txt size={16} font="uiMed">{`⏱️ ${sum.weekMin} ${T.min}`}</Txt>
              <CoinAmount n={sum.weekStars} size={16} testID="week-coins" />
              {sum.weekRate !== null ? <Txt size={16} font="uiMed">{`✅ ${Math.round(sum.weekRate * 100)}%`}</Txt> : null}
            </View>
          </Card>

          {/* per game: how it goes, an example, and the lock */}
          {sum.games.map((g) => {
            const def = P.GAME[g.game];
            const locked = isLocked(p, g.game);
            const lockable = locked || canLock(p, g.game);
            return (
              <Card key={g.game} style={{ flexDirection: ROW, alignItems: 'center', gap: s(8), paddingVertical: s(8), paddingHorizontal: s(10), flexWrap: 'wrap', opacity: locked ? 0.75 : 1 }}>
                <View testID={'pg-' + g.game} accessibilityLabel={g.status} style={{ flexDirection: ROW, alignItems: 'center', gap: s(8), flex: 1, minWidth: s(200) }}>
                  <Text style={{ fontSize: s(30) }}>{def.icon}</Text>
                  <View style={{ flex: 1, gap: s(4) }}>
                    <Txt size={18} font="read" center={false}>{def.name}</Txt>
                    <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(10), flexWrap: 'wrap' }}>
                      <Txt size={16} font="uiMed" center={false}>{`${DOT[g.status]} ${word(g.status, p.gender)}`}</Txt>
                      {g.status !== 'none' ? <LevelDots level={g.level} max={g.max} /> : null}
                      {g.hints ? <View testID={'hints-' + g.game}><Txt size={14} font="uiMed" color={pal.soft} center={false}>{T.hints(g.hints)}</Txt></View> : null}
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(6) }}>
                  <Pressable testID={'example-' + g.game} accessibilityRole="button" accessibilityLabel={T.example} onPress={() => go({ name: 'preview', game: g.game })}
                    style={{ flexDirection: ROW, alignItems: 'center', gap: s(4), paddingHorizontal: s(10), paddingVertical: s(6), borderRadius: s(18), backgroundColor: pal.purple }}>
                    <Text style={{ fontSize: s(16) }}>👀</Text>
                    <Txt size={14} font="uiHeavy" color="#FFFFFF">{T.example}</Txt>
                  </Pressable>
                  <Pressable testID={'lock-' + g.game} accessibilityRole="switch" accessibilityLabel={T.lock} aria-checked={locked} disabled={!lockable}
                    onPress={() => toggleLock(g.game)}
                    style={{ paddingHorizontal: s(10), paddingVertical: s(6), borderRadius: s(18), borderWidth: s(2), borderColor: locked ? pal.red : pal.line, backgroundColor: locked ? '#FFE3E1' : pal.card, opacity: lockable ? 1 : 0.4 }}>
                    <Txt size={14} font="uiHeavy" color={locked ? pal.red : pal.ink}>{locked ? T.locked : T.open}</Txt>
                  </Pressable>
                </View>
              </Card>
            );
          })}
          <Txt size={14} font="uiMed" color={pal.soft}>{T.lockNote}</Txt>
          <Txt size={14} font="uiMed" color={pal.soft}>{T.legend}</Txt>
        </View>
      </ScrollView>
    </Screen>
  );
}

/* ------------------------------------------------------------------ an example at the child's current level */

export function Preview({ game }: { game: string }) {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const def = P.GAME[game as GameId];
  const rng = useMemo(() => makeRng(), []);
  // a copy of the learner: making an example never changes the child's data
  const learner = useMemo(() => JSON.parse(JSON.stringify(learnerOf(p))), []); // eslint-disable-line react-hooks/exhaustive-deps
  const known = useMemo(() => knownFor(p), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [round, setRound] = useState(0);
  const items = useMemo<HostItem[]>(() => {
    if (!def) return [];
    const spec = P.openPlaySpec(def.id, learner, known, rng, P.lang === 'he' && p.spine?.length ? p.spine : P.spine);
    const picks = spec.pick ? (learner.picks?.[def.id] ?? []).filter(P.isLetter) : [];
    const its: Item[] = P.generate({ ...spec, mode: 'independent', ...(picks.length ? { letters: picks } : {}) },
      { learner, known: new Set([...known, ...(spec.known ?? [])]), rng, fewerChoices: false, audioBad: new Set(p.audioBad) });
    return flatten(its).map((it) => ({ ...it, demo: undefined }));
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ii, setIi] = useState(0);
  const [right, setRight] = useState(false);
  const busy = useRef(false);
  const item = items[ii];
  const level = gameLevel(learner, game);
  const next = () => {
    stopSpeech();
    setRight(false);
    busy.current = false;
    if (ii + 1 < items.length) setIi(ii + 1);
    else { setIi(0); setRound((r) => r + 1); }
  };
  if (!def) return null;
  return (
    <Screen testID="preview">
      <TopBar onClose={() => { stopSpeech(); back(); }} closeEmoji="↩️" closeLabel={T.back}>
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(8), flexWrap: 'wrap', justifyContent: 'center' }}>
          <Text style={{ fontSize: s(26) }}>{def.icon}</Text>
          <Txt size={20} font="read">{def.name}</Txt>
          <View testID="preview-level" accessibilityLabel={String(level)}><LevelDots level={level} max={maxLevel(game)} size={10} /></View>
        </View>
      </TopBar>
      <View style={{ paddingHorizontal: s(14), alignItems: 'center', gap: s(4) }}>
        <Txt size={15} font="uiMed" color={pal.soft}>{T.previewNote}</Txt>
        <Txt size={17} font="read" color={pal.soft} lines={3}>{def.mission[p.gender === 'girl' ? 1 : 0]}</Txt>
      </View>
      <View style={{ flex: 1, padding: s(10) }}>
        {item ? (
          <Mechanic key={round + ':' + ii} item={item} help={0} easy={false} highlight={null} known={known} auto={false}
            onRight={async (o) => { if (o?.stay) return; if (busy.current) return; busy.current = true; setRight(true); }}
            onWrong={() => undefined} onNext={next} replay={() => undefined} />
        ) : <Txt size={20} font="uiMed">{T.noExample}</Txt>}
      </View>
      <View style={{ flexDirection: ROW, justifyContent: 'center', alignItems: 'center', gap: s(14), padding: s(10) }}>
        {right ? <Txt size={28} font="uiHeavy" color={pal.good}>{'✓'}</Txt> : null}
        <Big label={T.anotherExample} emoji="🔄" size="s" color={pal.blue} onPress={next} testID="preview-next" />
      </View>
    </Screen>
  );
}
