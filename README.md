<p align="center"><b>English</b> · <a href="README.drj.md">Darija</a> · <a href="README.de.md">Deutsch</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português</a></p>

<p align="center">
  <img src="docs/banner.en.svg" alt="Choose Your Movie: say what you feel like watching, the app finds the movie or series" width="100%">
</p>

<p align="center">
  <a href="https://rliu-labs.github.io/choisis-ton-film/"><b>▶ Try the app</b></a>
  ·
  <a href="#features">Features</a>
  ·
  <a href="#how-it-works">How it works</a>
  ·
  <a href="#security-and-privacy">Security</a>
  ·
  <a href="#run-locally">Run locally</a>
</p>

<p align="center">
  <a href="https://rliu-labs.github.io/choisis-ton-film/"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-e5484d?style=flat-square"></a>
  <a href="https://github.com/rliu-labs/choisis-ton-film/actions/workflows/tests.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/rliu-labs/choisis-ton-film/tests.yml?branch=main&label=tests&style=flat-square"></a>
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5a0fc8?style=flat-square">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-3fb67d?style=flat-square">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-native_modules-f7df1e?style=flat-square&logo=javascript&logoColor=black">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-blue?style=flat-square"></a>
</p>

---

**Choose Your Movie** answers the question everyone asks every evening: *"what shall we watch?"*.
You describe what you feel like watching the way you would tell a friend, **in English, French, Spanish, German, Italian, Portuguese or Moroccan Darija**, and the app suggests matching movies and series, along with **where to stream them legally in your country** (about 140 countries).

> "A cozy, funny night with some mystery, like Knives Out"
> → moods *cozy, funny, mystery* · no horror or thriller · similar to *Knives Out*

It is an installable web app (PWA) with no server, no account and no dependencies: plain HTML, CSS and native JavaScript.

<p align="center">
  <img src="docs/home.en.png" alt="Choose Your Movie home screen" width="760">
</p>

## Features

