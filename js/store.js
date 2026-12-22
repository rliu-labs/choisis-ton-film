// Local (browser) storage: language, country, TMDB key, "to watch" / "seen" lists, trending watch, alerts.
const K = { push: 'cine.push', active: 'cine.activeProviders', providers: 'cine.providers', mediaType: 'cine.mediaType', lang: 'cine.lang', region: 'cine.region', key: 'cine.tmdbKey', list: 'cine.list', trend: 'cine.trendSeen', display: 'cine.display', theme: 'cine.theme', snaps: 'cine.watchSnaps', alerts: 'cine.alerts', filters: 'cine.filters', hidden: 'cine.hidden' };

import { cleanNotes, cleanLists, cleanPeople, cleanItem, cleanRewatches, NOTE_MAX } from './library.js?v=27';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

export const getKey = () => localStorage.getItem(K.key) || '';
export const setKey = (v) => localStorage.setItem(K.key, v.trim());

// ntfy channel for phone notifications ('' = off).
export const getPush = () => localStorage.getItem(K.push) || '';
export const setPush = (v) => (v ? localStorage.setItem(K.push, v) : localStorage.removeItem(K.push));

export const getLang = () => localStorage.getItem(K.lang) || '';
export const setLang = (v) => localStorage.setItem(K.lang, v);
// Display: 'auto' (detection), 'screen' (phone / computer) or 'tv'.
export const getDisplay = () => (['auto', 'screen', 'tv'].includes(localStorage.getItem(K.display)) ? localStorage.getItem(K.display) : 'auto');
export const setDisplay = (v) => localStorage.setItem(K.display, v);
// Theme: 'dark' (default), 'light' or 'auto' (follows the system).
export const getTheme = () => (['auto', 'light', 'dark'].includes(localStorage.getItem(K.theme)) ? localStorage.getItem(K.theme) : 'dark');
export const setTheme = (v) => localStorage.setItem(K.theme, v);
export const getRegion = () => localStorage.getItem(K.region) || '';
export const setRegion = (v) => localStorage.setItem(K.region, v);

// My streaming services (subscriptions), stored per country: { FR: [8, 119], BE: [...] }.
// Default: Netflix, Prime Video and Disney+.
export const DEFAULT_PROVIDERS = [8, 119, 337];
export function getProviders(region) {
  const all = read(K.providers, {});
  return Array.isArray(all[region]) ? all[region] : [...DEFAULT_PROVIDERS];
}
export function setProviders(region, ids) {
  const all = read(K.providers, {});
  all[region] = [...new Set(ids.map(Number))];
  write(K.providers, all);
  setActive(region, getActive(region).filter((id) => all[region].includes(id)));
}
// Current selection on the search page (a subset of my services; empty = "All").
export const getActive = (region) => (read(K.active, {})[region] || []);
export function setActive(region, ids) {
  const all = read(K.active, {});
  all[region] = [...new Set(ids.map(Number))];
  write(K.active, all);
}
// Services actually used for filtering: the current selection, otherwise all my services.
export function effectiveProviders(region) {
  const mine = getProviders(region);
  const active = getActive(region).filter((id) => mine.includes(id));
  return active.length ? active : mine;
}
// Movies / Series / Both preference for the mood search.
export const getMediaType = () => (['movie', 'tv', 'all'].includes(read(K.mediaType, 'all')) ? read(K.mediaType, 'all') : 'all');
export const setMediaType = (v) => write(K.mediaType, v);

// "Date and era" filters of the mood search and genres pages: { release, era, sort } (see filters.js).
export const getFilters = () => read(K.filters, {});
export const setFilters = (v) => write(K.filters, v);

export const itemKey = (it) => `${it.media_type}:${it.id}`;

// "Not for me" titles: hidden from suggestions ({ 'movie:603': { title, at } }).
export const getHidden = () => read(K.hidden, {});
export const isHidden = (it, hidden = getHidden()) => !!hidden[itemKey(it)];
export function setHidden(it, on) {
  const all = getHidden();
  if (on) all[itemKey(it)] = { title: String(it.title || it.name || '').slice(0, 300), at: Date.now() };
  else delete all[itemKey(it)];
  write(K.hidden, all);
}
export const clearHidden = () => write(K.hidden, {});

