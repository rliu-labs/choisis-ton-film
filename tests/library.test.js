import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newReleases, cleanLists, cleanNotes, cleanPeople, dayToTime } from '../js/library.js';

const storage = new Map();
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
const store = await import('../js/store.js');
const movie = { id: 7, media_type: 'movie', title: 'Film', genre_ids: [35] };

test('new releases of a followed person: after following, once, no talk shows', () => {
  const credits = {
    cast: [
      { id: 1, media_type: 'movie', release_date: '2026-03-01' },
      { id: 2, media_type: 'movie', release_date: '2025-01-01' },
      { id: 3, media_type: 'movie', release_date: '2027-01-01' },
      { id: 4, media_type: 'tv', first_air_date: '2026-03-02', genre_ids: [10767] },
      { id: 5, media_type: 'movie', release_date: '2026-03-03', character: 'Self' },
    ],
    crew: [{ id: 6, media_type: 'movie', release_date: '2026-03-04', job: 'Director' }, { id: 8, media_type: 'movie', release_date: '2026-03-04', job: 'Writer' }],
  };
  const p = { since: '2026-01-01', sent: [] };
  assert.deepEqual(newReleases(credits, p, '2026-12-01').map((c) => c.id), [1, 6]);
  assert.deepEqual(newReleases(credits, { ...p, sent: ['movie:1'] }, '2026-12-01').map((c) => c.id), [6]);
});

test('untrusted lists, notes and people are rebuilt', () => {
  assert.deepEqual(cleanLists([{ id: '"><x', name: 'a' }, { id: 'l1', name: '' }]), []);
  assert.deepEqual(cleanNotes({ 'movie:1': 'ok', bad: 'x', 'tv:2': 5 }), { 'movie:1': 'ok' });
  assert.deepEqual(cleanPeople({ a: { id: 'x', name: 'n' } }), {});
  assert.equal(dayToTime('not a date'), 0);
});

test('private notes are never in a transfer, but are in the backup', () => {
  storage.clear();
  store.setStatus(movie, 'seen');
  store.setNote(movie, 'note-secrete');
  store.toggleInList(store.createList('Halloween'), movie);
  store.setRewatch(movie, dayToTime('2026-05-01'), true);
  const transfer = store.exportTransfer(true);
  assert.ok(!JSON.stringify(transfer).includes('note-secrete'));
  assert.equal(transfer.lists[0].name, 'Halloween');
  const backup = store.exportData();
  assert.ok(backup.includes('note-secrete'));
  storage.clear();
  store.importData(backup);
  assert.equal(store.getNote(movie), 'note-secrete');
  assert.equal(store.getEntry(movie).rewatches.length, 1);
  assert.equal(Object.keys(store.getLists()[0].items).length, 1);
});

test('a transfer keeps the note and the rewatch dates already here', () => {
  storage.clear();
  store.setStatus(movie, 'seen');
  store.setRewatch(movie, dayToTime('2026-05-01'), true);
  store.setNote(movie, 'mine');
  store.importTransfer({ v: 1, list: { 'movie:7': { status: 'seen', updatedAt: Date.now() + 1000, title: 'Film', rewatches: [dayToTime('2026-06-01')] } } });
  assert.equal(store.getEntry(movie).rewatches.length, 2);
  assert.equal(store.getNote(movie), 'mine');
});