| | |
|---|---|
| 💬 **Mood search** | Natural-language search that understands slang: moods, genres to avoid, movie or series, recent / short / classic, and a reference title ("like Dark", "comme Dark", "como Dark", "b7al Dark"). |
| 🌍 **7 languages** | Interface and search in **English**, **Darija** (Moroccan), **German**, **Spanish**, **French**, **Italian** and **Portuguese**; Darija is written in Latin script, with the digits 3, 7, 9… The app opens in English, and you can switch in one click from the header dropdown (globe) or in the settings. |
| 📺 **Movies and series** | Search, genres, trending, ratings and recommendations cover both movies and series. On the search page, one click picks **Movies**, **Series** or **Both**. |
| 🍿 **My streaming services** | In the settings, tick your subscriptions (Netflix, Prime Video and Disney+ by default; Canal+, Max… depending on your country). They become buttons on the search page: "All" searches across all your services, and clicking one narrows it down. Your services are also highlighted on every title page. |
| 📍 **Your country** | Pick your country of residence among about 140 countries (Europe, Americas, Africa, Middle East, Asia, Oceania), right from the title page: the services shown are the ones available where you live. |
| 🔥 **Trending** | This week's trending movies and series, with a **New** badge on what appeared since your last visit. |
| 🎭 **Genres** | Browse by genre, popularity or rating. |
| 📅 **Date & era** | Sort by newest, oldest or top rated, filter by release period (recent, a decade, before 1970) and by the era the story takes place in (Prehistory, Middle Ages, World War II, the future…), on the search and genres pages. Saying “a 90s thriller” or “set in the Middle Ages” in a sentence works too. |
| 🎬 **Title page** | Overview, director, cast with photos, trailer played right in the page, and the legal streaming offers in the chosen country (subscription, free, rent, buy). Tap an actor to see their other movies and series. |
| ⭐ **Taste profile** | Rate the titles you have seen from 1 to 5 stars: the app works out which genres you like or avoid, adjusts the ranking of every search and offers a "Recommended for you" selection. |
| 📋 **My lists** | "To watch" and "Seen", stored in the browser, with JSON export / import to move to another device. |
| 📱 **Installable** | On desktop (Chrome, Edge), Android and iPhone; the interface stays available offline. |
| 🖥️ **TV mode** | On a smart TV or a TV box (Android TV, Google TV, Fire TV, Samsung, LG…) the app switches by itself to a large display that reads from the sofa, driven with the remote: arrows to move, OK to open, Back to close. You can force it in the settings (Display: Auto, Phone / computer, TV) or with `?tv=1` in the address. |
| 🔎 **Title search and voice** | Search by mood or by title, with suggestions as you type, a 🎤 button to speak your search, and **Show more** under every list. |
| 📲 **From phone to TV in one scan** | Scan the QR code shown on the TV with your phone: the TV gets your key, settings and lists. |
| 🌗 **Light or dark theme** | Auto, light or dark. |
| 🔔 **Watchlist alerts** | A banner tells you when a title from your "To watch" list arrives on one of your services or gets a new season. |
| 🎲 **Pick for me** | Can't decide? One button draws a title from your results, your "To watch" list or what's popular on your services, with "Another idea" to draw again. |
| 🎚️ **More filters** | Length (≤ 1h30, ≤ 2h, over 2h), age rating (all ages, up to 12, up to 16), **free only** (free services with or without ads), and hide titles you have already seen. **Not for me** on a title page removes it from suggestions. |
| 🔗 **Share** | Share a title or your "To watch" list: share sheet on a phone, link and QR code on a computer or TV. A shared list opens with "Add to To watch". |
| 👥 **Movie night together** | The TV shows a QR code, everyone swipes the same titles on their phone (no key or account needed), and the titles everyone likes come out as a match. End-to-end encrypted through the ntfy.sh relay. |
| 📺 **Series follow-up** | Follow a series episode by episode: next episode to watch, episodes to catch up, calendar of the coming episodes and an alert for each new one. |
| 📲 **Phone notifications** | Alerts (new service, new season, new episode) can also reach your phone through the free ntfy app, with no account. |
| 📥 **Import Letterboxd, IMDb, Trakt** | Load your seen titles, ratings and watchlists from their export files (Letterboxd .zip, IMDb .csv, Trakt .json): your taste profile works from day one. |
| 📊 **My year** | Your year in movies and series: titles seen, hours of movies, average rating, favourite decade, titles per month, top genres and favourites. |
| 🎟️ **In cinemas and coming soon** | What's showing now and the next cinema releases in your country, next to the trending titles. |
| 🏆 **Three for tonight** | Every mood search starts with three titles not seen yet, each with the reasons it suits you; the full list is one click away. |
| 🏷️ **Removable tags** | What the app understood is shown as tags: tap × to drop one. |
| 👪 **Who is watching?** | Just me, two of us, family or friends. Family evenings keep to all-ages ratings. The choice is never saved. |
| 🎞️ **Sagas in order** | A movie page lists its saga in release order and points out the part you are missing. |
| ⭐ **Follow people** | Follow an actor or director and get an alert when something new of theirs comes out. |
| 🗂️ **Own lists and private notes** | Make your own lists and keep a private note on a title. Notes are never shared or sent by QR code. |
| 🔁 **Rewatches** | Record the date of each time you watch a title again. |

## Works on every screen

The same app adapts to the device it runs on, with nothing to configure:

| Device | Layout and controls | Tested browsers |
|---|---|---|
| 📱 **Phone** | One-column layout, large touch targets, can be installed on the home screen. | Safari (iPhone), Chrome (Android) |
| 💻 **Computer** | Wide grid of posters, mouse or keyboard (Tab, Enter, Escape). | Chrome, Edge, Firefox, Safari |
| 🖥️ **TV** | Large display that reads from the sofa, margins against screen cropping, remote control: arrows, OK, Back. Switches on by itself on smart TVs and TV boxes. | Samsung (Tizen), LG (webOS), Android TV / Google TV, Fire TV |

