# Changelog

## Unreleased
- **The app name follows the language**: Choose Your Movie, Khtar Film Dyalek, Wähl Deinen Film, Elige Tu Película, Choisis Ton Film, Scegli il Tuo Film, Escolhe o Teu Filme. The header, the tab title, the shared and notification titles and the name proposed at install time all follow the chosen language. An app already installed keeps the name it had. The repository and the site address do not change.
- **New name: Choisis Ton Film** (was Ciné‑Envie). The repository and the site address change with it: `rliu-labs.github.io/choisis-ton-film`. Saved data is kept (same storage keys, same origin); an app installed on an iPhone has its own storage, so export the lists first and install again.
- **New "dark theatre" design** on phones, computers and TVs: deep black, a single amber accent, light headings, no decorative emojis. Dark is now the default theme; Light and Auto stay in the settings.
- **Home page**: the question and the search field first, then **three picks for tonight** (they change every evening; "Three others" goes on) and **my list** at the bottom. The picks use the chosen type, services, filters and company; tastes and lists are only applied in the browser.
- Type, services and filters are folded into one line of links; the example sentences appear when the empty search field is clicked (on a TV they stay on the page).
- **Menu**: Mood, Explore (trending and genres), My lists, Settings; at the bottom of the screen on phones.
- **Title page**: "Where to watch" is one line near the top that unfolds, the trailer is the main button, and lists, note, similar ideas and "Not for me" are under "More…".
- Fixed: a title opened again right after closing another could stay empty.
- **Follow an actor or director** from their page: an alert when a title of theirs is released after that day (My lists → ⭐ People). With phone notifications on, their name is sent unencrypted; the settings say so.
- **Own lists** (My lists → 🗂️) and a **private note** per title. Notes are never in share links or QR transfers; they are in the export file.
- **Rewatch dates** on seen titles.
- **Three for tonight**: a mood search starts with three titles not seen yet, each with up to three reasons; "Three others" and "All results" follow.
- **Removable tags** replace the "Here's what I understood" sentence.
- **Who is watching?** (just me, two of us, family, friends) ranks the results; "Family" also leaves out horror, thrillers and war and asks TMDB for all-ages ratings. Kept in memory only.
- **Sagas**: a movie page lists its TMDB collection in release order and points out the part you are missing (one more TMDB request).
- **Pick for me** (🎲 on the Mood page): draws a title from the results on screen, the "To watch" list or popular titles on your services; "Another idea" draws again from the title page.
- **More filters** in the filter panel (renamed "Filters"): length (≤ 1h30, ≤ 2h, over 2h, movies only), age rating (all ages, up to 12, up to 16, using the country's own ratings, US ratings elsewhere), **free only** (free services with or without ads, instead of your subscriptions) and hiding titles already seen.
- **Not for me** on a title page hides it from suggestions (mood search, genres, trending, "Recommended for you", "Pick for me"); Settings → "Hidden titles" shows them again.
- **Share** a title or your "To watch" / "Seen" list: the phone's share sheet, otherwise the link is copied and a QR code is shown (also on TV). `#title/<type>/<id>` opens the title page; `#shared/…` opens the list with "Add to To watch" (at most 60 titles).
- **Import from Letterboxd, IMDb and Trakt** (Settings): Letterboxd export .zip or its CSV files, IMDb ratings / watchlist CSV, Trakt JSON export. Titles are matched to TMDB (TMDB id, IMDb id, then title and year); seen titles, ratings, watch dates and watchlists join your lists. The .zip is read in the browser, with no library.
- **My year** (My lists → 📊): titles seen in a year, hours of movies, average rating, favourite decade, titles per month, top genres and favourites. Runtimes of imported movies are fetched once and saved. Seen titles now remember when they were marked as seen.
- **In cinemas** and **Coming soon** on the Trending page, for the chosen country.
- **Movie night together** (👥 on the Mood page, `#party`): the host screen shows a QR code, each guest votes yes / no on the same titles from their phone (swipe, buttons or ← / →) with no TMDB key, and the titles liked by everyone come out as a match, on the host screen and on the phones. Votes are end-to-end encrypted through the ntfy.sh relay, sent in batches, and read with one streaming request.
- **Series follow-up**: "Follow this series" on a series page records the last episode seen, shows the next one and how many aired episodes are left, with "✓ S02E05 seen" and a season / episode picker. My lists → 📺 lists the followed series and a calendar of the coming episodes; finishing an ended series marks it as seen. Followed series get an alert for each new episode.
- **Phone notifications** (Settings): alerts can also be sent to a private random channel of the free ntfy app. A screen left open (often the TV) checks every 3 hours. These messages are not encrypted; the settings say so.
- New **Date & era** panel on the mood search and genres pages: sort by relevance (or popularity), newest, oldest or top rated; filter by release period (recent, 2020s to 1970s, before 1970) and by the era the story takes place in (Prehistory, Antiquity, Middle Ages, 16th–18th century, 19th century, 1900–1939, World War II, 1950–1979, 1980s–90s, Future). Eras use TMDB keywords (`js/filters.js`). The choice is kept between visits, and a badge shows how many filters are on.
- The mood sentence understands decades ("années 80", "90s", "aus den 80ern", "anni 70", "de los 90") as a release period, and era words ("au Moyen Âge", "set in the future", "Seconde Guerre mondiale", "im Mittelalter"…) in every language except Darija. A decade alone no longer means "classic".
- TV mode: the remote no longer gets stuck on buttons hidden inside a closed panel.
- Title counts now use the singular for one title in every language (for example "Also send my lists (1 title)", "1 title imported").
- Security audit fixes: the app refuses to run inside another site's frame (clickjacking); the "Send to the other device" page warns that a link sent by someone else would deliver your key to them; imported backups and QR transfers are validated field by field; the "All offers" link only opens https addresses.
- Service worker: the poster cache is capped at 400 images, and error responses are no longer cached.
- GitHub Actions: read-only token, actions pinned to a commit, and `npm ci` from a new `package-lock.json`.
- SECURITY.md: voice search, metadata seen by ntfy.sh, transfer links and the shared `github.io` storage are now documented.
- Automated UI tests with Playwright (`npm run test:ui`) on three devices: phone (Pixel 7), desktop (1440×900) and TV (1920×1080 with a Samsung Tizen browser, so TV mode switches on by itself). They cover mood, title and voice search, trending, genres, lists, the title page (lists, rating, country, trailer, cast), person pages, light and dark themes, display and language settings, "To watch" alerts, remote-control navigation (arrows, OK, Back, Tizen and webOS Back keys), the welcome screen and the phone-to-TV transfer, where the phone really scans the QR code shown on screen.
- TMDB, poster images, YouTube and the ntfy.sh relay are mocked with invented titles and people: the tests need no key and no network.
- Each run saves a screenshot of every screen per device in `ui-screens/`; GitHub Actions runs the UI tests on every pull request and keeps the screenshots as a downloadable artifact.

## 0.16.0 (November 2026)
- The codebase is now fully in English: comments, identifiers, CSS class names, tests, docs and file names (`docs/home.*.png`, `.github/ISSUE_TEMPLATE/idea.md`). The interface stays available in 7 languages.
- English page addresses: `#mood`, `#trending`, `#genres`, `#lists`, `#settings`, `#person/<id>`. The old French addresses (`#envie`, `#tendances`, `#listes`, `#reglages`, `#personne/<id>`) still work and redirect to the new ones.
- Error messages (missing or rejected TMDB key, unrecognised import file) are now translated into the interface language.
- The list export file is now named `cine-envie-YYYY-MM-DD.json`.
- Submitting an empty TMDB key in the settings now clears the saved key, as the security notes advise on shared computers.
- Faster mood parsing: vocabulary patterns are compiled once instead of on every search, and duplicate words are removed. Poster grids read the lists from storage once per grid instead of once per poster.
- README: removed the "Works on every screen" section that appeared twice in every language.
- Removed unused code: unused translation strings, an unused stored timestamp, unused CSS rules and a duplicate base64 helper.

## 0.15.0 (November 2026)
- About 140 countries to choose from (Europe, Americas, Africa, Middle East, Asia, Oceania), including Canada, the United States and Morocco.
- "To watch" alerts: a banner at the top of the Mood and My lists pages tells you when a title from your list arrives on one of your services or gets a new season. Each title is checked at most once a day; you can open the title page or dismiss the alert.

## 0.14.0 (November 2026)
- Animated loading: grey posters that "breathe" replace the "Loading…" text (title pages included), with no animation when the system asks for reduced motion.
- Trailer played right in the title page (YouTube in privacy-enhanced mode), with a link to open it on YouTube; it stops when the title page is closed.
- Person pages: tapping a cast photo opens their page (photo, birth, biography, all their movies and series with their role, "Show more").

## 0.13.0 (November 2026)
- From phone to TV in one scan: the TV shows a QR code, the phone sends the TMDB key, settings and (optionally) lists, end-to-end encrypted through the public ntfy.sh relay. Also in Settings → "Move to another device".
- Title search (in addition to mood search), with suggestions while typing: presets or titles with their poster.
- Voice search (🎤 button) where the browser supports it.
- "Show more" button under every result list (mood, title, trending, genres).
- Light or dark theme (Auto follows the device).
- Cast photos on the title page.
- TV mode: presets come before the search field, so there is nothing to type.

## 0.12.0 (November 2026)
- TV mode: large display that reads from a distance (overscan-safe margins, larger posters and text, near full-screen title page) and remote-control or keyboard navigation (arrows, OK, Back) with a clearly visible focus.
- Switches on by itself on smart TVs and TV boxes (Samsung Tizen, LG webOS, Android TV / Google TV, Fire TV…), configurable in Settings → Display (Auto, Phone / computer, TV) or with `?tv=1` / `?tv=0` in the address. Nothing changes on phones and computers.

## 0.11.1 (November 2026)
- Footer: collapsible "About and legal notice" section in all 7 languages, visible even without a TMDB key (privacy, service trademarks, publisher and host).
- README: more accurate privacy note (the browser contacts TMDB, GitHub Pages and YouTube for trailers), trademark disclaimer and legal notice in all 7 languages.

## 0.11.0 (November 2026)
- German, Italian and Portuguese: full interface, mood search including slang (and German compound words such as "Actionfilm"), genres and TMDB title pages in each language.
- More reliable reference titles when they contain "et / con / e" ("Cena con delitto", "Fast and Furious").
- README, banner and home screenshot in all 7 languages.

## 0.10.0 (November 2026)
- English becomes the default language for new users (an already saved choice is kept).
- Language menu and settings: English first, then Darija, Español, Français in alphabetical order.

## 0.9.0 (November 2026)
- Spanish: full interface (4th choice in the language menu and settings), mood search in Spanish including slang, genres and TMDB title pages in Spanish.
- README in 4 languages: English (main), French, Spanish and Darija, with a selector at the top of each version; banner and home screenshot in each language.

## 0.8.0 (November 2026)
- Full interface in Moroccan Darija (Latin script), 3rd choice in the language menu and settings.
- Mood search understands Darija written in "Arabizi" (3, 7, 9…), its spelling variants and French / Darija mixes: "bghit chi film dyal d7k", "chi 7aja katkhl3", "msalsal b7al Dark"…
- In Darija, TMDB title pages (titles, overviews) are shown in French.

## 0.7.0 (November 2026)
- Language dropdown in the header (FR / EN globe), Material Design style: keyboard accessible and in sync with the settings.

## 0.6.0 (November 2026)
- Default "My services": Netflix, Prime Video and Disney+.
- Search page: one button per service ticked in the settings; "All" = all my services; "+ add a service" link.
- New versions of the app show up on the next load.

## 0.5.0 (November 2026)
- Filter bar on the search page: Movies / Series / Both, and services (All, Netflix, Prime Video, Disney+) as multiple choice; other services are picked in the settings.
- The results summary reminds you of the chosen services.

## 0.4.0 (November 2026)
- "My services" filter: pick the country's streaming services (Netflix, Prime Video, Disney+, Canal+…), stored per country, applied to searches, genres and recommendations.
- Movies / Series / Both choice for the mood search.
- French and English slang ("qui fout les jetons", "film de daron", "à binger", "mind-bending"…).

## 0.3.0 (November 2026)
- Taste profile: 1 to 5 star ratings on seen titles, per-genre affinities, adjusted ranking and a "Recommended for you" selection.
- Mandatory TMDB attribution (official logo and disclaimer) and JustWatch credit in the footer.
- `npm run captures` script to generate screenshots and a GIF with real data.

## 0.2.0 (November 2026)
- Mood search in English (moods, type, period, "like …", "in the style of …").
- Full interface in French or English, choice remembered.
- Country of residence among 31 European countries: legal services shown for that country, with a selector on the title page too.
- Tests for translations and the TMDB client.
- New icon based on Lucide's "clapperboard" pictogram (ISC).

## 0.1.0 (November 2026)
First public release.
- Natural-language mood search (moods, exclusions, movie or series, recent / short / classic, reference title).
- This week's trending titles with a "New" badge.
- Browse by genre (popular, top rated).
- Title page: cast, trailer, legal streaming services in France.
- "To watch" / "Seen" lists with JSON export / import.
- Installable PWA, interface usable offline.
- Mood parser tests and GitHub Actions continuous integration.
- Content Security Policy, stronger escaping and a security policy (SECURITY.md).
