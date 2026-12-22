/* Home (SPEC R-N1): one huge Map button (the only way to a game), the pets with the high score (points), "ביצה חדשה!"
   when a new egg opens. First-run setup starts with the child's gender (R-PA2). */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { boardOf, createProfile, go, switchProfile, useProfile, useStore } from '../state/store';
import { Big, Card, CoinPill, Screen, Txt } from '../ui/kit';
import { Butz } from '../ui/Butz';
import { Sprite } from '../ui/PetStage';
import { EggIcon, NewEggCard, PetBox, PointsPill } from './Pets';
import { FONT, ROW, useLayout, usePalette } from '../ui/theme';
import { RATE, onSpeechInfo, say, speechInfo } from '../services/speech';
import { nameFree, onScoresInfo, scoresInfo } from '../services/scores';
import { PETS } from '../engine/content/pets';
import { eggWaiting as anEggWaits, petStatus, untoldEggs } from '../engine/pets';
import { APP_NAME, BUTZ, g, type Gender, type Trick } from '../engine/phrases';
import { P, T } from '../ui/i18n';

export const AVATARS = ['🦊', '🐻', '🐼', '🐯', '🐰', '🐸', '🦄', '🐧', '🐶', '🐱', '🦁', '🐨'];

function NoVoiceBanner() {
  const { s } = useLayout();
  const [info, setInfo] = useState(speechInfo());
  useEffect(() => onSpeechInfo(() => setInfo(speechInfo())), []);
  if (!info.checked || info.hebrew) return null;
  return (
    <Card color="#FFF3C4" style={{ marginHorizontal: s(14), marginTop: s(6) }}>
      <Txt size={15} font="uiMed" center={false}>{(info.engine ? T.noVoice : T.noEngine)(P.BUTZ)}</Txt>
    </Card>
  );
}

/** The child's name belongs to another player in the top scores table: a note for the parents (the child plays on as usual). */
function NameTakenBanner() {
  const { s } = useLayout();
  const [info, setInfo] = useState(scoresInfo());
  useEffect(() => onScoresInfo(() => setInfo(scoresInfo())), []);
  if (!info.taken) return null;
  return (
    <Card color="#FFF3C4" style={{ marginHorizontal: s(14), marginTop: s(6) }}>
      <View testID="name-taken"><Txt size={15} font="uiMed" center={false}>{T.nameTaken(info.taken)}</Txt></View>
    </Card>
  );
}

/** Before the first hatch: the egg waiting for the child, next to Butz (after that, the box of pets). */
function FirstEgg() {
  const p = useProfile()!;
  const { s } = useLayout();
  if (Object.keys(p.pets.pets).length) return null;
  const egg = PETS.find((pet) => petStatus(p.pets, pet.id) === 'egg');
  if (!egg) return null;
  return (
    <Pressable testID="home-egg" accessibilityLabel={P.PET_SAY.egg} onPress={() => go({ name: 'pets' })}>
      <Sprite id={egg.id} kind="egg" size={s(90)} />
    </Pressable>
  );
}