Tablets get the phone or computer layout depending on their width. To pick a mode yourself: **Settings → Display** (Auto, Phone / computer, TV), or add `?tv=1` (or `?tv=0`) to the address.

## How it works

The heart of the app is [`js/mood.js`](js/mood.js): a small natural-language parser (English, French, Spanish, German, Italian, Portuguese, Darija), with no external service, that turns a sentence into search criteria.

```mermaid
flowchart LR
  A["User's sentence"] --> B["mood.js<br/>mood parsing"]
  B --> C["Wanted and<br/>excluded genres"]
  B --> D["Movie / series<br/>recent, short, classic"]
  B --> E["Reference title"]
  C & D --> F["TMDB /discover"]
  E --> G["TMDB /search<br/>then /recommendations"]
  F & G --> H["Scoring and ranking"]
  H --> I["Results + services in your country"]
```

Real parser output:

| What you type | Moods | Type | Excluded | Reference |
|---|---|---|---|---|
| A cozy, funny night with some mystery, like Knives Out | cozy, funny, mystery | all | Horror, Thriller, War | Knives Out |
| a classic 90s thriller | tension | all · classic | | |
| I would like something funny | funny | all | | *(none: "like" is not taken as a title)* |
| a dad movie with explosions | dad movie, action | movie | | |
| soirée cosy, drôle avec de l'intrigue comme À couteaux tirés | cozy, funny, mystery | all | Horror, Thriller, War | À couteaux tirés |
| une série à binger qui me retourne le cerveau | mystery | series | | |
| una serie de suspense como Dark | mystery, tension | series | | Dark |
| una peli para partirse de risa | funny | movie | | |
| bghit chi film dyal d7k | funny | movie | | |
| msalsal jdid b7al Dark w fih d7k | funny | series · recent | | Dark |
| soirée cosy, film dyal d7k w l7ob | cozy, funny, romance | movie | Horror, Thriller, War | |
| ein neuer Actionfilm, der sich nicht zu ernst nimmt | action | movie · recent | | |
| una serata rilassante, divertente e con un po' di mistero, come Cena con delitto | cozy, funny, mystery | all | Horror, Thriller, War | Cena con delitto |
| um filme curto para rir com os miúdos | funny, family | movie · short | Horror | |

Each result then gets a score: +3 per wanted genre, −6 per excluded genre, plus its rating and popularity, and a bonus if it comes from the reference title's recommendations.

In **Spanish**, the parser also understands everyday slang from Spain ("peli", "partirse de risa", "da yuyu", "de tiros"…), and TMDB title pages are shown in Spanish. German, Italian and Portuguese work the same way, with everyday words in each ("gruselig", "zum Heulen", "giallo", "da sbellicarsi", "miúdos", "porrada"…) and German compound words such as "Actionfilm".

**Darija** has no fixed spelling in Latin script: the parser first folds the letter-digits (3 → ع, 7 → ح, 9 → ق…) and doubled letters, then recognises words with flexible patterns that accept spelling variants ("d7k", "dahk", "kaydahek") and verb prefixes. The Darija interface follows the "Arabizi" spelling commonly used in Morocco; it would benefit from a review by a native speaker, and suggestions are welcome. TMDB title pages are then shown in French.

The **taste profile** adds to this score: each rating gives its genres an affinity between −1 (1★) and +1 (5★), averaged and smoothed so that a single movie does not dominate. Everything is computed in the browser.

## Architecture

