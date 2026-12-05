/* Sound effects + haptics. On the web (the Android app too) Web Audio plays them (webSound.ts); elsewhere, or until
   it is ready, expo-audio players, created lazily and reused. Everything is a no-op when switched off. */
import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { initWebSound, playWebSound } from './webSound';

const SOURCES = {
  tap: require('../../assets/sfx/tap.wav'),
  correct: require('../../assets/sfx/correct.wav'),
  wrong: require('../../assets/sfx/wrong.wav'),
  star: require('../../assets/sfx/star.wav'),
  reveal: require('../../assets/sfx/reveal.wav'),
  win: require('../../assets/sfx/win.wav'),
  page: require('../../assets/sfx/page.wav'),
  boing: require('../../assets/sfx/boing.wav'),
  twinkle: require('../../assets/sfx/twinkle.wav'),
  pop: require('../../assets/sfx/pop.wav'),
  // the pets (soft, only when something happens to one)
  hatch: require('../../assets/sfx/hatch.wav'),
  grow: require('../../assets/sfx/grow.wav'),
  munch: require('../../assets/sfx/munch.wav'),
  gift: require('../../assets/sfx/gift.wav'),
  grown: require('../../assets/sfx/grown.wav'),
  egg: require('../../assets/sfx/egg.wav'),
  'laugh-bobo': require('../../assets/sfx/laugh-bobo.wav'),
  'laugh-mimi': require('../../assets/sfx/laugh-mimi.wav'),
  'laugh-pingo': require('../../assets/sfx/laugh-pingo.wav'),
  'laugh-fifi': require('../../assets/sfx/laugh-fifi.wav'),
  'laugh-luna': require('../../assets/sfx/laugh-luna.wav'),
  'laugh-splash': require('../../assets/sfx/laugh-splash.wav'),
  'laugh-sunny': require('../../assets/sfx/laugh-sunny.wav'),
  'laugh-twinkle': require('../../assets/sfx/laugh-twinkle.wav'),
  'laugh-bubbles': require('../../assets/sfx/laugh-bubbles.wav'),
  'laugh-coco': require('../../assets/sfx/laugh-coco.wav'),
  'laugh-oliver': require('../../assets/sfx/laugh-oliver.wav'),
  'laugh-tiko': require('../../assets/sfx/laugh-tiko.wav'),
  'laugh-fluffy': require('../../assets/sfx/laugh-fluffy.wav'),
  'laugh-goldie': require('../../assets/sfx/laugh-goldie.wav'),
  'laugh-zohara': require('../../assets/sfx/laugh-zohara.wav'),
  'laugh-paz': require('../../assets/sfx/laugh-paz.wav'),
  gold: require('../../assets/sfx/gold.wav'),
};
export type Sfx = keyof typeof SOURCES;

let enabled = true;
const players: Partial<Record<Sfx, AudioPlayer>> = {};

export function initAudio(): void {
  if (Platform.OS === 'web') initWebSound(Object.values(SOURCES));
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
}
export const setSfxEnabled = (on: boolean) => { enabled = on; };

export function sfx(name: Sfx): void {
  const volume = name === 'tap' ? 0.4 : 0.8;
  if (enabled && !(Platform.OS === 'web' && playWebSound(SOURCES[name], volume))) {
    try {
      const p = players[name] ?? (players[name] = createAudioPlayer(SOURCES[name]));
      p.volume = volume;
      p.seekTo(0).catch(() => undefined);
      p.play();
    } catch { /* audio unavailable */ }
  }
  if (Platform.OS === 'web') return;
  try {
    if (name === 'correct' || name === 'win') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (name === 'tap') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (name === 'wrong') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  } catch { /* no haptics */ }
}

/** A baby pet's own laugh (tickled in Home's carton). */
export function petLaugh(pet: string): void {
  const name = `laugh-${pet}`;
  if (name in SOURCES) sfx(name as Sfx);
}
