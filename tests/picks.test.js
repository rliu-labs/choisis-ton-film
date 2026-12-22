import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withCompany, companyBonus, takePicks, reasons, sagaInfo } from '../js/picks.js';
import { parseMood, dropCriteria } from '../js/mood.js';

test('removed criteria no longer shape the search', () => {
  const mood = parseMood('a cozy funny series like Dark');
  const res = dropCriteria(mood, new Set(['mood:cozy', 'similar', 'type']));
  assert.deepEqual(res.moods, ['funny']);
  assert.deepEqual([...res.movieGenres], [35]);
  assert.equal(res.exclude.size, 0);
  assert.equal(res.similarTo, null);
  assert.equal(res.type, 'all');
  assert.ok(!dropCriteria(mood, new Set(['x:27'])).exclude.has(27));
});

test('a family evening leaves horror out, unless it was asked for', () => {
  assert.ok(withCompany(parseMood('comedy'), 'family').exclude.has(27));
  assert.ok(!withCompany(parseMood('horror'), 'family').exclude.has(27));
  assert.equal(companyBonus({ genre_ids: [10749] }, 'duo'), 2);
  assert.equal(companyBonus({ genre_ids: [10749] }, ''), 0);
});

test('three picks go round the list', () => {
  assert.deepEqual(takePicks([1, 2, 3, 4, 5], 3), [4, 5, 1]);
  assert.deepEqual(takePicks([1, 2], 3), [1, 2]);
});

test('at most three reasons, built from what is known', () => {
  const item = { media_type: 'movie', genre_ids: [35], vote_average: 7.46, release_date: '2001-01-01' };
  const ctx = { moods: [{ label: 'funny', movie: [35], tv: [35] }], onServices: true, today: new Date('2026-12-01') };
  assert.deepEqual(reasons(item, ctx), [['mood', 'funny'], ['rating', '7.5'], ['services']]);
});

test('a saga is listed in release order with the part you are missing', () => {
  const c = { name: 'Saga', parts: [{ id: 2, release_date: '2022-01-01' }, { id: 1, release_date: '2020-01-01' }, { id: 3, release_date: '2030-01-01' }] };
  const today = new Date('2026-12-01');
  const info = sagaInfo(c, 2, () => false, today);
  assert.deepEqual(info.parts.map((p) => p.id), [1, 2, 3]);
  assert.equal(info.missing.id, 1);
  assert.equal(info.parts[2].released, false);
  assert.equal(sagaInfo(c, 1, () => false, today).missing, null);
  assert.equal(sagaInfo(c, 1, (p) => p.id === 1, today).missing.id, 2);
  assert.equal(sagaInfo({ parts: [c.parts[0]] }, 2, () => false, today), null);
});
