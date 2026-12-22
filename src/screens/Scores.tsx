/* The top scores table (owner, 22 Dec 2026): the ten children with the most points 🏆, and the child's own row (marked;
   after the ten when it is not among them). Reached from the points on Home, only after a parent joined the table in
   the parents area. Nothing to tap but 👂 and the way back; without a network only "no internet" and 🔄. */
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { back, useProfile } from '../state/store';
import { Big, Card, HelpButton, Screen, TopBar, Txt } from '../ui/kit';
import { ROW, useLayout, usePalette } from '../ui/theme';
import { P, T } from '../ui/i18n';
import { g } from '../engine/phrases';
import { withMine, type Score } from '../engine/scores';
import { tableName, topScores } from '../services/scores';

const MEDAL = ['🥇', '🥈', '🥉'];

export function ScoresScreen() {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  const [data, setData] = useState<{ top: Score[]; me: string } | 'loading' | 'offline'>('loading');
  const load = useCallback(() => {
    let live = true;
    setData('loading');
    topScores().then((d) => { if (live) setData(d); }, () => { if (live) setData('offline'); });
    return () => { live = false; };
  }, []);
  useEffect(load, [load]);
  const rows = typeof data === 'object'
    ? withMine(data.top, p.board?.on ? { id: data.me, name: tableName(p), avatar: p.avatar, points: p.pets.points } : null).rows
    : [];
  return (
    <Screen testID="scores">
      <TopBar onClose={back} closeEmoji="↩️" closeLabel={T.back}>
        <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(8) }}>
          <Text style={{ fontSize: s(28) }}>🏆</Text>
          <Txt size={26} font="read">{g(P.SAY.scores, p.gender)}</Txt>
        </View>
      </TopBar>
      <ScrollView contentContainerStyle={{ padding: s(12), gap: s(8), alignItems: 'center' }}>
        <HelpButton text={g(P.SAY.scoresHelp, p.gender)} />
        {data === 'loading' ? <View testID="scores-loading"><Text style={{ fontSize: s(44) }}>⏳</Text></View> : null}
        {data === 'offline' ? (
          <View testID="scores-offline" style={{ alignItems: 'center', gap: s(12) }}>
            <Text style={{ fontSize: s(54) }}>📡</Text>
            <Txt size={24} font="read">{g(P.SAY.scoresOffline, p.gender)}</Txt>
            <Big emoji="🔄" size="m" color={pal.blue} onPress={load} testID="scores-retry" />
          </View>
        ) : null}
        <View style={{ width: '100%', maxWidth: s(520), gap: s(8) }}>
          {rows.map((r, i) => (
            <Card key={r.id + ':' + i} color={r.mine ? '#FFE7B8' : undefined} style={{ paddingVertical: s(8), paddingHorizontal: s(12), ...(r.mine ? { borderColor: pal.orange } : {}) }}>
              <View testID={r.mine ? 'score-mine' : 'score-row'} accessibilityLabel={`${r.rank ?? '-'} ${r.name} ${r.points}`} style={{ flexDirection: ROW, alignItems: 'center', gap: s(10) }}>
                <View style={{ width: s(44), alignItems: 'center' }}>
                  {r.rank && r.rank <= 3 ? <Text style={{ fontSize: s(30) }}>{MEDAL[r.rank - 1]}</Text> : <Txt size={22} font="uiHeavy" color={pal.soft}>{r.rank ? String(r.rank) : '…'}</Txt>}
                </View>
                {r.avatar ? <Text style={{ fontSize: s(28) }}>{r.avatar}</Text> : null}
                <Txt size={22} font="uiHeavy" center={false} lines={1} style={{ flex: 1 }}>{r.name}</Txt>
                <View style={{ flexDirection: ROW, alignItems: 'center', gap: s(4) }}>
                  <Text style={{ fontSize: s(20) }}>🏆</Text>
                  <Txt size={22} font="uiHeavy">{r.points}</Txt>
                </View>
              </View>
            </Card>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
