// "Three for tonight", "Who is watching?" and sagas. Plain functions with no import: testable with Node.

// Who is watching. Kept in memory only, never stored. `boost`: genres ranked higher.
// Family evenings also leave out horror, thrillers and war, and ask TMDB for all-ages ratings.
export const COMPANY = {
  solo: { boost: [18, 9648, 99, 878, 10765], exclude: [] },
  duo: { boost: [10749, 35, 18], exclude: [] },
  family: { boost: [10751, 16, 10762, 12], exclude: [27, 53, 10752], age: 'kids' },
  friends: { boost: [35, 28, 27, 53, 10759], exclude: [] },
};
export const COMPANY_KEYS = Object.keys(COMPANY);

// Adds the company's exclusions to the parsed mood (what the sentence asked for explicitly stays).
export function withCompany(mood, who) {
  const c = COMPANY[who];
  if (!c) return mood;
  const exclude = new Set(mood.exclude);
  for (const g of c.exclude) if (!mood.movieGenres.has(g) && !mood.tvGenres.has(g)) exclude.add(g);
  return { ...mood, exclude };
}

export const fitsCompany = (item, who) => !!COMPANY[who] && (item.genre_ids || []).some((g) => COMPANY[who].boost.includes(g));
export const companyBonus = (item, who) => (fitsCompany(item, who) ? 2 : 0);

// The n titles starting at `offset`, going round the list.
export function takePicks(items, offset = 0, n = 3) {
  if (items.length <= n) return items.slice();
  return Array.from({ length: n }, (_, i) => items[(offset + i) % items.length]);
}

// Up to three reasons why a title suits, most specific first: [key, argument].
export function reasons(item, ctx) {
  const out = [];
  if (item._fromSimilar && ctx.ref) out.push(['close', ctx.ref]);
  const moods = (ctx.moods || []).filter((m) => (item.genre_ids || []).some((g) => (item.media_type === 'tv' ? m.tv : m.movie).includes(g)));
  if (moods.length) out.push(['mood', moods.map((m) => m.label).join(', ')]);
  if (ctx.toWatch) out.push(['towatch']);
  if (fitsCompany(item, ctx.who)) out.push(['who', ctx.who]);
  if (ctx.liked && (item.genre_ids || []).some((g) => ctx.liked.includes(g))) out.push(['taste']);
  if (item.vote_average >= 7) out.push(['rating', Number(item.vote_average).toFixed(1)]);
  if (ctx.free) out.push(['free']);
  else if (ctx.onServices) out.push(['services']);
  const date = item.release_date || item.first_air_date || '';
  if (date && date >= `${(ctx.today || new Date()).getFullYear() - 1}-01-01`) out.push(['recent']);
  return out.slice(0, 3);
}

// Parts of a TMDB collection in release order, with what is still to see.
// `missing`: the first released part not seen, when it comes before the one being looked at
// or when another part has already been seen.
export function sagaInfo(collection, currentId, isSeen, today = new Date()) {
  const now = today.toISOString().slice(0, 10);
  const parts = [...(collection?.parts || [])]
    .sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'))
    .map((p, i) => ({ ...p, media_type: 'movie', n: i + 1, released: !!p.release_date && p.release_date <= now, seen: isSeen(p) }));
  if (parts.length < 2) return null;
  const first = parts.find((p) => p.released && !p.seen);
  const current = parts.find((p) => p.id === Number(currentId));
  const missing = first && first !== current && (parts.some((p) => p.seen) || (current && first.n < current.n)) ? first : null;
  return { name: collection.name || '', parts, missing };
}
