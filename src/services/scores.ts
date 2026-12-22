/* The top scores table (owner, 22 Dec 2026), like the English Quiz's: the child's table name, friend (emoji) and points
   🏆 in Firebase (project ravivh-apps), in a collection of this app alone, "butzPlayers" (src/engine/scores.ts has the
   format, docs/firestore-butz.rules the rules). One document per device, its id the device's anonymous sign-in id.

   Nothing is sent, and no sign-in is made, until a parent joins the table in the parents area (Profile.board.on);
   leaving the table removes the document. Plain fetch on Firebase's REST API (no SDK: the app stays small and runs in
   Expo Go). Without a network the app works as before, and the next change or start tries again. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { SCORES_COLLECTION, boardName, readScores, scoreDoc, topQuery, type Score } from '../engine/scores';
import { current, subscribeStore, type Profile } from '../state/store';

const API_KEY = 'AIzaSyCGMszu_Wg7ttVZNehGT5wTyVnKQFRQopo'; // the web key of ravivh-apps (public by design; the rules guard the data)
const PROJECT = 'ravivh-apps';
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const SIGN_UP = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`;
const REFRESH = `https://securetoken.googleapis.com/v1/token?key=${API_KEY}`;
/** The device's sign-in, apart from the child's progress ('butz:v1' is never touched). `sent`: what the cloud holds now. */
const KEY = 'butz:cloud';

interface Account { uid: string; refresh: string; token?: string; exp?: number; sent?: string }

let account: Promise<Account | null> | null = null;
const load = (): Promise<Account | null> => (account ??= AsyncStorage.getItem(KEY)
  .then((raw) => { const a = raw ? JSON.parse(raw) : null; return a && typeof a.uid === 'string' && typeof a.refresh === 'string' ? a as Account : null; })
  .catch(() => null));
function keep(a: Account): Account {
  account = Promise.resolve(a);
  AsyncStorage.setItem(KEY, JSON.stringify(a)).catch(() => undefined);
  return a;
}

async function call(url: string, init: RequestInit): Promise<any> {
  const res = await fetch(url, init);
  if (!res.ok) throw Object.assign(new Error('scores: ' + res.status), { status: res.status });
  return res.json();
}
const JSON_POST = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

let signing: Promise<Account> | null = null;
/** The device's sign-in with a token that is good for the next minutes (made on first use, refreshed every hour). */
function signedIn(): Promise<Account> {
  return (signing ??= (async () => {
    const a = await load();
    if (a?.token && (a.exp ?? 0) > Date.now() + 60_000) return a;
    if (a) {
      try {
        const r = await call(REFRESH, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.refresh) });
        return keep({ ...a, refresh: r.refresh_token ?? a.refresh, token: r.id_token, exp: Date.now() + Number(r.expires_in ?? 3600) * 1000 });
      } catch (e) {
        // the sign-in is gone (removed in the Firebase console): a new one; anything else (no network) is tried again later
        if ((e as { status?: number }).status !== 400) throw e;
      }
    }
    const r = await call(SIGN_UP, JSON_POST({ returnSecureToken: true }));
    return keep({ uid: r.localId, refresh: r.refreshToken, token: r.idToken, exp: Date.now() + Number(r.expiresIn ?? 3600) * 1000 });
  })().finally(() => { signing = null; }));
}

const auth = (a: Account) => ({ Authorization: 'Bearer ' + a.token });
const docUrl = (a: Account) => `${DOCS}/${SCORES_COLLECTION}/${a.uid}`;
/** The name in the table: the one the parent wrote, else the child's name (it may be empty: then only the friend shows). */
export const tableName = (p: Profile): string => boardName(p.board?.name ?? p.name);
const wanted = (p: Profile): string => JSON.stringify([tableName(p), p.avatar, p.pets.points]);

let busy = false;
let again = false;
/** Make the cloud match the device: the child's row when the parent joined the table, no row otherwise. */
async function sync(): Promise<void> {
  if (busy) { again = true; return; }
  busy = true;
  try {
    const p = current();
    const a = await load();
    if (p?.board?.on) {
      const want = wanted(p);
      if (a?.sent !== want) {
        const me = await signedIn();
        await call(docUrl(me), { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...auth(me) }, body: JSON.stringify(scoreDoc(tableName(p), p.avatar, p.pets.points, Date.now())) });
        keep({ ...me, sent: want });
      }
    } else if (a?.sent !== undefined) {
      const me = await signedIn();
      await call(docUrl(me), { method: 'DELETE', headers: auth(me) });
      keep({ ...me, sent: undefined });
    }
  } catch { /* no network (or the rules refused): the next change, start or return to the app tries again */ }
  busy = false;
  if (again) { again = false; schedule(500); }
}

let timer: ReturnType<typeof setTimeout> | null = null;
function schedule(ms = 2000): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; sync(); }, ms);
}

let started = false;
let last = '';
export function initScores(): void {
  if (started) return;
  started = true;
  const check = () => {
    const p = current();
    const now = p ? (p.board?.on ? wanted(p) : 'off') : '';
    if (now === last) return;
    last = now;
    // a child who never joined has nothing to send and nothing to remove: not even the saved sign-in is read
    if (p?.board) schedule();
  };
  subscribeStore(check);
  check();
  AppState.addEventListener('change', (s) => { if (s === 'active' && current()?.board) schedule(500); });
}

/** The top 10 and this device's id in the table. Throws without a network. */
export async function topScores(): Promise<{ top: Score[]; me: string }> {
  const me = await signedIn();
  const answer = await call(DOCS + ':runQuery', { ...JSON_POST(topQuery()), headers: { 'Content-Type': 'application/json', ...auth(me) } });
  return { top: readScores(answer), me: me.uid };
}
