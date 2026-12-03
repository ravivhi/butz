/* Speech (SPEC R-T4, §3.3): Hebrew from recorded clips first (generated neural audio, scripts/make-audio.ts), else
   device TTS with the best voice of the app's language (Hebrew, or English in the English version). Butz has a
   woman's voice, so female voices come first. On the web (and so in the Android app, Chrome) the browser's engine is
   used directly, with the Android workarounds below. */
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { CLIPS } from './clips';
import { speakable } from '../engine/phrases';
import { speakableEn } from '../engine/en/phrases';

export { speakable };

type Lang = 'he' | 'en';
interface Voice { identifier: string; name: string; language: string; quality?: string; web?: SpeechSynthesisVoice }
const voices: Record<Lang, { id?: string; name: string; web?: SpeechSynthesisVoice }> = { he: { name: '' }, en: { name: '' } };
let lang: Lang = 'he';
let checked = false;
let rateScale = 1;
let token = 0;
let clipPlayer: AudioPlayer | null = null;
const listeners = new Set<() => void>();
const synth = (): SpeechSynthesis | null => (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) || null;
let lastCancel = 0;
// Chrome drops the events of an utterance it has garbage-collected: the one being spoken is kept here
let utterance: SpeechSynthesisUtterance | null = null;

/** `hebrew`: a voice for the app's current language was found (the parents' banner explains how to add one). */
export const speechInfo = () => ({ checked, hebrew: !!voices[lang].id, lang, voiceName: voices[lang].name });
export const onSpeechInfo = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const setSpeechLang = (l: Lang) => { lang = l; listeners.forEach((f) => f()); };

// Voices carry no gender, so it is read from the known voice names (Edge/Windows, Apple, Google).
const FEMALE = /hila|carmit|female|woman|jenny|aria|ana\b|michelle|zira|samantha|karen|moira|tessa|serena|allison|ava\b|susan|victoria|libby|sonia|emma|natasha|clara/i;
const MALE = /avri|asaf|\bmale\b|guy\b|david|mark\b|daniel|alex\b|fred\b|tom\b|christopher|eric\b|ryan|george|james/i;
const GOOD = /natural|online|neural|premium|enhanced/i;
const rank = (v: Voice) => {
  const id = `${v.name} ${v.identifier}`;
  return (FEMALE.test(id) ? 4 : MALE.test(id) ? 0 : 2) + (GOOD.test(id) || v.quality === 'Enhanced' ? 1 : 0) + (/en-US/i.test(v.language) ? 0.5 : 0);
};

/** The device's voices. On the web read at once (expo-speech waits for `voiceschanged`, which some Android phones never
    fire); Android may write a language as `iw_IL` (Hebrew's old code, with an underscore). */
async function voiceList(): Promise<Voice[]> {
  if (Platform.OS !== 'web') return Speech.getAvailableVoicesAsync();
  return (synth()?.getVoices() ?? []).map((v) => ({ identifier: v.voiceURI, name: v.name, language: v.lang.replace('_', '-'), web: v }));
}

async function pickVoice(): Promise<boolean> {
  try {
    const vs = await voiceList();
    if (!vs.length) return false;
    const best = (re: RegExp) => vs.filter((v) => re.test(v.language)).reduce<Voice | undefined>((a, v) => (!a || rank(v) > rank(a) ? v : a), undefined);
    const he = best(/^(he|iw)/i), en = best(/^en/i);
    voices.he = { id: he?.identifier, name: he?.name ?? '', web: he?.web };
    voices.en = { id: en?.identifier, name: en?.name ?? '', web: en?.web };
    return true;
  } catch {
    return false;
  }
}

export async function initSpeech(): Promise<void> {
  for (let i = 0; i < 8; i++) {
    if (await pickVoice()) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  checked = true;
  listeners.forEach((f) => f());
  // Android can add voices later (a voice downloaded, another engine chosen)
  synth()?.addEventListener?.('voiceschanged', () => { pickVoice().then(() => listeners.forEach((f) => f())); });
}

export const setSpeechRate = (r: 'slow' | 'normal') => { rateScale = r === 'slow' ? 0.82 : 1; };

function playClip(src: number): Promise<void> {
  return new Promise((resolve) => {
    try {
      clipPlayer?.remove();
      clipPlayer = createAudioPlayer(src);
      const sub = clipPlayer.addListener('playbackStatusUpdate', (s) => { if (s.didJustFinish) { sub.remove(); resolve(); } });
      clipPlayer.play();
      setTimeout(resolve, 6000);
    } catch {
      resolve();
    }
  });
}

function speakOne(raw: string, rate: number, my: number): Promise<void> {
  const clip = lang === 'he' ? CLIPS[raw.normalize('NFC')] : undefined;
  if (clip) return playClip(clip);
  const text = lang === 'en' ? speakableEn(raw) : speakable(raw);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
    // Some engines never fire onDone (web without a voice): fall back to a length-based timer.
    const timer = setTimeout(finish, 900 + text.length * (lang === 'en' ? 90 : 140) / rate);
    const s = synth();
    if (s) {
      // Chrome on Android drops an utterance spoken right after cancel(): wait a moment after one
      const wait = lastCancel + 120 - Date.now();
      const start = () => {
        if (my !== token) return finish();
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = lang === 'en' ? 'en-US' : 'he-IL';
          if (voices[lang].web) u.voice = voices[lang].web!;
          u.rate = rate * rateScale;
          u.pitch = 1;
          u.onend = finish;
          u.onerror = (e) => {
            // the engine has no voice for this language (common on Xiaomi phones): the parents' banner says how to add one
            if (/language-unavailable|voice-unavailable|synthesis-unavailable/.test(e.error ?? '') && voices[lang].id) {
              voices[lang] = { name: '' };
              listeners.forEach((f) => f());
            }
            finish();
          };
          utterance = u;
          // Android pauses the engine when the app goes to the background, and may leave it paused
          if (s.paused) s.resume();
          s.speak(u);
        } catch {
          finish();
        }
      };
      if (wait > 0) setTimeout(start, wait);
      else start();
      return;
    }
    try {
      Speech.speak(text, {
        language: lang === 'en' ? 'en-US' : 'he-IL', voice: voices[lang].id, rate: rate * rateScale, pitch: 1,
        onDone: finish, onStopped: finish, onError: finish,
      });
    } catch {
      finish();
    }
    if (my !== token) finish();
  });
}

export interface SayOpts { rate?: number; queue?: boolean; gap?: number }

/** Speak one or more utterances in order. Resolves when finished or interrupted by another say/stop. */
export async function say(parts: string | (string | undefined)[], opts: SayOpts = {}): Promise<void> {
  const list = (Array.isArray(parts) ? parts : [parts]).filter((p): p is string => !!p && !!p.trim());
  if (!opts.queue) stopSpeech();
  const my = token;
  for (const p of list) {
    if (my !== token) return;
    await speakOne(p, opts.rate ?? 0.9, my);
    if (opts.gap && my === token) await new Promise((r) => setTimeout(r, opts.gap));
  }
}

export function stopSpeech(): void {
  token++;
  const s = synth();
  if (s) {
    if (s.speaking || s.pending) { s.cancel(); lastCancel = Date.now(); }
    utterance = null;
  } else {
    try { Speech.stop(); } catch { /* engine not ready */ }
  }
  try { clipPlayer?.pause(); } catch { /* released */ }
}

export const RATE = { talk: 0.92, stimulus: 0.78, slow: 0.62 };
export const isWeb = Platform.OS === 'web';