export function getList() { return read(K.list, {}); }
export function getEntry(it) { return getList()[itemKey(it)] || null; }

// Rating from 1 to 5 on a seen title (0 clears it). Rating a title marks it as seen.
export function setRating(it, rating) {
  if (getEntry(it)?.status !== 'seen') setStatus(it, 'seen');
  const list = getList();
  const k = itemKey(it);
  if (rating >= 1 && rating <= 5) list[k].rating = Math.round(rating);
  else delete list[k].rating;
  list[k].updatedAt = Date.now();
  write(K.list, list);
}

// Adds fields to a saved title (runtime found later, series progress...).
export function patchEntry(key, fields) {
  const list = getList();
  if (!list[key]) return;
  list[key] = { ...list[key], ...fields };
  write(K.list, list);
}

// Titles imported from Letterboxd, IMDb or Trakt (already matched to TMDB): "seen" wins over "to watch",
// an existing rating is kept. Returns the number of titles added or changed.
export function importEntries(items) {
  const list = getList();
  let n = 0;
  for (const it of items) {
    const k = itemKey(it);
    const prev = list[k];
    const status = prev?.status === 'seen' || it.status === 'seen' ? 'seen' : 'towatch';
    const c = cleanEntry(k, {
      ...prev, ...it,
      title: it.title || it.name || prev?.title, date: it.release_date || it.first_air_date || it.date || prev?.date,
      status, rating: prev?.rating || it.rating,
      seenAt: status === 'seen' ? (prev?.seenAt || it.seenAt || Date.now()) : undefined,
      updatedAt: prev?.updatedAt || it.seenAt || Date.now(),
    });
    if (!c) continue;
    if (JSON.stringify(c) !== JSON.stringify(prev ? cleanEntry(k, prev) : null)) n++;
    list[k] = c;
  }
  write(K.list, list);
  return n;
}

export function setStatus(it, status) {
  const list = getList();
  const k = itemKey(it);
  if (!status) delete list[k];
  else {
    const prev = list[k] || {};
    list[k] = {
      ...prev,
      ...(status !== 'seen' ? { rating: undefined, seenAt: undefined, rewatches: undefined } : {}),
      id: it.id, media_type: it.media_type,
      title: it.title || it.name, poster_path: it.poster_path,
      date: it.release_date || it.first_air_date || '',
      vote_average: it.vote_average, genre_ids: it.genre_ids || (it.genres || []).map((g) => g.id),
      ...(Number(it.runtime) > 0 ? { runtime: Number(it.runtime) } : {}),
      status, updatedAt: Date.now(),
      // When it was seen, for "My year" (kept if it was already seen).
      ...(status === 'seen' ? { seenAt: prev.status === 'seen' && prev.seenAt ? prev.seenAt : Date.now() } : {}),
    };
  }
  write(K.list, list);
}

// Private notes: kept apart from the lists, so that no share link or QR transfer can carry them.
export const getNotes = () => read('cine.notes', {});
export const getNote = (it) => getNotes()[itemKey(it)] || '';
export function setNote(it, text) {
  const all = getNotes();
  const v = String(text || '').slice(0, NOTE_MAX);
  if (v.trim()) all[itemKey(it)] = v; else delete all[itemKey(it)];
  write('cine.notes', all);
}

