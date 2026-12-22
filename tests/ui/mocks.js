// Fake TMDB, image CDN, YouTube and ntfy.sh for the UI tests: no network and no TMDB key needed.
// Every title, person and service below is invented; posters are generated SVGs.

const movie = (id, title, date, genres, vote, overview) => ({ id, media_type: 'movie', title, release_date: date, genre_ids: genres, vote_average: vote, vote_count: 2000, popularity: 1000 - id, poster_path: `/poster-${id}.jpg`, backdrop_path: `/backdrop-${id}.jpg`, overview });
const show = (id, name, date, genres, vote, overview) => ({ id, media_type: 'tv', name, first_air_date: date, genre_ids: genres, vote_average: vote, vote_count: 1500, popularity: 1000 - id, poster_path: `/poster-${id}.jpg`, backdrop_path: `/backdrop-${id}.jpg`, overview });

export const MOVIES = [
  movie(101, 'Le Dîner des Malins', '2023-03-15', [35], 7.4, 'Un repas de famille qui tourne au jeu de piste.'),
  movie(102, 'Brume sur Saint-Malo', '2022-10-05', [9648, 53], 7.1, 'Une enquête dans le brouillard breton.'),
  movie(103, 'Les Étoiles de Juillet', '2024-07-01', [18, 10749], 7.8, 'Un été, deux musiciens, une dernière tournée.'),
  movie(104, 'Orbite Basse', '2021-11-20', [878, 28], 6.9, 'Une station spatiale perd le contact avec la Terre.'),
  movie(105, 'Le Petit Renard Bleu', '2023-12-06', [16, 10751], 8.0, 'Un renardeau traverse la forêt pour retrouver sa mère.'),
  movie(106, 'Couteau Suisse', '2020-02-12', [35, 80], 6.8, 'Trois cambrioleurs maladroits et un coffre vide.'),
  movie(107, 'La Nuit du Phare', '2019-10-31', [27], 6.4, 'Un gardien de phare entend des voix.'),
  movie(108, 'Course contre la Montre', '2024-04-10', [28, 53], 7.0, 'Une coursière a une heure pour livrer un colis piégé.'),
  movie(109, 'Mon Voisin le Chef', '2022-06-22', [35, 10749], 7.2, 'Un critique gastronomique emménage à côté d\'un chef.'),
  movie(110, 'Les Cartographes', '2018-09-14', [12, 18], 7.6, 'Deux sœurs cartographient une île inconnue.'),
  movie(111, 'Fréquence Fantôme', '2023-01-18', [9648, 878], 7.3, 'Une radio capte des messages venus du futur.'),
  movie(112, 'Le Grand Saut', '2021-05-05', [18], 7.5, 'Une plongeuse olympique prépare son retour.'),
  movie(113, 'Panique au Musée', '2024-02-14', [35, 10751], 6.7, 'Une nuit enfermés au musée d\'histoire naturelle.'),
  movie(114, 'L\'Affaire Verlaine', '2017-11-08', [80, 18], 7.9, 'Un procès qui divise tout un village.'),
  movie(115, 'Néons', '2022-08-30', [53, 80], 6.9, 'Une détective privée dans une ville qui ne dort jamais.'),
  movie(116, 'Le Jardin Suspendu', '2020-04-01', [14, 10751], 7.4, 'Une fillette découvre un jardin sur le toit de son immeuble.'),
  movie(117, 'Dernier Métro pour Lyon', '2023-09-27', [35, 18], 7.0, 'Deux inconnus ratent le même train.'),
  movie(118, 'Signal', '2019-03-03', [878, 53], 6.6, 'Un astronome reçoit un signal impossible.'),
];

