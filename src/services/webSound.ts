/* Sound effects on the web, and so in the Android app (a Trusted Web Activity in Chrome): one Web Audio context plays
   every sound, decoded once at start. An <audio> element per sound (expo-audio on the web) can start late, clip short
   sounds or stay silent on Android phones (Xiaomi among them). Chrome starts audio only in a tap, so every tap wakes
   the context: the first one, and again after Android suspended it in the background. */
import { Asset } from 'expo-asset';

type Ctor<T> = new (...args: any[]) => T;
const W = globalThis as unknown as { AudioContext?: Ctor<AudioContext>; webkitAudioContext?: Ctor<AudioContext>; OfflineAudioContext?: Ctor<OfflineAudioContext> };
let ctx: AudioContext | null = null;
let primed = false;
const buffers = new Map<unknown, AudioBuffer>();

function wake(): void {
  if (!ctx) {
    const C = W.AudioContext ?? W.webkitAudioContext;
    if (!C) return;
    try { ctx = new C(); } catch { return; }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  if (!primed) {
    // a silent sample started in the first tap: some Android browsers open the sound output only then
    primed = true;
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, 22050);
    s.connect(ctx.destination);
    s.start(0);
  }
}

async function load(src: unknown): Promise<AudioBuffer | undefined> {
  try {
    const data = await (await fetch(Asset.fromModule(src as number).uri)).arrayBuffer();
    // an offline context decodes before any tap, without asking to play
    const dec = W.OfflineAudioContext ? new W.OfflineAudioContext(1, 1, 22050) : ctx;
    return dec ? await dec.decodeAudioData(data) : undefined;
  } catch {
    return undefined;
  }
}

async function decode(src: unknown): Promise<void> {
  const b = await load(src);
  // without it, this sound stays on the <audio> fallback
  if (b) buffers.set(src, b);
}

export function initWebSound(sources: unknown[]): void {
  if (typeof window === 'undefined' || !(W.AudioContext ?? W.webkitAudioContext)) return;
  for (const e of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(e, wake, { capture: true, passive: true });
  // in the background the output is let go (battery, other apps); back in front it starts again
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => undefined);
    else ctx.resume().catch(() => undefined);
  });
  for (const s of sources) decode(s);
}

/** Plays a decoded sound; false before the first tap or before it is decoded (the caller uses an <audio> element). */
export function playWebSound(src: unknown, volume: number): boolean {
  const b = buffers.get(src);
  if (!ctx || !b) return false;
  if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = b;
  g.gain.value = volume;
  s.connect(g).connect(ctx.destination);
  s.start(0);
  return true;
}

// recorded speech (thousands of clips): decoded when first needed, the last few kept
const clips = new Map<unknown, AudioBuffer>();
let clip: AudioBufferSourceNode | null = null;

/** Plays a recorded line and resolves true when it ends (or is stopped); false when Web Audio cannot play it (before the
    first tap, or it does not decode), so the caller uses an <audio> element. `still`: false once the line is no longer
    wanted (another one started while this one loaded). */
export async function playWebClip(src: unknown, still: () => boolean): Promise<boolean> {
  if (!ctx) return false;
  let b = clips.get(src);
  if (!b) {
    b = await load(src);
    if (!b) return false;
    clips.set(src, b);
    if (clips.size > 40) clips.delete(clips.keys().next().value);
  }
  if (!still()) return true;
  const c = ctx;
  if (c.state !== 'running') c.resume().catch(() => undefined);
  stopWebClip();
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  clip = s;
  return new Promise((resolve) => {
    const done = () => { if (clip === s) clip = null; resolve(true); };
    s.onended = done;
    // a context that never starts never ends the clip either
    setTimeout(done, b.duration * 1000 + 1500);
    s.start(0);
  });
}

export function stopWebClip(): void {
  try { clip?.stop(); } catch { /* not started */ }
  clip = null;
}
