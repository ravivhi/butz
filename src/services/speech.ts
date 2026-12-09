/* Speech (SPEC R-T4, §3.3): Hebrew from recorded clips first (generated neural audio, scripts/make-audio.ts), else
   device TTS with the best voice of the app's language (Hebrew, or English in the English version). Butz has a
   woman's voice, so female voices come first. On the web (and so in the Android app, Chrome) the browser's engine is
   used directly, with the Android workarounds below. */
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { CLIPS } from './clips';
import { playWebClip, stopWebClip } from './webSound';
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
// Voices that failed here (not installed or downloaded, or online-only and offline): never chosen again in this run
const broken = new Set<string>();
const VOICE_FAILED = /language-unavailable|voice-unavailable|synthesis-unavailable|synthesis-failed|network/;
// lines that the engine took but never started, even said again: shown to parents like a missing voice; `heard`: a line
// of this language started (some phones list no voices, yet speak it)
let silent = false;
let heard = false;
// what the engine did with the last lines, for the parents' voice check
const trace: string[] = [];
const note = (t: string) => { trace.push(t); if (trace.length > 12) trace.shift(); };

/** `engine`: the browser can speak at all; `hebrew`: a working voice for the app's current language (the parents' banner
    explains how to add one). */
export const speechInfo = () => ({ checked, engine: Platform.OS !== 'web' || !!synth(), hebrew: (!!voices[lang].id || heard) && !silent, lang, voiceName: voices[lang].name });
export const onSpeechInfo = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const setSpeechLang = (l: Lang) => { lang = l; heard = silent = false; listeners.forEach((f) => f()); };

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
    const all = await voiceList();
    if (!all.length) return false;
    const vs = all.filter((v) => !broken.has(v.identifier));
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

function playClip(src: number, my: number): Promise<void> {
  // on the web (the Android app too) Web Audio, like the sound effects: an <audio> element can start late or stay silent
  if (Platform.OS === 'web') return playWebClip(src, () => my === token).then((ok) => (ok ? undefined : playClipElement(src)));
  return playClipElement(src);
}

function playClipElement(src: number): Promise<void> {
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
  if (clip) return playClip(clip, my);
  const text = lang === 'en' ? speakableEn(raw) : speakable(raw);
  return new Promise((resolve) => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
    // some engines never say they ended: a time limit from the line's length
    const limit = () => { clearTimeout(timer); timer = setTimeout(finish, 3000 + text.length * (lang === 'en' ? 90 : 140) / rate); };
    const s = synth();
    if (!s) {
      limit();
      try {
        Speech.speak(text, {
          language: lang === 'en' ? 'en-US' : 'he-IL', voice: voices[lang].id, rate: rate * rateScale, pitch: 1,
          onDone: finish, onStopped: finish, onError: finish,
        });
      } catch {
        finish();
      }
      if (my !== token) finish();
      return;
    }
    // Chrome on Android drops an utterance spoken right after cancel(): wait a moment after one
    const wait = lastCancel + 120 - Date.now();
    // `live`: the attempt whose events count (one said again after being stuck is replaced); `plain`: language only
    let live: SpeechSynthesisUtterance | null = null;
    let plain = false;
    const start = () => {
      if (my !== token) return finish();
      try {
        const u = new SpeechSynthesisUtterance(text);
        const voice = plain ? { name: '' } : voices[lang];
        u.lang = lang === 'en' ? 'en-US' : 'he-IL';
        if (voice.web) u.voice = voice.web;
        u.rate = rate * rateScale;
        u.pitch = 1;
        u.onstart = () => {
          if (live !== u) return;
          note('start');
          limit();
          if (silent || !heard) { silent = false; heard = true; listeners.forEach((f) => f()); }
        };
        u.onend = () => { if (live === u) { note('end'); finish(); } };
        u.onerror = (e) => {
          if (live !== u) return;
          note('error: ' + (e.error ?? '?'));
          // this voice cannot speak here: the next best voice of the language says it again; with none left (common on
          // Samsung and Xiaomi phones), the parents' banner says how to add one
          if (voice.id && VOICE_FAILED.test(e.error ?? '')) {
            broken.add(voice.id);
            pickVoice().then(() => {
              const next = voices[lang].id;
              if (!next || broken.has(next)) voices[lang] = { name: '' };
              listeners.forEach((f) => f());
              if (voices[lang].id) start();
              else finish();
            });
            return;
          }
          finish();
        };
        live = utterance = u;
        note('say: ' + (voice.name || u.lang));
        // Android pauses the engine in the background and may leave it paused (the Math app also resumes every time)
        s.resume();
        s.speak(u);
        // Android Chrome can keep a line without ever starting it (seen after the phone's speech engine was changed):
        // it is said again once with the language only; if that does not start either, the parents' note shows
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (done || live !== u) return;
          if (my !== token) return finish();
          note('no start');
          live = utterance = null;
          s.cancel();
          lastCancel = Date.now();
          if (plain) { silent = true; listeners.forEach((f) => f()); finish(); return; }
          plain = true;
          setTimeout(start, 150);
        }, 4000);
      } catch {
        finish();
      }
    };
    if (wait > 0) setTimeout(start, wait);
    else start();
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
  stopWebClip();
}

export const RATE = { talk: 0.92, stimulus: 0.78, slow: 0.62 };
export const isWeb = Platform.OS === 'web';

/** The parents' voice check: what the browser reports (to send in a screenshot when a phone stays silent). */
export function speechDebug() {
  const all = synth()?.getVoices() ?? [];
  return {
    engine: speechInfo().engine,
    agent: typeof navigator !== 'undefined' ? navigator.userAgent : Platform.OS,
    voices: all.length,
    mine: all.filter((v) => (lang === 'en' ? /^en/i : /^(he|iw)/i).test(v.lang)).map((v) => `${v.name} (${v.lang}${v.localService ? '' : ', online'})`),
    chosen: voices[lang].name,
  };
}

/** Says a line for the voice check; resolves with what the engine did ("start" means it was heard). */
export async function testSpeech(text: string): Promise<string[]> {
  trace.length = 0;
  await say(text, { rate: RATE.talk });
  return [...trace];
}