export function Home() {
  const p = useProfile()!;
  const pal = usePalette();
  const { s, w, short, landscape } = useLayout();
  // the game and the pets: two buttons of one size (the pets button's long name may need two lines: the game button takes its height)
  const bigW = Math.min(s(360), landscape ? (w - s(60)) / 2 : w - s(40));
  const [petsH, setPetsH] = useState(0);
  // an egg to hatch (new, or still waiting) makes the pets button glow
  const eggWaiting = anEggWaits(p.pets);
  // the gold coins show once there are some (or a golden egg was bought): they are for the golden pets
  const showGold = (p.wallet.gold ?? 0) > 0 || !!p.pets.bought?.length;
  // Butz on Home: with pets he stands by their carton and says one of his baby lines (each with its own move), and on
  // every other line he calls his name; before the first pet, the first tap explains and later taps pick the explanation or
  // one of his funny lines
  const taps = useRef(0);
  const lastLine = useRef(-1);
  const [trick, setTrick] = useState<{ kind: Trick; n: number } | null>(null);
  const hasPets = Object.keys(p.pets.pets).length > 0;
  const tapButz = () => {
    const my = ++taps.current;
    if (hasPets) {
      let k = Math.floor(Math.random() * P.BUTZ_BABIES.length);
      if (k === lastLine.current) k = (k + 1) % P.BUTZ_BABIES.length;
      lastLine.current = k;
      const line = P.BUTZ_BABIES[k];
      const call = Math.random() < 0.5 ? P.BUTZ_CALLS[Math.floor(Math.random() * P.BUTZ_CALLS.length)] : null;
      setTrick({ kind: line.trick, n: Date.now() });
      say(line.text, { rate: RATE.talk }).then(() => { if (call && my === taps.current) say(call.text, { rate: call.rate }); });
      return;
    }
    const k = my === 1 ? -1 : Math.floor(Math.random() * (P.BUTZ_FUN.length + 1)) - 1;
    if (k < 0) { setTrick(null); say(g(P.SAY.homeHelp, p.gender)); return; }
    const f = P.BUTZ_FUN[k];
    setTrick({ kind: f.trick, n: Date.now() });
    say(f.text, { rate: f.rate });
  };
  const butzSize = Math.min(s(170), short * 0.34);
  const butz = (size: number, nearPets: boolean) => (
    <Pressable testID="help" accessibilityRole="button" accessibilityLabel={T.explain} onPress={tapButz}>
      {/* next to the carton he leans over it and looks down at the babies */}
      <Butz size={size} mood="happy" trick={trick ?? undefined} {...(nearPets ? { lean: -8, gaze: [-6, 7] as [number, number], toward: -1 as const } : {})} />
    </Pressable>
  );
  return (
    <Screen testID="home">
      <View style={{ flexDirection: ROW, alignItems: 'center', justifyContent: 'space-between', gap: s(8), padding: s(12) }}>
        {/* a long name gives way, so the high score, the coins and the parents button always fit */}
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(8), flexShrink: 1 }}>
          <View testID="avatar" accessibilityLabel={p.name} style={{ width: s(50), height: s(50), alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: s(28) }}>{p.avatar}</Text>
          </View>
          <Txt size={24} font="uiHeavy" lines={1} style={{ flexShrink: 1 }}>{p.name}</Txt>
        </View>
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(10) }}>
          {/* the high score: a point for every game won without a mistake */}
          {boardOf(p).on ? (
            // in the top scores table (until a parent leaves it): the points open it
            <Pressable testID="nav-scores" accessibilityRole="button" accessibilityLabel={g(P.SAY.scores, p.gender)} onPress={() => go({ name: 'scores' })}>
              <PointsPill n={p.pets.points} />
            </Pressable>
          ) : <PointsPill n={p.pets.points} />}
          <CoinPill n={p.wallet.stars} />
          {showGold ? <CoinPill n={p.wallet.gold ?? 0} kind="gold" /> : null}
          {/* top-left: the parents area, behind a multiplication question */}
          <Pressable testID="nav-parent" accessibilityRole="button" accessibilityLabel={T.parents} onPress={() => go({ name: 'gate' })}
            style={{ width: s(48), height: s(48), alignItems: 'center', justifyContent: 'center', opacity: 0.85 }}>
            <Text style={{ fontSize: s(26) }}>⚙️</Text>
          </Pressable>
        </View>
      </View>
      <NoVoiceBanner />
      <NameTakenBanner />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, flexDirection: landscape ? ROW : 'column', alignItems: 'center', justifyContent: 'space-evenly', gap: s(12), padding: s(12) }}>
        <View style={{ alignItems: 'center', gap: s(14) }}>
          {hasPets ? (
            // all the child's pets as babies in a carton, Butz behind it looking over them (owner, 2 Dec 2026)
            <PetBox maxW={bigW} butz={{ size: butzSize * 0.9, node: butz(butzSize * 0.9, true) }} />
          ) : (
            <View style={{ flexDirection: ROW, alignItems: 'flex-end', gap: s(12) }}>
              {/* tapping Butz explains the app (no separate 👂 button on Home); after the first tap he sometimes just clowns around */}
              {butz(butzSize, false)}
              <FirstEgg />
            </View>
          )}
          {untoldEggs(p.pets) ? <NewEggCard gender={p.gender} maxW={bigW} /> : null}
        </View>
        {/* the pets button right under the game button (owner, 1 Dec 2026) */}
        <View style={{ alignItems: 'center', gap: s(14) }}>
          <Big label={T.game} emoji="🎮" size="xl" color={pal.green} onPress={() => go({ name: 'map' })} testID="nav-map" glow style={{ width: bigW }} h={petsH || undefined} />
          <View onLayout={(e) => setPetsH(Math.round(e.nativeEvent.layout.height))}>
            <Big label={P.PET_SAY.home} icon={<EggIcon size={s(54)} wobble={eggWaiting} />} size="xl" color={pal.purple} onPress={() => go({ name: 'pets' })} testID="nav-pets" glow={eggWaiting} style={{ width: bigW }} />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