export const SHOWS = [
  show(201, 'Les Gardiens du Port', '2021-09-10', [80, 18], 8.1, 'Une brigade portuaire face aux trafics.'),
  show(202, 'Colocs', '2022-01-12', [35], 7.6, 'Cinq colocataires, un appartement, zéro intimité.'),
  show(203, 'Station Céleste', '2023-03-01', [10765, 18], 8.3, 'La vie à bord du premier hôtel en orbite.'),
  show(204, 'Mystères à Carnac', '2020-10-02', [9648, 80], 7.4, 'Une gendarme enquête entre les menhirs.'),
  show(205, 'La Brigade des Saveurs', '2024-02-20', [35, 10751], 7.2, 'Un concours de cuisine entre familles.'),
  show(206, 'Les Héritiers', '2019-05-15', [18], 7.9, 'Une fratrie se déchire autour d\'un domaine viticole.'),
  show(207, 'Pixel & Plume', '2022-11-05', [16, 10751], 8.0, 'Un robot et un oiseau parcourent le monde.'),
  show(208, 'Zone Blanche', '2021-04-18', [9648, 10765], 7.7, 'Une ville sans réseau où les gens disparaissent.'),
];

// TMDB keywords of a few titles (era filter): 19th century, future, World War II.
export const KEYWORDS = { 110: [207928], 104: [2964], 111: [2964], 118: [2964], 114: [1956], 203: [2964] };

const ALL = [...MOVIES, ...SHOWS];
const byKey = new Map(ALL.map((it) => [`${it.media_type}:${it.id}`, it]));
const titleOf = (it) => it.title || it.name;

export const PROVIDERS = [
  { provider_id: 8, provider_name: 'Netflix', logo_path: '/logo-8.jpg', display_priority: 1 },
  { provider_id: 119, provider_name: 'Prime Video', logo_path: '/logo-119.jpg', display_priority: 2 },
  { provider_id: 337, provider_name: 'Disney+', logo_path: '/logo-337.jpg', display_priority: 3 },
  { provider_id: 381, provider_name: 'Canal+', logo_path: '/logo-381.jpg', display_priority: 4 },
  { provider_id: 2, provider_name: 'Apple TV', logo_path: '/logo-2.jpg', display_priority: 5 },
  { provider_id: 3, provider_name: 'Google Play', logo_path: '/logo-3.jpg', display_priority: 6 },
];
const prov = (id) => PROVIDERS.find((p) => p.provider_id === id);

export const PEOPLE = [
  { id: 501, name: 'Camille Roussel', character: 'Inès', birthday: '1986-04-12', place_of_birth: 'Nantes, France' },
  { id: 502, name: 'Théo Marchand', character: 'Paul', birthday: '1979-09-02', place_of_birth: 'Lyon, France' },
  { id: 503, name: 'Nadia Benali', character: 'Sophie', birthday: '1991-01-25', place_of_birth: 'Marseille, France' },
  { id: 504, name: 'Hugo Lefèvre', character: 'Le commissaire', birthday: '1968-12-07', place_of_birth: 'Lille, France' },
  { id: 505, name: 'Léa Fontaine', character: 'Margot', birthday: '1995-06-30', place_of_birth: 'Bordeaux, France' },
  { id: 506, name: 'Karim Duval', character: 'Le voisin', birthday: '1983-03-18', place_of_birth: 'Toulouse, France' },
];

const GENRES = { 12: 'Aventure', 14: 'Fantastique', 16: 'Animation', 18: 'Drame', 27: 'Horreur', 28: 'Action', 35: 'Comédie', 53: 'Thriller', 80: 'Crime', 878: 'Science-Fiction', 9648: 'Mystère', 10749: 'Romance', 10751: 'Familial', 10765: 'Science-Fiction & Fantastique' };

// Watch offers per title: by default Netflix + rent on Apple TV; the alerts test changes tv:206.
const offers = (it) => ({
  FR: { link: 'https://example.org/offers', flatrate: [prov(it.id % 2 ? 8 : 337)], rent: [prov(2)], buy: [prov(3)] },
  BE: { link: 'https://example.org/offers', flatrate: [prov(119)] },
});

