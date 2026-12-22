/* The top scores table (owner, 22 Dec 2026): the wire format. One Firestore document per player in "butzPlayers"
   (project ravivh-apps, a collection of this app alone; its rules are in docs/firestore-butz.rules). As in the English
   Quiz its id is the name itself (lower-cased, `scoreKey`), so a name is unique: only the device that took it first
   (`uid`, its anonymous sign-in id) can change or remove it: { name, uid, avatar, points, at }.
   Pure TypeScript: src/services/scores.ts does the network. */

export const SCORES_COLLECTION = 'butzPlayers';
export const TOP_N = 10;
export const NAME_MAX = 24;
export const POINTS_MAX = 99999;

/** What a parent chose in the parents area: in the table or not, and the name shown there. */
export interface Board { on: boolean; name: string }
/** `id`: the document's id (the name's key); `uid`: the device that owns the name. */
export interface Score { id: string; uid: string; name: string; avatar: string; points: number }

/** The name as it is shown to other children: one line, no markup, at most 24 characters. */
export const boardName = (name: string): string => [...name.replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');

/** The document id of a name: the name itself, lower-cased, readable in the Firebase console. Only "/" is not allowed in
    an id (it becomes "∕"), and ".", ".." and __x__ are reserved (they get a "_" in front). '' = no name, no row. */
export function scoreKey(name: string): string {
  const k = boardName(name).toLowerCase().replace(/\//g, '∕');
  return /^(\.\.?|__.*__)$/.test(k) ? '_' + k : k;
}

const points = (n: unknown): number => Math.max(0, Math.min(POINTS_MAX, Math.floor(Number(n)) || 0));

/** The body of the document write (Firestore REST). */
export function scoreDoc(name: string, uid: string, avatar: string, pts: number, now: number): { fields: Record<string, Record<string, string>> } {
  return {
    fields: {
      name: { stringValue: boardName(name) },
      uid: { stringValue: uid },
      avatar: { stringValue: [...avatar].slice(0, 4).join('') },
      points: { integerValue: String(points(pts)) },
      at: { timestampValue: new Date(now).toISOString() },
    },
  };
}

/** The body of the top 10 query (Firestore REST runQuery). */
export const topQuery = () => ({
  structuredQuery: {
    from: [{ collectionId: SCORES_COLLECTION }],
    orderBy: [{ field: { fieldPath: 'points' }, direction: 'DESCENDING' }],
    limit: TOP_N,
  },
});

/** The rows of a runQuery answer, best first (anything that is not a score is left out). */
export function readScores(answer: unknown): Score[] {
  if (!Array.isArray(answer)) return [];
  const out: Score[] = [];
  for (const row of answer) {
    const d = (row as { document?: { name?: unknown; fields?: Record<string, Record<string, unknown>> } } | null)?.document;
    if (!d || typeof d.name !== 'string' || !d.fields) continue;
    const f = d.fields;
    out.push({
      id: d.name.slice(d.name.lastIndexOf('/') + 1),
      uid: typeof f.uid?.stringValue === 'string' ? f.uid.stringValue : '',
      name: boardName(typeof f.name?.stringValue === 'string' ? f.name.stringValue : ''),
      avatar: typeof f.avatar?.stringValue === 'string' ? [...f.avatar.stringValue].slice(0, 4).join('') : '',
      points: points(f.points?.integerValue ?? f.points?.doubleValue),
    });
  }
  return out.sort((a, b) => b.points - a.points).slice(0, TOP_N);
}

/** The table as the child sees it: the top 10, and the child's own row after them when it is not among them. */
export interface Row extends Score { rank: number | null; mine: boolean }
export function withMine(top: Score[], mine: Score | null): { rows: Row[] } {
  const rows: Row[] = top.map((r, i) => ({ ...r, rank: i + 1, mine: !!mine && !!mine.uid && r.uid === mine.uid }));
  // the child's own points are the ones on this device (the table may be a few seconds behind)
  for (const r of rows) if (r.mine && mine) { r.points = Math.max(r.points, mine.points); r.name = mine.name; r.avatar = mine.avatar; }
  if (mine && !rows.some((r) => r.mine)) rows.push({ ...mine, rank: null, mine: true });
  return { rows };
}
