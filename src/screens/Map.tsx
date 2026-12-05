/* Games list (SPEC §5, R-N3; was the adventure map): every game, in the owner's order (MAP_ORDER), one below the other. Every game is open from the
   start; a game the child's letters are not enough for borrows the next units of the spine (planner.openPlaySpec).
   The map is the only place to choose a game. Nothing is spoken. A game a parent locked is not listed. */
import { Pressable, ScrollView, Text, View } from 'react-native';
import { go, home, isLocked, useProfile } from '../state/store';
import { Card, Coin, Screen, TopBar, Txt } from '../ui/kit';
import { ROW, useLayout, usePalette } from '../ui/theme';
import { P, T } from '../ui/i18n';

export function MapScreen() {
  const p = useProfile()!;
  const pal = usePalette();
  const { s } = useLayout();
  return (
    <Screen testID="map" bg="#D7F0FF">
      <TopBar onClose={home} closeEmoji="🏠" stars={p.wallet.stars}><Txt size={26} font="read">{T.games}</Txt></TopBar>
      <ScrollView contentContainerStyle={{ padding: s(16), paddingTop: s(22), gap: s(18), alignItems: 'center' }}>
        {P.mapOrder.filter((id) => !isLocked(p, id)).map((id) => {
          const def = P.GAME[id];
          const gold = P.golden.has(id);
          const bubble = s(76);
          return (
            <Pressable key={id} testID={'game-' + id} accessibilityLabel={def.name} onPress={() => go({ name: 'play', game: id })} style={{ width: '100%', maxWidth: s(560) }}>
              <Card color={def.color} style={[{ flexDirection: ROW, alignItems: 'center', gap: s(14), paddingVertical: s(10) }, gold ? { borderColor: pal.gold, borderWidth: s(6), shadowColor: pal.gold } : null]}>
                <View style={{ width: bubble, height: bubble }}>
                  {/* the story games, which also earn gold coins: a big gold coin behind the icon bubble, at its top corner */}
                  {gold ? <View testID={'golden-' + id} style={{ position: 'absolute', top: -s(26), right: -s(26) }}><Coin kind="gold" size={s(58)} /></View> : null}
                  <View style={{ width: bubble, height: bubble, borderRadius: bubble / 2, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: s(3), borderColor: gold ? pal.gold : 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: s(44) }}>{def.icon}</Text>
                  </View>
                </View>
                <Txt size={24} font="read" color={gold ? pal.ink : '#FFFFFF'} center={false} style={{ flex: 1 }}>{def.name}</Txt>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