export function details(type, id, overrides = {}) {
  const it = byKey.get(`${type}:${id}`) || (type === 'movie' ? MOVIES[0] : SHOWS[0]);
  const genres = it.genre_ids.map((g) => ({ id: g, name: GENRES[g] || String(g) }));
  return {
    ...it,
    genres,
    tagline: 'Un titre inventé pour les tests.',
    belongs_to_collection: type === 'movie' && (it.id === 111 || it.id === 104) ? { id: 900, name: 'Saga Fréquence' } : null,
    runtime: type === 'movie' ? 104 : undefined,
    number_of_seasons: type === 'tv' ? 2 : undefined,
    seasons: type === 'tv' ? [{ season_number: 0, air_date: '2020-01-01', episode_count: 2 }, { season_number: 1, air_date: '2021-01-01', episode_count: 8 }, { season_number: 2, air_date: '2023-01-01', episode_count: 6 }] : undefined,
    last_episode_to_air: type === 'tv' ? { season_number: 2, episode_number: 4 } : undefined,
    next_episode_to_air: type === 'tv' ? { season_number: 2, episode_number: 5, air_date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10) } : undefined,
    status: type === 'tv' ? 'Returning Series' : 'Released',
    created_by: type === 'tv' ? [{ name: 'Alice Moreau' }] : undefined,
    videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'test-trailer' }] },
    'watch/providers': { results: offers(it) },
    credits: {
      cast: PEOPLE.map((p, i) => ({ ...p, profile_path: i % 3 === 2 ? null : `/face-${p.id}.jpg` })),
      crew: [{ job: 'Director', name: 'Alice Moreau' }],
    },
    ...overrides,
  };
}

function personData(id) {
  const p = PEOPLE.find((x) => x.id === Number(id)) || PEOPLE[0];
  return {
    ...p,
    profile_path: `/face-${p.id}.jpg`,
    biography: `${p.name} est une figure inventée pour les tests de Choisis Ton Film. `.repeat(14).trim(),
    combined_credits: {
      cast: ALL.slice(0, 14).map((it, i) => ({ ...it, character: `Rôle ${i + 1}` })),
      crew: [{ ...MOVIES[5], job: 'Director' }],
    },
  };
}

const PAGE = 10;
const page = (list, p) => ({ page: p, total_pages: Math.ceil(list.length / PAGE), total_results: list.length, results: list.slice((p - 1) * PAGE, p * PAGE) });

// Answers one TMDB API call: (pathname without /3, searchParams) -> JSON body.
export function tmdbAnswer(path, q, state = {}) {
  const p = Number(q.get('page') || 1);
  let m;
  if (path === '/configuration') return { images: {} };
  if ((m = /^\/watch\/providers\/(movie|tv)$/.exec(path))) return { results: PROVIDERS };
  if ((m = /^\/trending\/(all|movie|tv)\/\w+$/.exec(path))) {
    const list = m[1] === 'movie' ? MOVIES : m[1] === 'tv' ? SHOWS : ALL;
    return page(list, p);
  }
  if ((m = /^\/discover\/(movie|tv)$/.exec(path))) {
    const pool = m[1] === 'movie' ? MOVIES : SHOWS;
    const want = (q.get('with_genres') || '').split('|').filter(Boolean).map(Number);
    const hits = want.length ? pool.filter((it) => it.genre_ids.some((g) => want.includes(g))) : pool;
    let list = hits.length ? hits : pool;
    // "Date and era" filters: release dates, era keywords and date sorts, like TMDB.
    const dateKey = m[1] === 'movie' ? 'primary_release_date' : 'first_air_date';
    const dateOf = (it) => it.release_date || it.first_air_date;
    const from = q.get(`${dateKey}.gte`);
    const to = q.get(`${dateKey}.lte`);
    const kw = (q.get('with_keywords') || '').split('|').filter(Boolean).map(Number);
    if (from || to || kw.length) {
      list = pool.filter((it) => (!want.length || it.genre_ids.some((g) => want.includes(g)) || kw.length)
        && (!from || dateOf(it) >= from) && (!to || dateOf(it) <= to)
        && (!kw.length || (KEYWORDS[it.id] || []).some((k) => kw.includes(k))));
    }
    const sort = q.get('sort_by') || '';
    if (sort.startsWith(dateKey)) list = [...list].sort((a, b) => (sort.endsWith('.asc') ? 1 : -1) * dateOf(a).localeCompare(dateOf(b)));
    return page(list, p);
  }
  if (path === '/movie/now_playing') return page(MOVIES.slice(0, 12), p);
  if (path === '/movie/upcoming') {
    // Release dates from 3 days ago (filtered out by the app) to a few weeks ahead.
    const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    return page(MOVIES.slice(6, 16).map((it, i) => ({ ...it, release_date: day(i * 5 - 3) })), p);
  }
  if ((m = /^\/find\/(tt\d+)$/.exec(path))) return { movie_results: m[1] === 'tt0000105' ? [MOVIES[4]] : [], tv_results: m[1] === 'tt0000203' ? [SHOWS[2]] : [] };
  if ((m = /^\/search\/(movie|tv)$/.exec(path))) {
    const plain = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const pool = m[1] === 'movie' ? MOVIES : SHOWS;
    const y = q.get('primary_release_year') || q.get('first_air_date_year');
    const hits = pool.filter((it) => plain(titleOf(it)) === plain(q.get('query') || '') && (!y || (it.release_date || it.first_air_date).startsWith(y)));
    return page(hits, p);
  }
  if (path === '/search/multi') {
    const words = (q.get('query') || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);
    const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const hits = ALL.filter((it) => words.some((w) => plain(titleOf(it)).includes(w)));
    return page(hits, p);
  }
  if ((m = /^\/(movie|tv)\/(\d+)\/(recommendations|similar)$/.exec(path))) {
    const pool = m[1] === 'movie' ? MOVIES : SHOWS;
    return page(pool.filter((it) => it.id !== Number(m[2])), 1);
  }
  if ((m = /^\/(movie|tv)\/(\d+)$/.exec(path))) return details(m[1], m[2], state.details?.[`${m[1]}:${m[2]}`]);
  // A saga of two invented movies; 111 is the second part.
  if (path === '/collection/900') return { id: 900, name: 'Saga Fréquence', parts: [MOVIES[10], MOVIES[3]] };
  if ((m = /^\/person\/(\d+)$/.exec(path))) return personData(m[1]);
  return null;
}

