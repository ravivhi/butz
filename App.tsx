import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { NotoSansHebrew_500Medium } from '@expo-google-fonts/noto-sans-hebrew/500Medium';
import { NotoSansHebrew_700Bold } from '@expo-google-fonts/noto-sans-hebrew/700Bold';
import { NotoSerifHebrew_700Bold } from '@expo-google-fonts/noto-serif-hebrew/700Bold';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { Rubik_800ExtraBold } from '@expo-google-fonts/rubik/800ExtraBold';
import { Andika_400Regular } from '@expo-google-fonts/andika/400Regular';
import { Andika_700Bold } from '@expo-google-fonts/andika/700Bold';
import { current, getState, go, hydrate, useRoute, useStore } from './src/state/store';
import { LANG, setLang } from './src/ui/i18n';
import { langOf } from './src/engine/pack';
import { initSpeech, stopSpeech } from './src/services/speech';
import { initAudio } from './src/services/sfx';
import { initBackButton } from './src/services/backButton';
import { Home, Setup } from './src/screens/Home';
import { Placement, Play, QuitNotice } from './src/screens/Play';
import { MapScreen } from './src/screens/Map';
import { NotebookView, Notebooks } from './src/screens/Stickers';
import { Gate, ParentArea, Preview } from './src/screens/Parent';
import { PetScreen, PetsScreen } from './src/screens/Pets';
import { initPlayTime } from './src/services/playTime';
import { initScores } from './src/services/scores';
import { ScoresScreen } from './src/screens/Scores';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Router() {
  const r = useRoute();
  const depth = useStore((s) => s.stack.length);
  const hasProfile = useStore((s) => !!s.currentId);
  useEffect(() => stopSpeech, [r]);
  if (!hasProfile && r.name !== 'setup') return <Setup />;
  switch (r.name) {
    case 'setup': return <Setup />;
    case 'home': return <Home />;
    case 'map': return <MapScreen />;
    case 'play': return <Play key={`${depth}:${r.game}`} game={r.game} />;
    case 'placement': return <Placement />;
    case 'notebooks': return <Notebooks />;
    case 'notebook': return <NotebookView key={r.id} id={r.id} open={r.open} />;
    case 'gate': return <Gate />;
    case 'parent': return <ParentArea />;
    case 'preview': return <Preview key={r.game} game={r.game} />;
    case 'pets': return <PetsScreen />;
    case 'scores': return <ScoresScreen />;
    case 'pet': return <PetScreen key={r.id} id={r.id} />;
  }
}

export default function App() {
  const [fonts, fontError] = useFonts({ NotoSansHebrew_500Medium, NotoSansHebrew_700Bold, NotoSerifHebrew_700Bold, Rubik_500Medium, Rubik_700Bold, Rubik_800ExtraBold, Andika_400Regular, Andika_700Bold, DanaYad: require('./assets/fonts/DanaYadAlefAlefAlef-Normal.otf') });
  const [ready, setReady] = useState(false);
  // the child's language (parents area): set before anything is drawn, and every screen is drawn again when it changes
  const lang = useStore(() => { const p = current(); return p ? langOf(p) : 'he'; });
  if (lang !== LANG) setLang(lang);
  useEffect(() => {
    initAudio();
    initSpeech();
    hydrate().then(() => { initBackButton(); initPlayTime(); initScores(); setReady(true); });
    if (Platform.OS === 'web') (globalThis as any).__butz = { getState, go };
  }, []);
  const loaded = ready && (fonts || !!fontError);
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => undefined); }, [loaded]);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      {/* Layout is forced LTR so ROW ('row-reverse' in Hebrew, 'row' in English) lays out the same whatever the device locale. */}
      <View key={lang} style={{ flex: 1, direction: 'ltr' }}>
        <StatusBar style="dark" />
        <Router />
        <QuitNotice />
      </View>
    </SafeAreaProvider>
  );
}