// Custom lists.
export const getLists = () => cleanLists(read('cine.lists', []));
export function createList(name) {
  const lists = getLists();
  const id = `l${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const c = cleanLists([...lists, { id, name, items: {} }]);
  write('cine.lists', c);
  return c.some((l) => l.id === id) ? id : '';
}
export const deleteList = (id) => write('cine.lists', getLists().filter((l) => l.id !== id));
export function toggleInList(id, it) {
  const lists = getLists();
  const l = lists.find((x) => x.id === id);
  if (!l) return;
  const k = itemKey(it);
  if (l.items[k]) delete l.items[k]; else l.items[k] = cleanItem({ ...it, genre_ids: it.genre_ids || (it.genres || []).map((g) => g.id) });
  write('cine.lists', lists);
}

// Followed people (actors, directors).
export const getPeople = () => cleanPeople(read('cine.people', {}));
export function followPerson(p, on) {
  const all = getPeople();
  if (!on) delete all[p.id];
  else all[p.id] = { id: p.id, name: p.name, profile_path: p.profile_path, since: new Date().toISOString().slice(0, 10), sent: [], checked: Date.now() };
  write('cine.people', cleanPeople(all));
}
export function markPerson(id, sent = []) {
  const all = getPeople();
  if (!all[id]) return;
  all[id] = { ...all[id], sent: [...new Set([...all[id].sent, ...sent])], checked: Date.now() };
  write('cine.people', cleanPeople(all));
}

// Rewatch dates of a seen title.
export function setRewatch(it, time, on) {
  const e = getEntry(it);
  if (e?.status !== 'seen' || !time) return;
  const rest = (e.rewatches || []).filter((x) => x !== time);
  patchEntry(itemKey(it), { rewatches: cleanRewatches(on ? [...rest, time] : rest), updatedAt: Date.now() });
}

// "To watch" alerts: one snapshot per title ({ 'tv:1399': { region, prov, names, seasons, at } }) and pending alerts.
export const getSnaps = () => read(K.snaps, {});
export function setSnap(key, snap) {
  const all = getSnaps();
  all[key] = { ...snap, at: Date.now() };
  // Forget titles that left the "to watch" list.
  const list = getList();
  for (const k of Object.keys(all)) if (list[k]?.status !== 'towatch' && !list[k]?.follow) delete all[k];
  write(K.snaps, all);
}
// Alerts that still apply (the title is still in "to watch").
export function getAlerts() {
  const list = getList();
  const people = getPeople();
  return read(K.alerts, []).filter((a) => (a.kind === 'person' ? people[a.person] : list[a.key]?.status === 'towatch' || list[a.key]?.follow));
}
export function addAlerts(items) {
  if (!items.length) return;
  const keep = getAlerts().filter((a) => !items.some((b) => b.key === a.key && b.kind === a.kind));
  write(K.alerts, [...items.map((a) => ({ ...a, at: Date.now() })), ...keep].slice(0, 30));
}
export const dismissAlert = (key) => write(K.alerts, getAlerts().filter((a) => a.key !== key));
export const clearAlerts = () => write(K.alerts, []);

// Trending watch: returns a predicate telling whether an item is new since the last visit, then remembers the current ones.
export function diffTrending(items) {
  const before = new Set(read(K.trend, []));
  const firstRun = before.size === 0;
  const merged = new Set([...before, ...items.map(itemKey)]);
  write(K.trend, [...merged].slice(-600));
  return (it) => !firstRun && !before.has(itemKey(it));
}

// Imported data (backup file or QR transfer) is untrusted: keep only well-formed entries,
// with each field coerced to the expected type, so that nothing unexpected reaches the page.
const LIST_KEY = /^(movie|tv):\d{1,10}$/;
const PATH = /^\/[\w.-]{1,200}$/;
const str = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export function cleanEntry(k, e) {
  if (!LIST_KEY.test(k) || !e || typeof e !== 'object' || !['towatch', 'seen'].includes(e.status)) return null;
  const [type, id] = k.split(':');
  const rating = Math.round(num(e.rating));
  return {
    id: Number(id), media_type: type,
    title: str(e.title), poster_path: PATH.test(e.poster_path || '') ? e.poster_path : null,
    date: /^\d{4}(-\d{2}-\d{2})?$/.test(e.date || '') ? e.date : '',
    vote_average: Math.min(10, Math.max(0, num(e.vote_average))),
    genre_ids: Array.isArray(e.genre_ids) ? e.genre_ids.map(Number).filter((g) => Number.isInteger(g) && g > 0).slice(0, 20) : [],
    status: e.status, updatedAt: num(e.updatedAt),
    ...(e.status === 'seen' && rating >= 1 && rating <= 5 ? { rating } : {}),
    ...(e.status === 'seen' && num(e.seenAt) > 0 ? { seenAt: num(e.seenAt) } : {}),
    ...(e.status === 'seen' && cleanRewatches(e.rewatches).length ? { rewatches: cleanRewatches(e.rewatches) } : {}),
    ...(num(e.runtime) > 0 && num(e.runtime) < 2000 ? { runtime: Math.round(num(e.runtime)) } : {}),
    // Series progress: last episode seen ({ s, e }) and "followed" flag.
    ...(type === 'tv' && e.progress && Number.isInteger(e.progress.s) && Number.isInteger(e.progress.e) && e.progress.s >= 0 && e.progress.e >= 0
      ? { progress: { s: Math.min(e.progress.s, 999), e: Math.min(e.progress.e, 9999) } } : {}),
    ...(type === 'tv' && e.follow === true ? { follow: true } : {}),
  };
}
const cleanIds = (ids) => (Array.isArray(ids) ? [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 200) : []);

export function exportData() {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), list: getList(), lists: getLists(), people: getPeople(), notes: getNotes() }, null, 2);
}
export function importData(json) {
  const data = JSON.parse(json);
  if (!data || typeof data.list !== 'object') throw Object.assign(new Error('Unrecognised file'), { code: 'errBadFile' });
  const list = getList();
  let n = 0;
  for (const [k, e] of Object.entries(data.list)) {
    const c = cleanEntry(k, e);
    if (c) { list[k] = c; n++; }
  }
  write(K.list, list);
  mergeLibrary(data);
  write('cine.notes', { ...getNotes(), ...cleanNotes(data.notes) });
  return n;
}
// Custom lists and followed people from a backup or a transfer, added to the ones here.
function mergeLibrary(data) {
  const lists = getLists();
  for (const l of cleanLists(data.lists)) {
    const mine = lists.find((x) => x.id === l.id);
    if (mine) Object.assign(mine.items, l.items); else lists.push(l);
  }
  write('cine.lists', cleanLists(lists));
  write('cine.people', cleanPeople({ ...cleanPeople(data.people), ...getPeople() }));
}

// Transfer to another device (QR code): TMDB key, language, country, services, theme and, optionally, the lists.
export function exportTransfer(withLists = true) {
  return {
    v: 1, key: getKey(), lang: getLang(), region: getRegion(), theme: getTheme(),
    providers: read(K.providers, null), mediaType: read(K.mediaType, null),
    ...(withLists ? { list: getList(), lists: getLists(), people: getPeople() } : {}), // never the private notes
  };
}
// Applies a received transfer. Lists are merged (the most recent version of each title wins).
// Returns the number of titles received.
export function importTransfer(d) {
  if (!d || d.v !== 1) throw new Error('Unrecognised transfer');
  if (typeof d.key === 'string' && d.key.trim()) setKey(d.key);
  if (/^[a-z]{2,3}$/.test(d.lang || '')) setLang(d.lang);
  if (/^[A-Z]{2}$/.test(d.region || '')) setRegion(d.region);
  if (['auto', 'light', 'dark'].includes(d.theme)) setTheme(d.theme);
  if (d.providers && typeof d.providers === 'object' && !Array.isArray(d.providers)) {
    const providers = {};
    for (const [region, ids] of Object.entries(d.providers)) if (/^[A-Z]{2}$/.test(region)) providers[region] = cleanIds(ids);
    write(K.providers, providers);
  }
  if (['movie', 'tv', 'all'].includes(d.mediaType)) setMediaType(d.mediaType);
  mergeLibrary(d);
  if (!d.list || typeof d.list !== 'object') return 0;
  const list = getList();
  let n = 0;
  for (const [k, e] of Object.entries(d.list)) {
    const c = cleanEntry(k, e);
    if (!c) continue;
    n++;
    // Rewatch dates of both devices are kept.
    const dates = cleanRewatches([...(list[k]?.rewatches || []), ...(c.rewatches || [])]);
    if (!list[k] || c.updatedAt > (list[k].updatedAt || 0)) list[k] = c;
    if (list[k].status === 'seen' && dates.length) list[k] = { ...list[k], rewatches: dates };
  }
  write(K.list, list);
  return n;
}