// Deterministic poster / backdrop / face / logo SVG from an image path.
const COLORS = [['#ff6b6b', '#5f27cd'], ['#feca57', '#ee5253'], ['#48dbfb', '#0abde3'], ['#1dd1a1', '#10ac84'], ['#ff9ff3', '#f368e0'], ['#54a0ff', '#2e86de'], ['#c8d6e5', '#576574'], ['#ff9f43', '#e15f41']];
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function imageSvg(url) {
  const file = url.split('/').pop();
  const [, kind, id] = /^(\w+)-(\d+)/.exec(file) || [null, 'poster', '0'];
  const n = Number(id);
  const [a, b] = COLORS[n % COLORS.length];
  const grad = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  if (kind === 'logo') {
    const name = prov(n)?.provider_name || '?';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="92" height="92" viewBox="0 0 92 92">${grad}<rect width="92" height="92" rx="18" fill="url(#g)"/><text x="46" y="56" font-family="sans-serif" font-size="30" font-weight="700" text-anchor="middle" fill="#fff">${xml(name.slice(0, 2))}</text></svg>`;
  }
  if (kind === 'face') {
    const p = PEOPLE.find((x) => x.id === n);
    const ini = (p?.name || '?').split(' ').map((w) => w[0]).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="185" height="278" viewBox="0 0 185 278">${grad}<rect width="185" height="278" fill="url(#g)"/><circle cx="92" cy="105" r="48" fill="rgba(255,255,255,.35)"/><rect x="32" y="165" width="120" height="90" rx="60" fill="rgba(255,255,255,.35)"/><text x="92" y="118" font-family="sans-serif" font-size="36" font-weight="700" text-anchor="middle" fill="#fff">${xml(ini)}</text></svg>`;
  }
  const it = byKey.get(`movie:${n}`) || byKey.get(`tv:${n}`);
  const title = it ? titleOf(it) : `#${n}`;
  if (kind === 'backdrop') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">${grad}<rect width="1280" height="720" fill="url(#g)"/><circle cx="1050" cy="160" r="110" fill="rgba(255,255,255,.18)"/><path d="M0 560 L320 380 L560 520 L860 300 L1280 560 L1280 720 L0 720Z" fill="rgba(0,0,0,.25)"/><text x="60" y="660" font-family="sans-serif" font-size="56" font-weight="700" fill="rgba(255,255,255,.85)">${xml(title)}</text></svg>`;
  }
  const words = title.split(' ');
  const lines = []; let cur = '';
  for (const w of words) { if ((`${cur} ${w}`).trim().length > 12) { lines.push(cur.trim()); cur = w; } else cur = `${cur} ${w}`; }
  lines.push(cur.trim());
  const text = lines.map((l, i) => `<text x="171" y="${330 + i * 50 - (lines.length - 1) * 25}" font-family="sans-serif" font-size="40" font-weight="700" text-anchor="middle" fill="#fff">${xml(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="342" height="513" viewBox="0 0 342 513">${grad}<rect width="342" height="513" fill="url(#g)"/><circle cx="171" cy="150" r="70" fill="rgba(255,255,255,.2)"/>${text}<text x="171" y="470" font-family="sans-serif" font-size="22" text-anchor="middle" fill="rgba(255,255,255,.8)">${it?.media_type === 'tv' ? 'SÉRIE' : 'FILM'} · ${xml((it?.release_date || it?.first_air_date || '').slice(0, 4))}</text></svg>`;
}

const TRAILER_HTML = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;height:100vh;display:grid;place-items:center;background:#000;color:#fff;font:600 28px sans-serif">
<div style="text-align:center"><div style="font-size:72px">▶</div>Simulated trailer (YouTube is mocked in tests)</div></body></html>`;

const CORS = { 'access-control-allow-origin': '*' };

// In-memory ntfy.sh relay, shared by every browser context of a test (for phone -> TV pairing).
export function createRelay() {
  const topics = new Map();
  return {
    topics,
    async handle(route) {
      const req = route.request();
      const url = new URL(req.url());
      const topic = url.pathname.split('/')[1];
      if (req.method() === 'POST') {
        if (!topics.has(topic)) topics.set(topic, []);
        topics.get(topic).push(req.postData() || '');
        return route.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: '{}' });
      }
      const lines = (topics.get(topic) || []).map((message, i) => JSON.stringify({ id: String(i), event: 'message', topic, message })).join('\n');
      return route.fulfill({ status: 200, headers: CORS, contentType: 'application/x-ndjson', body: lines });
    },
  };
}

// Installs every network mock on a browser context. Returns a log of TMDB calls (pathnames).
export async function installMocks(context, { relay = createRelay(), state = {} } = {}) {
  const calls = [];
  calls.urls = []; // full URLs, to check the query parameters
  await context.route('https://api.themoviedb.org/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/3/, '');
    calls.push(path);
    calls.urls.push(url);
    if (state.rejectKey) return route.fulfill({ status: 401, headers: CORS, contentType: 'application/json', body: '{"status_message":"Invalid API key"}' });
    const body = tmdbAnswer(path, url.searchParams, state);
    if (!body) return route.fulfill({ status: 404, headers: CORS, body: '{}' });
    return route.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route('https://image.tmdb.org/**', (route) => route.fulfill({ status: 200, headers: CORS, contentType: 'image/svg+xml', body: imageSvg(route.request().url()) }));
  await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TRAILER_HTML }));
  await context.route('https://ntfy.sh/**', (route) => relay.handle(route));
  return calls;
}

// Fake Web Speech API: "hears" a fixed sentence, so the 🎤 button can be tested without a microphone.
export function fakeSpeech(sentence) {
  class FakeRecognition {
    start() {
      window.__speechStarted = (window.__speechStarted || 0) + 1;
      window.__speechLang = this.lang;
      setTimeout(() => {
        const result = (final) => { const r = [{ transcript: sentence }]; r.isFinal = final; return r; };
        this.onresult?.({ results: [result(false)] });
        setTimeout(() => { this.onresult?.({ results: [result(true)] }); this.onend?.(); }, 300);
      }, 400);
    }
    stop() { this.onend?.(); }
  }
  window.SpeechRecognition = FakeRecognition;
  window.webkitSpeechRecognition = FakeRecognition;
}