/** First run (for the grown-up, or a child with help): 1. boy or girl, 2. name and a friend. */
export function Setup() {
  const pal = usePalette();
  const { s, t } = useLayout();
  const [gender, setGender] = useState<Gender | null>(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const profiles = useStore((st) => st.profiles);
  // a name is one player's in the top scores table: asked before starting (3 s at most; offline, the game just starts)
  const [nameState, setNameState] = useState<'' | 'asking' | 'taken'>('');
  const start = async () => {
    if (!gender || nameState === 'asking') return;
    if (name.trim()) {
      setNameState('asking');
      const free = await Promise.race([nameFree(name), new Promise<'offline'>((r) => setTimeout(() => r('offline'), 3000))]);
      if (free === 'taken') { setNameState('taken'); return; }
    }
    setNameState('');
    createProfile(name, avatar, gender);
    go({ name: 'placement' });
  };
  const cancel = profiles.length ? <Big label="ביטול" size="s" color={pal.soft} onPress={() => switchProfile(profiles[0].id)} testID="cancel-setup" /> : null;

  if (!gender) {
    return (
      <Screen testID="setup">
        <ScrollView contentContainerStyle={{ padding: s(18), gap: s(16), alignItems: 'center' }}>
          <Butz size={s(120)} />
          <Txt size={28} font="uiHeavy">{`ברוכים הבאים ל${APP_NAME}`}</Txt>
          <Txt size={16} font="uiMed" color={pal.soft}>
            {`מסע קריאה בעברית מנוקדת, מהצלילים ועד סיפורים. הילד/ה משחקים לבד: ${BUTZ} מסביר כשלוחצים על 👂 ומתאים את התרגול. ההתקדמות נשמרת רק במכשיר הזה; השם והנקודות מופיעים בטבלת השיאים (אפשר לצאת ממנה בבקרת הורים).`}
          </Txt>
          <Txt size={24} font="uiHeavy">מי ישחק?</Txt>
          <View style={{ flexDirection: ROW, gap: s(18), flexWrap: 'wrap', justifyContent: 'center' }}>
            {([['boy', '👦', 'בֵּן', pal.blue], ['girl', '👧', 'בַּת', pal.pink]] as const).map(([gd, emoji, label, color]) => (
              <Pressable key={gd} onPress={() => setGender(gd)} testID={'gender-' + gd} accessibilityLabel={label}>
                <Card color={color} style={{ width: s(150), height: s(170), alignItems: 'center', justifyContent: 'center', gap: s(6) }}>
                  <Text style={{ fontSize: s(76) }}>{emoji}</Text>
                  <Txt size={30} font="read" color="#FFFFFF">{label}</Txt>
                </Card>
              </Pressable>
            ))}
          </View>
          <Txt size={14} font="uiMed" color={pal.soft}>{`הבחירה קובעת איך ${BUTZ} פונה לילד/ה ואילו מחברות מדבקות יוצעו בחנות.`}</Txt>
          {cancel}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen testID="setup-details">
      <ScrollView contentContainerStyle={{ padding: s(18), gap: s(16), alignItems: 'center' }}>
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(12) }}>
          <Butz size={s(100)} />
          <Text style={{ fontSize: s(56) }}>{gender === 'girl' ? '👧' : '👦'}</Text>
        </View>
        <Card style={{ width: '100%', maxWidth: s(520), gap: s(12) }}>
          <Txt size={18} font="ui" center={false}>{gender === 'girl' ? 'השם שלה (לא חובה)' : 'השם שלו (לא חובה)'}</Txt>
          <TextInput testID="name" value={name} onChangeText={(x) => { setName(x); setNameState(''); }} maxLength={24}
            style={{ fontFamily: FONT.ui, fontSize: t(22), borderWidth: s(2), borderColor: pal.line, borderRadius: s(14), padding: s(10), textAlign: 'right', writingDirection: 'rtl', color: pal.ink, backgroundColor: '#FFFFFF' }} />
          {nameState === 'taken' ? <View testID="setup-name-taken"><Txt size={16} font="uiHeavy" color={pal.bad} center={false}>{T.setupTaken}</Txt></View> : null}
          <Txt size={18} font="ui" center={false}>בחרו חבר/ה</Txt>
          <View style={{ flexDirection: ROW, flexWrap: 'wrap', gap: s(8), justifyContent: 'center' }}>
            {AVATARS.map((a) => (
              <Pressable key={a} onPress={() => setAvatar(a)} testID={'avatar-' + a}
                style={{ width: s(58), height: s(58), borderRadius: s(30), alignItems: 'center', justifyContent: 'center', borderWidth: s(avatar === a ? 4 : 2), borderColor: avatar === a ? pal.orange : pal.line, backgroundColor: avatar === a ? '#FFE7B8' : '#FFFFFF' }}>
                <Text style={{ fontSize: s(32) }}>{a}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
        <Big label="מתחילים!" emoji="🚀" color={pal.green} onPress={start} testID="start" />
        <View style={{ flexDirection: ROW, gap: s(12) }}>
          <Big label="חזרה" emoji="↩️" size="s" color={pal.blue} onPress={() => setGender(null)} testID="setup-back" />
          {cancel}
        </View>
        <Txt size={13} font="uiMed" color={pal.soft}>
          {'אין פרסומות ואין רכישות. השם, הדמות והנקודות מופיעים בטבלת השיאים שרואים ילדים אחרים: אפשר לכתוב כינוי, ולצאת מהטבלה בבקרת הורים. ההתקדמות היא תצפית למידה ולא אבחון.'}
        </Txt>
      </ScrollView>
    </Screen>
  );
}
