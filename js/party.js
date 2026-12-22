// Movie night with several people: one screen (often the TV) shows a QR code, everyone swipes the same
// titles on their phone, and the titles liked by everyone come out as a "match".
//
// No account and no server of our own: messages go through the public ntfy.sh relay, end-to-end
// encrypted with the key that only travels in the link's #fragment (same scheme as pair.js).
//   host  -> { k: 'deck', items: [...] }                        the titles to vote on
//   guest -> { k: 'votes', who, name, likes: [...], nopes: [...], done }   the guest's votes so far
// Each guest sends its whole vote list again after a few votes (latest one wins), so a lost or
// repeated message does no harm and the relay sees few requests.

import { seal, open, split, newSession } from './pair.js?v=26';

const RELAY = 'https://ntfy.sh';

export const newParty = newSession;
export const partyLink = (base, s) => `${base}#party=${s.topic}.${s.secret}`;
export function parseParty(hash) {
  const m = /^#party=(cine-[\w-]{20,40})\.([\w-]{20,30})$/.exec(hash || '');
  return m ? { topic: m[1], secret: m[2] } : null;
}

// Every complete send among the messages (chunks "<id>/<i>/<n>/<text>"), in the order they started.
export function joinAll(messages) {
  const sends = new Map();
  for (const m of messages) {
    const p = /^([\w-]+)\/(\d+)\/(\d+)\/(.*)$/s.exec(m || '');
    if (!p) continue;
    const [, id, i, n, part] = p;
    if (!sends.has(id)) sends.set(id, { n: Number(n), parts: new Map() });
    sends.get(id).parts.set(Number(i), part);
  }
  const out = [];
  for (const [id, s] of sends) if (s.parts.size === s.n) out.push({ id, text: Array.from({ length: s.n }, (_, i) => s.parts.get(i)).join('') });
  return out;
}

// Deck items keep only what the vote needs (guests may have no TMDB key: posters come from the image CDN).
const PATH = /^\/[\w.-]{1,200}$/;
export function deckItem(it) {
  return {
    id: Number(it.id), media_type: it.media_type === 'tv' ? 'tv' : 'movie',
    title: String(it.title || it.name || '').slice(0, 200),
    date: String(it.release_date || it.first_air_date || it.date || '').slice(0, 10),
    poster_path: PATH.test(it.poster_path || '') ? it.poster_path : null,
    vote_average: Math.min(10, Math.max(0, Number(it.vote_average) || 0)),
    overview: String(it.overview || '').slice(0, 280),
  };
}
const key = (it) => `${it.media_type}:${it.id}`;
const KEY = /^(movie|tv):\d{1,10}$/;

// Received messages are untrusted: keep only well-formed ones.
export function cleanMessage(m) {
  if (!m || typeof m !== 'object') return null;
  if (m.k === 'deck' && Array.isArray(m.items)) return { k: 'deck', items: m.items.slice(0, 60).map(deckItem).filter((it) => it.id > 0 && it.title) };
  if (m.k === 'votes' && /^[\w-]{4,32}$/.test(m.who || '')) {
    const keys = (a) => (Array.isArray(a) ? [...new Set(a.filter((x) => KEY.test(x)))].slice(0, 60) : []);
    return { k: 'votes', who: m.who, name: String(m.name || '').slice(0, 30), likes: keys(m.likes), nopes: keys(m.nopes), done: m.done === true };
  }
  return null;
}

// Party state from all messages so far: the deck (latest), each guest's latest votes, likes per title,
// "matches" (liked by every guest, with at least 2 guests) and the ranking.
export function tally(messages) {
  let deck = [];
  const guests = new Map();
  for (const m of messages) {
    if (m.k === 'deck') deck = m.items;
    if (m.k === 'votes') guests.set(m.who, m);
  }
  const likes = new Map(deck.map((it) => [key(it), 0]));
  for (const g of guests.values()) for (const k of g.likes) if (likes.has(k)) likes.set(k, likes.get(k) + 1);
  const n = guests.size;
  const ranked = deck.map((it) => ({ ...it, likes: likes.get(key(it)) || 0 })).filter((it) => it.likes > 0)
    .sort((a, b) => b.likes - a.likes || b.vote_average - a.vote_average);
  return {
    deck,
    guests: [...guests.values()].map((g) => ({ who: g.who, name: g.name, voted: g.likes.length + g.nopes.length, done: g.done })),
    ranked,
    matches: n >= 2 ? ranked.filter((it) => it.likes === n) : [],
  };
}

export async function post(session, obj, relay = RELAY) {
  for (const body of split(await seal(obj, session.secret))) {
    const r = await fetch(`${relay}/${session.topic}`, { method: 'POST', body });
    if (!r.ok) throw new Error(`Relay ${r.status}`);
  }
}

// Follows the channel with one streaming request (reconnects after a cut). onMessages(list) gets every
// decrypted, validated message received so far, in order. Returns a function that stops listening.
export function follow(session, onMessages, onError, { relay = RELAY, retry = 3000 } = {}) {
  let stopped = false;
  let ctrl = null;
  let timer = 0;
  const seen = new Set();
  const chunks = [];
  const opened = new Map(); // send id -> message (or null when it did not decrypt)
  let since = 'all';
  const handle = async () => {
    const out = [];
    for (const { id, text } of joinAll(chunks)) {
      if (!opened.has(id)) { try { opened.set(id, cleanMessage(await open(text, session.secret))); } catch { opened.set(id, null); } }
      if (opened.get(id)) out.push(opened.get(id));
    }
    if (!stopped) onMessages(out);
  };
  const run = async () => {
    if (stopped) return;
    ctrl = new AbortController();
    try {
      const r = await fetch(`${relay}/${session.topic}/json?since=${encodeURIComponent(since)}`, { signal: ctrl.signal });
      if (!r.ok || !r.body) throw new Error(`Relay ${r.status}`);
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();
        let fresh = false;
        for (const l of lines) {
          let m; try { m = JSON.parse(l); } catch { continue; }
          if (m?.event !== 'message' || seen.has(m.id)) continue;
          seen.add(m.id); since = m.id; chunks.push(m.message); fresh = true;
        }
        if (fresh) await handle();
      }
      if (buf.trim()) {
        try { const m = JSON.parse(buf); if (m?.event === 'message' && !seen.has(m.id)) { seen.add(m.id); since = m.id; chunks.push(m.message); await handle(); } } catch { /* partial line */ }
      }
    } catch (e) { if (!stopped && e?.name !== 'AbortError') onError?.(e); }
    if (!stopped) timer = setTimeout(run, retry);
  };
  run();
  return () => { stopped = true; clearTimeout(timer); ctrl?.abort(); };
}

export const itemKey = key;
