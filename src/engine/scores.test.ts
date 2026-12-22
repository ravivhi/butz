import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POINTS_MAX, boardName, readScores, scoreDoc, topQuery, withMine } from './scores.ts';

test('top scores: the document holds only the table name, the friend, the points and the time', () => {
  const d = scoreDoc('  נועה   <b> ', '🐼', 12.9, Date.UTC(2026, 11, 22));
  assert.deepEqual(Object.keys(d.fields).sort(), ['at', 'avatar', 'name', 'points']);
  assert.deepEqual(d.fields.name, { stringValue: 'נועה b' });
  assert.deepEqual(d.fields.avatar, { stringValue: '🐼' });
  assert.deepEqual(d.fields.points, { integerValue: '12' });
  assert.deepEqual(d.fields.at, { timestampValue: '2026-12-22T00:00:00.000Z' });
  assert.equal(boardName('x'.repeat(40)).length, 24);
  assert.equal(scoreDoc('a', '', -5, 0).fields.points.integerValue, '0');
  assert.equal(scoreDoc('a', '', 1e9, 0).fields.points.integerValue, String(POINTS_MAX));
});

test('top scores: the query asks for the ten highest, and its answer is read best first', () => {
  const q = topQuery().structuredQuery;
  assert.equal(q.limit, 10);
  assert.deepEqual(q.orderBy, [{ field: { fieldPath: 'points' }, direction: 'DESCENDING' }]);
  const doc = (id: string, name: string, points: number) => ({ document: { name: `projects/x/databases/(default)/documents/butzPlayers/${id}`, fields: { name: { stringValue: name }, avatar: { stringValue: '🦊' }, points: { integerValue: String(points) } } } });
  const rows = readScores([doc('a', 'Dan', 5), { readTime: 'x' }, doc('b', 'Gal', 40), null, { document: { name: 7 } }]);
  assert.deepEqual(rows, [{ id: 'b', name: 'Gal', avatar: '🦊', points: 40 }, { id: 'a', name: 'Dan', avatar: '🦊', points: 5 }]);
  assert.deepEqual(readScores({ error: 1 }), []);
  assert.deepEqual(readScores([{ readTime: 'x' }]), []);
});

test('top scores: the child sees their own row, in the ten or after them', () => {
  const top = [{ id: 'a', name: 'Dan', avatar: '', points: 50 }, { id: 'me', name: 'old', avatar: '', points: 9 }];
  const mine = { id: 'me', name: 'Noa', avatar: '🐼', points: 12 };
  const inside = withMine(top, mine).rows;
  assert.deepEqual(inside.map((r) => [r.rank, r.name, r.points, r.mine]), [[1, 'Dan', 50, false], [2, 'Noa', 12, true]]);
  const outside = withMine([top[0]], mine).rows;
  assert.deepEqual(outside.map((r) => [r.rank, r.name, r.mine]), [[1, 'Dan', false], [null, 'Noa', true]]);
  assert.deepEqual(withMine(top, null).rows.map((r) => r.mine), [false, false]);
});