```
├── index.html             App shell
├── style.css              Light and dark themes, responsive layout
├── js/
│   ├── app.js             Views, hash navigation, title page
│   ├── mood.js            Mood parsing and scoring (pure JS, tested)
│   ├── filters.js         Date & era filters (pure JS, tested)
│   ├── i18n.js            Strings in 7 languages, about 140 countries, language and country detection
│   ├── tmdb.js            TMDB API client (configurable language and country, in-memory cache)
│   ├── store.js           Local storage: language, country, key, lists, ratings, last visit
│   ├── tv.js              TV mode: remote-control navigation
│   ├── qr.js              QR code generator (no dependency)
│   ├── pair.js            Encrypted phone → TV transfer
│   ├── alerts.js          "To watch" alerts (new service, new season)
│   ├── share.js           Share links (title, list) and the "Pick for me" draw
│   ├── importers.js       Letterboxd / IMDb / Trakt import (CSV, JSON, .zip)
│   ├── review.js          "My year" statistics
│   ├── party.js           Movie night together (encrypted votes through ntfy.sh)
│   ├── series.js          Series follow-up episode by episode
│   └── push.js            Phone notifications through the ntfy app
├── sw.js                  Service worker (offline interface, poster cache)
├── manifest.webmanifest   PWA manifest
├── icons/                 App icon, TMDB logo
├── scripts/captures.mjs   Generates the README screenshots and GIF (Playwright)
└── tests/                 node:test tests (parser, profile, translations, TMDB client, TV, QR, transfer, alerts)
```

**Technical choices**
- **No build, no dependencies**: native ES modules, served as-is by GitHub Pages.
- **v3 key or v4 token**: the client detects the format and uses either the `api_key` parameter or the `Bearer` header.
- **Network-first service worker**: updates arrive immediately, and the cache takes over offline.

## Security and privacy

Choose Your Movie is designed to know nothing about you.

| | |
|---|---|
| 🖥️ **No server** | A 100% static site hosted on GitHub Pages, served over HTTPS. |
| 🔑 **Your key stays with you** | The TMDB key is stored in your browser and sent only to the TMDB API. |
| 🙈 **No tracking** | No analytics, ads or cookies. |
| 🌐 **What your browser contacts** | TMDB (data and images) and GitHub Pages, which hosts the app and may log your IP address. Trailers open on YouTube. |
| 📲 **Transfer and voice** | The phone-to-TV transfer is encrypted and goes through a public relay that cannot read it; voice search uses the browser's speech service. Details in the app's privacy note (footer). |
| 📦 **Zero dependencies** | The page loads no npm package or external script: nothing that can be compromised upstream. (The only npm packages are used to generate screenshots, never by the app.) |
| 🛡️ **Content Security Policy** | The browser blocks any foreign script and any connection outside TMDB and the ntfy.sh relay. |
| 🧹 **Escaped data** | Everything that comes from TMDB or from an import is neutralised before it is displayed. |

Found a vulnerability? See [SECURITY.md](SECURITY.md) to report it privately.

## Run locally

```bash
git clone https://github.com/rliu-labs/choisis-ton-film.git
cd choisis-ton-film
python3 -m http.server 8000   # or: npm start
```

Open http://localhost:8000 and paste your TMDB key (free: themoviedb.org → Settings → API).

Tests:

```bash
npm test
```

Demo screenshots and GIF, with real data (requires your TMDB key):

```bash
npm install
npx playwright install chromium
TMDB_KEY=your_key npm run captures   # output in docs/captures/
```

Ideas are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

<a href="https://www.themoviedb.org/"><img src="icons/tmdb.svg" alt="The Movie Database (TMDB)" height="18"></a>

Movie and series data and images: [TMDB](https://www.themoviedb.org/).
*This product uses the TMDB API but is not endorsed or certified by TMDB.*

Streaming availability: [JustWatch](https://www.justwatch.com/), via the TMDB API.

Icon: "clapperboard" pictogram from [Lucide](https://lucide.dev) (ISC licence, see [icons/LICENSE-lucide.txt](icons/LICENSE-lucide.txt)).

Netflix, Prime Video, Disney+ and other service names and logos are trademarks of their respective owners. Choose Your Movie is not affiliated with any of these services, nor with TMDB or JustWatch.

Free, non-commercial personal project published by rliu-labs, hosted by GitHub, Inc. (88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA). Contact: [GitHub issues](https://github.com/rliu-labs/choisis-ton-film/issues).

Code under the [MIT](LICENSE) licence.
