/* The top scores table (owner, 22 Dec 2026), like the English Quiz's: the child's table name, friend (emoji) and points
   🏆 in Firebase (project ravivh-apps), in a collection of this app alone, "butzPlayers" (src/engine/scores.ts has the
   format, docs/firestore-butz.rules the rules). As in the English Quiz a row's id is the name itself, so a name is
   unique: the device that took it first (its anonymous sign-in) owns it, and another device is told it is taken
   (`nameFree` at setup and in the parents area; `scoresInfo().taken` when the write is refused).

   On by default: a child with a name and at least one point has a row, until a parent leaves the table in the parents
   area (`boardOf`), which removes it. A new name moves the row. Plain fetch on Firebase's REST API (no SDK: the app
   stays small and runs in Expo Go). Without a network the app works as before, and the next change or start tries again. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { SCORES_COLLECTION, boardName, readScores, scoreDoc, scoreKey, topQuery, type Score } from '../engine/scores';
import { boardOf, current, subscribeStore, type Profile } from '../state/store';

const API_KEY = 'AIzaSyCGMszu_Wg7ttVZNehGT5wTyVnKQFRQopo'; // the web key of ravivh-apps (public by design; the rules guard the data)
const PROJECT = 'ravivh-apps';
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const SIGN_UP = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`;
const REFRESH = `https://securetoken.googleapis.com/v1/token?key=${API_KEY}`;
/** The device's sign-in, apart from the child's progress ('butz:v1' is never touched). `sent`: what the cloud holds now. */
const KEY = 'butz:cloud';

/** `key`: the id of the row this device holds in the cloud (its name's key); `sent`: what that row says. */
interface Account { uid: string; refresh: string; token?: string; exp?: number; sent?: string; key?: string }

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
const docUrl = (key: string) => `${DOCS}/${SCORES_COLLECTION}/${encodeURIComponent(key)}`;
/** The name in the table: the one the parent wrote, else the child's name (empty: no row). */
export const tableName = (p: Profile): string => boardName(boardOf(p).name);
/** In the table: the parent did not leave it, there is a name, and there is a point to show. */
const inTable = (p: Profile | undefined): p is Profile => !!p && boardOf(p).on && p.pets.points > 0 && !!scoreKey(tableName(p));
const wanted = (p: Profile): string => JSON.stringify([tableName(p), p.avatar, p.pets.points]);

/** What the screens show: `taken` = the child's table name belongs to another player (no row until it is changed). */
let taken = '';
const listeners = new Set<() => void>();
export const scoresInfo = (): { taken: string } => ({ taken });
export const onScoresInfo = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
function setTaken(name: string): void {
  if (name === taken) return;
  taken = name;
  listeners.forEach((f) => f());
}

/** Is the name free for this device? 'taken': another player has it. 'offline': could not ask (try later). */
export async function nameFree(name: string): Promise<'free' | 'taken' | 'offline'> {
  const key = scoreKey(name);
  if (!key) return 'free';
  try {
    const me = await signedIn();
    const res = await fetch(docUrl(key), { headers: auth(me) });
    if (res.status === 404) return 'free';
    if (!res.ok) return 'offline';
    const owner = (await res.json())?.fields?.uid?.stringValue;
    return owner === me.uid ? 'free' : 'taken';
  } catch { return 'offline'; }
}

let busy = false;
let again = false;
/** Make the cloud match the device: the child's row under the table name, or no row (left the table, or no name). */
async function sync(): Promise<void> {
  if (busy) { again = true; return; }
  busy = true;
  try {
    const p = current();
    const a = await load();
    if (inTable(p)) {
      const want = wanted(p);
      const name = tableName(p);
      const key = scoreKey(name);
      if (a?.sent !== want || a.key !== key) {
        const me = await signedIn();
        try {
          await call(docUrl(key), { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...auth(me) }, body: JSON.stringify(scoreDoc(name, me.uid, p.avatar, p.pets.points, Date.now())) });
        } catch (e) {
          // refused: the name is another player's (the row under the old name, if any, stays until a free name is chosen).
          // Asked again first, so that a refusal for any other reason never tells the parents the name is taken
          if ((e as { status?: number }).status === 403 && await nameFree(name) === 'taken') setTaken(name);
          throw e;
        }
        setTaken('');
        // a row of the first version (22 Dec 2026: its id was the sign-in id) goes once the row under the name is written
        if (me.sent !== undefined && !me.key) await call(docUrl(me.uid), { method: 'DELETE', headers: auth(me) }).catch(() => undefined);
        // a new name: the row moved, the old one goes
        if (me.key && me.key !== key) await call(docUrl(me.key), { method: 'DELETE', headers: auth(me) }).catch(() => undefined);
        keep({ ...me, sent: want, key });
      } else setTaken('');
    } else if (p) {
      setTaken('');
      // left the table, or the name was emptied: the row goes
      const held = a?.key ?? (a?.sent !== undefined ? a.uid : undefined); // (a row of the first version: its id was the sign-in id)
      if (held && (!boardOf(p).on || !scoreKey(tableName(p)))) {
        const me = await signedIn();
        await call(docUrl(held), { method: 'DELETE', headers: auth(me) });
        keep({ ...me, sent: undefined, key: undefined });
      }
    }
  } catch { /* no network, or the name is taken: the next change, start or return to the app tries again */ }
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
    const now = p ? (inTable(p) ? wanted(p) : boardOf(p).on && scoreKey(tableName(p)) ? '' : 'off') : '';
    if (now === last) return;
    last = now;
    if (now) schedule();
  };
  subscribeStore(check);
  check();
  AppState.addEventListener('change', (s) => { if (s === 'active' && current()) schedule(500); });
}

/** The top 10 and this device's sign-in id (its rows carry it). Throws without a network. */
export async function topScores(): Promise<{ top: Score[]; me: string }> {
  const me = await signedIn();
  const answer = await call(DOCS + ':runQuery', { ...JSON_POST(topQuery()), headers: { 'Content-Type': 'application/json', ...auth(me) } });
  return { top: readScores(answer), me: me.uid };
}
