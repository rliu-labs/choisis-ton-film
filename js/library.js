// Followed people, custom lists, private notes and rewatch dates. Plain functions with no import:
// testable with Node. Everything read from a backup or a transfer is untrusted and rebuilt field by field.
const KEY = /^(movie|tv):\d{1,10}$/;
const PATH = /^\/[\w.-]{1,200}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export const NOTE_MAX = 1000;
export const cleanNotes = (notes) => Object.fromEntries(Object.entries(obj(notes))
  .filter(([k, v]) => KEY.test(k) && str(v, NOTE_MAX).trim()).map(([k, v]) => [k, str(v, NOTE_MAX)]));

export function cleanItem(it) {
  if (!it || !['movie', 'tv'].includes(it.media_type) || !Number.isInteger(Number(it.id)) || Number(it.id) <= 0) return null;
  return {
    id: Number(it.id), media_type: it.media_type,
    title: str(it.title || it.name, 300), poster_path: PATH.test(it.poster_path || '') ? it.poster_path : null,
    date: str(it.date || it.release_date || it.first_air_date, 10),
    vote_average: Math.min(10, Math.max(0, Number(it.vote_average) || 0)),
    genre_ids: (Array.isArray(it.genre_ids) ? it.genre_ids : []).map(Number).filter((g) => Number.isInteger(g) && g > 0).slice(0, 20),
  };
}

// Custom lists: [{ id, name, items: { 'movie:603': {...} } }].
export function cleanLists(lists) {
  const seen = new Set();
  return (Array.isArray(lists) ? lists : []).slice(0, 50).map((l) => {
    const name = str(l?.name, 60).trim();
    if (!name || !/^[a-z0-9]{1,30}$/.test(l.id || '') || seen.has(l.id)) return null;
    seen.add(l.id);
    const items = {};
    for (const it of Object.values(obj(l.items)).slice(0, 500)) { const c = cleanItem(it); if (c) items[`${c.media_type}:${c.id}`] = c; }
    return { id: l.id, name, items };
  }).filter(Boolean);
}

// Followed people: { 287: { id, name, profile_path, since: 'YYYY-MM-DD', sent: ['movie:1'], checked: ms } }.
export function cleanPeople(people) {
  const out = {};
  for (const p of Object.values(obj(people)).slice(0, 50)) {
    const id = Number(p?.id);
    if (!Number.isInteger(id) || id <= 0 || !str(p.name, 100) || !DAY.test(p.since || '')) continue;
    out[id] = {
      id, name: str(p.name, 100), profile_path: PATH.test(p.profile_path || '') ? p.profile_path : null, since: p.since,
      sent: (Array.isArray(p.sent) ? p.sent : []).filter((k) => KEY.test(k)).slice(-200),
      checked: Number(p.checked) || 0,
    };
  }
  return out;
}

// Talk shows, news and reality shows are appearances, not new works.
const SHOWS_TO_SKIP = [10767, 10763, 10764];
// Works of a followed person (acted in or directed) released after they were followed and not yet announced.
export function newReleases(credits, followed, today = new Date().toISOString().slice(0, 10)) {
  const out = new Map();
  const works = [...(credits?.cast || []), ...(credits?.crew || []).filter((c) => c.job === 'Director')];
  for (const c of works) {
    if (!['movie', 'tv'].includes(c.media_type)) continue;
    if ((c.genre_ids || []).some((g) => SHOWS_TO_SKIP.includes(g)) || /\b(self|himself|herself)\b/i.test(c.character || '')) continue;
    const date = c.release_date || c.first_air_date || '';
    const key = `${c.media_type}:${c.id}`;
    if (date > followed.since && date <= today && !followed.sent.includes(key)) out.set(key, c);
  }
  return [...out.values()];
}

// Dates of the other viewings of a seen title, oldest first, one per day (stored as noon, local time).
export const cleanRewatches = (list) => [...new Set((Array.isArray(list) ? list : []).map(Number).filter((n) => Number.isFinite(n) && n > 0))].sort((a, b) => a - b).slice(-100);
export function dayToTime(day) {
  if (!DAY.test(day || '')) return 0;
  const [y, m, d] = day.split('-').map(Number);
  const time = new Date(y, m - 1, d, 12).getTime();
  return y >= 1900 ? time : 0;
}
