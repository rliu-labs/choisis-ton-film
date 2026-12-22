import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titleLink, parseTitle, listLink, parseList, pickRandom, MAX_SHARED } from '../js/share.js';

const BASE = 'https://example.org/choisis-ton-film/';

test('title links', () => {
  const url = titleLink(BASE, { media_type: 'tv', id: 1399 });
  assert.equal(url, `${BASE}#title/tv/1399`);
  assert.deepEqual(parseTitle(new URL(url).hash), { type: 'tv', id: 1399 });
  assert.equal(parseTitle('#title/person/3'), null);
  assert.equal(parseTitle('#title/movie/12<script>'), null);
});

test('list links: round trip, duplicates removed, capped length', () => {
  const items = [{ media_type: 'movie', id: 603 }, { media_type: 'tv', id: 1399 }, { media_type: 'movie', id: 155 }];
  const url = listLink(BASE, items);
  assert.equal(url, `${BASE}#shared/m603.t1399.m155`);
  assert.deepEqual(parseList(new URL(url).hash), items);
  assert.deepEqual(parseList('#shared/m1.m1.t1'), [{ media_type: 'movie', id: 1 }, { media_type: 'tv', id: 1 }]);
  assert.equal(parseList('#shared/'), null);
  assert.equal(parseList('#shared/x12'), null);
  const many = Array.from({ length: 100 }, (_, i) => ({ media_type: 'movie', id: i + 1 }));
  assert.equal(parseList(new URL(listLink(BASE, many)).hash).length, MAX_SHARED);
});

test('random pick avoids recent picks and favours better rated titles', () => {
  const items = [{ media_type: 'movie', id: 1, vote_average: 9 }, { media_type: 'movie', id: 2, vote_average: 2 }];
  assert.equal(pickRandom([], new Set()), null);
  assert.equal(pickRandom(items, new Set(['movie:1'])).id, 2);
  assert.equal(pickRandom(items, new Set(['movie:1', 'movie:2'])).media_type, 'movie', 'everything avoided: still a pick');
  assert.equal(pickRandom(items, new Set(), () => 0).id, 1);
  assert.equal(pickRandom(items, new Set(), () => 0.99).id, 2);
  // Weights 1.9 and 1.2: a draw at 60 % of the total lands on the first title.
  assert.equal(pickRandom(items, new Set(), () => 0.6).id, 1);
});
