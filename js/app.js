import { parseMood, scoreItem, genreMaps, buildProfile, moodGenres, dropCriteria } from './mood.js?v=28';
import * as picks from './picks.js?v=28';
import { newReleases, dayToTime, NOTE_MAX } from './library.js?v=28';
import * as api from './tmdb.js?v=28';
import * as store from './store.js?v=28';
import { resolveTv, setTv, isTv } from './tv.js?v=28';
import { qrSvg } from './qr.js?v=28';
import * as pair from './pair.js?v=28';
import * as alerts from './alerts.js?v=28';
import * as party from './party.js?v=28';
import * as push from './push.js?v=28';
import { seriesState, nextEpisode, epCode } from './series.js?v=28';
import { ERA_KEYS, RELEASES, SORTS, RUNTIMES, AGES, cleanFilters, activeCount, needsDiscover, discoverParams, inRelease, sortItems } from './filters.js?v=28';
import { readFile, mergeRows, resolve as resolveImport, unzip } from './importers.js?v=28';
import { yearStats, seenYears, missingRuntime } from './review.js?v=28';
import { titleLink, parseTitle, listLink, parseList, pickRandom, MAX_SHARED } from './share.js?v=28';
import { intlLang, t, getLang, setLang, LANGS, moodLabel, DEFAULT_LANG, guessCountry, countryOptions, countryName } from './i18n.js?v=28';

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const year = (it) => (it.release_date || it.first_air_date || it.date || '').slice(0, 4);
const titleOf = (it) => it.title || it.name || '';

// ---------- Language and country ----------
const langs = typeof navigator !== 'undefined' ? [...(navigator.languages || [navigator.language || ''])] : [];
function applyLocale() {
  setLang(store.getLang() || DEFAULT_LANG); // English for a new user, otherwise the saved choice
  api.setLocale(getLang(), store.getRegion() || guessCountry(langs));
  api.setProviders(store.effectiveProviders(api.getRegion()));
  document.querySelectorAll('header nav a').forEach((a, i) => { if (t('nav')[i]) a.textContent = t('nav')[i]; });
  const last = $('nav a[href="#settings"]');
  if (last) last.textContent = t('settings');
  applyAppName();
  renderFooter();
  renderLangMenu();
}
// The app name follows the language: header, tab title and name proposed when installing.
// English is the static default (index.html, manifest.webmanifest).
function applyAppName() {
  const name = t('appName');
  document.title = name;
  const h1 = $('header h1');
  if (h1) h1.textContent = name;
  const manifest = getLang() === DEFAULT_LANG ? 'manifest.webmanifest' : `manifest.${getLang()}.webmanifest`;
  $('link[rel="manifest"]')?.setAttribute('href', manifest);
  $('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', name);
}
// Light / dark theme: data-theme attribute on <html> (absent = follow the system).
const darkQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const th = store.getTheme();
  if (th === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme = th;
  const dark = th === 'dark' || (th === 'auto' && (darkQuery ? darkQuery.matches : true));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a0a0d' : '#f7f6f3');
}
darkQuery?.addEventListener?.('change', applyTheme);

const tasteProfile = () => buildProfile(Object.values(store.getList()));

// Language menu in the header (Material style: globe button + dropdown).
function renderLangMenu() {
  const header = $('header');
  if (!header) return;
  let box = $('#langMenu');
  if (!box) {
    box = document.createElement('div');
    box.id = 'langMenu';
    box.className = 'langmenu';
    header.appendChild(box);
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) closeLangMenu(); });
  }
  const cur = LANGS.find(([c]) => c === getLang()) || LANGS[0];
  box.innerHTML = `
    <button type="button" class="lm-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="lmList" aria-label="${esc(t('lang'))} : ${esc(cur[1])}">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
      <span>${cur[2]}</span><span class="lm-caret" aria-hidden="true">▾</span>
    </button>
    <ul class="lm-list" id="lmList" role="menu" hidden>
      ${LANGS.map(([c, name]) => `<li role="none"><button type="button" role="menuitemradio" aria-checked="${c === cur[0]}" data-lang="${c}" tabindex="-1"><span class="lm-check" aria-hidden="true">${c === cur[0] ? '✓' : ''}</span>${name}</button></li>`).join('')}
    </ul>`;
  const btn = $('.lm-btn', box);
  const list = $('.lm-list', box);
  const items = [...list.querySelectorAll('[role="menuitemradio"]')];
  const open = (focusIdx = items.findIndex((i) => i.dataset.lang === cur[0])) => {
    list.hidden = false; btn.setAttribute('aria-expanded', 'true'); items[Math.max(0, focusIdx)].focus();
  };
  btn.addEventListener('click', () => (list.hidden ? open() : closeLangMenu(true)));
  btn.addEventListener('keydown', (e) => {
    if (isTv()) return; // with a remote, arrows move the focus; OK opens the menu
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowUp' ? items.length - 1 : 0); }
  });
  list.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') closeLangMenu(e.key === 'Escape');
  });
  items.forEach((it) => it.addEventListener('click', () => {
    const l = it.dataset.lang;
    closeLangMenu(true);
    if (l !== getLang()) { store.setLang(l); applyLocale(); route(); $('#langMenu .lm-btn')?.focus(); }
  }));
}
function closeLangMenu(refocus = false) {
  const box = $('#langMenu');
  const list = box && $('.lm-list', box);
  if (!list || list.hidden) return;
  list.hidden = true;
  $('.lm-btn', box).setAttribute('aria-expanded', 'false');
  if (refocus) $('.lm-btn', box).focus();
}

// Mandatory TMDB attribution (logo + exact wording from the terms of use), then a collapsible "About"
// (privacy, trademarks, legal notice) in the footer: visible even without a TMDB key.
function renderFooter() {
  let f = $('#credits');
  if (!f) { f = document.createElement('footer'); f.id = 'credits'; document.body.appendChild(f); }
  f.innerHTML = `
    <a href="https://www.themoviedb.org" target="_blank" rel="noopener" class="tmdb-logo"><img src="icons/tmdb.svg" alt="TMDB" width="120" height="16"></a>
    <p>${t('tmdbNotice')} This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    <p>${t('justwatch')} <a href="https://www.justwatch.com" target="_blank" rel="noopener">JustWatch</a>.</p>
    <details class="about"><summary>${t('about')}</summary>
      <p>${t('privacyNote')}</p>
      <p>${t('privacyPair')}</p>
      <p>${t('trademarks')}</p>
      <p>${t('legalNotice')}</p>
    </details>`;
}

// "On your services: …" line (or a link to pick them).
let providerNames = new Map();
async function loadProviderNames() {
  if (!api.hasCredential()) return [];
  try { const list = await api.providerList(); providerNames = new Map(list.map((p) => [p.id, p])); return list; } catch { return []; }
}
function platformPill() {
  const ids = api.getProviders();
  if (!ids.length) return `<p class="hint pill-line">${t('allPlatforms')} · <a href="#settings">${t('choosePlatforms')}</a></p>`;
  const names = ids.map((id) => providerNames.get(id)?.name).filter(Boolean).join(', ') || ids.length;
  return `<p class="hint pill-line">${esc(t('onPlatforms')(names))} · <a href="#settings">${t('editPlatforms')}</a></p>`;
}
async function refreshPill() {
  if (api.getProviders().length && !providerNames.size) await loadProviderNames();
  const el = $('#pill'); if (el) el.innerHTML = platformPill();
}

const countrySelect = (id) => `<select id="${id}" aria-label="${esc(t('country'))}">${countryOptions().map(([c, n]) => `<option value="${c}" ${c === api.getRegion() ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
function setCountry(c) { store.setRegion(c); providerNames = new Map(); applyLocale(); }

// ---------- Shared rendering ----------
// `list` is passed in by grids so that localStorage is read once per grid, not once per card.
function card(it, extra = {}, list = store.getList()) {
  const entry = list[store.itemKey(it)];
  const poster = it.poster_path ? `${api.IMG}${isTv() ? 'w500' : 'w342'}${it.poster_path}` : '';
  const badges = [
    extra.isNew ? `<span class="badge new">${t('isNew')}</span>` : '',
    entry?.status === 'seen' ? `<span class="badge seen">${t('seen')}</span>` : '',
    entry?.status === 'towatch' ? `<span class="badge towatch">${t('toWatch')}</span>` : '',
  ].join('');
  return `
    <button class="card" data-type="${esc(it.media_type)}" data-id="${esc(it.id)}" title="${esc(titleOf(it))}">
      <div class="poster">${poster ? `<img loading="lazy" src="${esc(poster)}" alt="">` : `<div class="noimg">${esc(titleOf(it))}</div>`}
        <div class="badges">${badges}</div>
      </div>
      <div class="meta">
        <strong>${esc(titleOf(it))}</strong>
        <small>${it.media_type === 'tv' ? t('tv') : t('movie')} · ${esc(year(it)) || '—'}${it.vote_average ? ` · ★\u00a0${Number(it.vote_average).toFixed(1)}` : ''}</small>
        ${extra.why ? `<small class="why">${esc(extra.why)}</small>` : ''}
        ${extra.reasons?.length ? `<small class="why reason">${esc(extra.reasons.join(' · '))}</small>` : ''}
        ${extra.rating ? `<small class="mine">${'★'.repeat(extra.rating)}${'☆'.repeat(5 - extra.rating)}</small>` : ''}
      </div>
    </button>`;
}

function grid(items, extraFn = () => ({}), list = store.getList()) {
  if (!items.length) return `<p class="empty">${t('empty')}</p>`;
  return `<div class="grid">${items.map((it) => card(it, extraFn(it), list)).join('')}</div>`;
}

// Grid with a "Show more" button: next(k) loads the k-th next batch (k = 1, 2…); duplicates are skipped.
function pagedGrid(out, first, next, extra = () => ({}), header = '', keep = null) {
  if (!out) return; // the user navigated away meanwhile
  if (keep) first = first.filter(keep);
  const shown = new Set(first.map(store.itemKey));
  out.innerHTML = header + grid(first, extra) + (first.length ? `<div class="more-row"><button type="button" class="more-btn">${t('more')}</button></div>` : '');
  const btn = $('.more-btn', out);
  if (!btn) return;
  let k = 0;
  btn.addEventListener('click', async () => {
    const hadFocus = document.activeElement === btn;
    btn.disabled = true; btn.textContent = t('loading');
    try {
      let fresh = [];
      for (let tries = 0; tries < 3 && !fresh.length; tries++) {
        k++;
        const items = await next(k);
        if (!items.length) break;
        fresh = items.filter((it) => !shown.has(store.itemKey(it)) && (!keep || keep(it)));
      }
      fresh.forEach((it) => shown.add(store.itemKey(it)));
      const g = $('.grid', out);
      const list = store.getList();
      g.insertAdjacentHTML('beforeend', fresh.map((it) => card(it, extra(it), list)).join(''));
      if (!fresh.length) btn.closest('.more-row').innerHTML = `<p class="hint">${t('noMore')}</p>`;
      else { btn.disabled = false; btn.textContent = t('more'); }
      // With a remote: move on to the first new poster.
      if (hadFocus && fresh.length) g.querySelector(`.card[data-type="${fresh[0].media_type}"][data-id="${fresh[0].id}"]`)?.focus();
    } catch (e) { btn.disabled = false; btn.textContent = t('more'); btn.insertAdjacentHTML('afterend', errorBox(e)); }
  });
}

function loading(msg = t('loading')) { return `<p class="loading">${msg}</p>`; }
// Grid of animated grey posters while loading (the text is still read by screen readers).
function skeleton(msg = t('loading'), n = 12) {
  return `<p class="sr-only" role="status">${msg}</p><div class="grid skel" aria-hidden="true">${'<div class="sk-card"><div class="sk-poster"></div><div class="sk-line"></div><div class="sk-line short"></div></div>'.repeat(n)}</div>`;
}
// Errors with a known code get a translated message.
const errorText = (e) => (e?.code && t(e.code)) || e?.message || String(e);
function errorBox(e) { return `<p class="error">${esc(errorText(e))}</p>`; }

function langSwitch() {
  return `<div class="seg" id="langSeg">${LANGS.map(([v, l]) => `<button type="button" data-l="${v}" class="${v === getLang() ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function bindLangSwitch(again) {
  view.querySelectorAll('#langSeg button').forEach((b) => b.addEventListener('click', () => { store.setLang(b.dataset.l); applyLocale(); again(); }));
}

function needKey() {
  view.innerHTML = `
    <section class="panel">
      <div class="row spread"><h2>${t('welcome')}</h2>${langSwitch()}</div>
      <p>${t('welcomeText')}</p>
      <ol><li>${t('step1')}</li><li>${t('step2')}</li><li>${t('step3')}</li></ol>
      ${isTv() ? receivePanel() : ''}
      ${keyForm()}
      ${isTv() ? '' : receivePanel()}
    </section>`;
  bindKeyForm();
  bindLangSwitch(needKey);
  startReceive();
}

// ---------- QR code transfer (see pair.js) ----------
let stopListen = null;
function receivePanel() {
  return `<div class="pairbox" id="pairBox">
      <div class="qr" id="pairQr"></div>
      <div>
        <h3>${t('pairTitle')}</h3>
        <ol>${t('pairSteps').map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="hint" id="pairMsg" role="status"></p>
      </div>
    </div>`;
}
function startReceive() {
  const box = $('#pairBox');
  if (!box) return;
  stopListen?.();
  const s = pair.newSession();
  const link = pair.pairLink(location.origin + location.pathname, s);
  $('#pairQr').innerHTML = qrSvg(link, { label: t('pairTitle') });
  const msg = $('#pairMsg');
  msg.textContent = t('pairWaiting');
  stopListen = pair.listen(s, (data) => {
    stopListen = null;
    const n = store.importTransfer(data);
    applyTheme(); applyLocale(); api.setCredential(store.getKey()); providerNames = new Map();
    if ($('#pairMsg')) $('#pairMsg').textContent = t('pairGot')(n);
    setTimeout(() => { location.hash = '#mood'; route(); }, 1500);
  }, () => { if ($('#pairMsg')) $('#pairMsg').textContent = t('pairRetry'); });
}

// Page opened by scanning the QR code: sends the key, settings and (optionally) the lists.
function viewPair(s) {
  document.querySelectorAll('header nav a').forEach((a) => a.classList.remove('on'));
  const n = Object.keys(store.getList()).length;
  if (!store.getKey()) {
    view.innerHTML = `<section class="panel"><h2>${t('sendTitle')}</h2><p>${t('sendNoKey')}</p><a class="btn" href="#mood">${t('close')}</a></section>`;
    return;
  }
  view.innerHTML = `
    <section class="panel">
      <h2>${t('sendTitle')}</h2>
      <p>${t('sendIntro')}</p>
      <p class="warn" role="note">⚠️ ${t('sendWarn')}</p>
      <label class="check"><input type="checkbox" id="sendLists" ${n ? 'checked' : ''}> ${esc(t('sendLists')(n))}</label>
      <div class="row"><button type="button" class="primary" id="sendGo">${t('sendBtn')}</button><a class="btn" href="#mood">${t('cancel')}</a></div>
      <p class="hint" id="sendMsg" role="status"></p>
    </section>`;
  const btn = $('#sendGo');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    $('#sendMsg').textContent = t('sending');
    try {
      await pair.send(s, store.exportTransfer($('#sendLists').checked));
      $('#sendMsg').textContent = t('sendDone');
      btn.remove();
      // The pairing link must not be reused: remove it from the history.
      history.replaceState(null, '', `${location.pathname}#mood`);
    } catch (e) { btn.disabled = false; $('#sendMsg').textContent = `${t('pairErr')} (${e.message})`; }
  });
}

function keyForm() {
  return `<form id="keyForm" class="row">
    <input id="keyInput" type="password" placeholder="${esc(t('keyPh'))}" value="${esc(store.getKey())}" autocomplete="off">
    <button class="primary">${t('save')}</button></form><p id="keyMsg" class="hint"></p>`;
}
function bindKeyForm() {
  $('#keyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const k = $('#keyInput').value.trim();
    // An empty field clears the saved key (useful on a shared computer).
    if (!k) { store.setKey(''); api.setCredential(''); route(); return; }
    api.setCredential(k);
    $('#keyMsg').textContent = t('checking');
    try {
      await api.tmdb('/configuration');
      store.setKey(k);
      $('#keyMsg').textContent = t('keyOk');
      // A shared list waits for the key; anything else goes to the Mood page.
      setTimeout(() => { if (!parseList(location.hash)) location.hash = '#mood'; route(); }, 400);
    } catch (err) { $('#keyMsg').textContent = errorText(err); }
  });
}

// ---------- "Mood" view ----------
let lastQuery = '';
// Fallback names of the default services (before the TMDB list has loaded).
const QUICK = [[8, 'Netflix'], [119, 'Prime Video'], [337, 'Disney+']];
const provName = (id) => providerNames.get(id)?.name || QUICK.find(([q]) => q === id)?.[1] || '';

function filterBar() {
  const type = store.getMediaType();
  // Chips = my services (settings). "All" = all my services.
  const region = api.getRegion();
  const mine = store.getProviders(region);
  const sel = new Set(store.getActive(region).filter((id) => mine.includes(id)));
  const chips = mine.map((id) => ({ id, name: provName(id), logo: providerNames.get(id)?.logo })).filter((p) => p.name);
  const chip = (p) => `<button type="button" class="pchip ${sel.has(p.id) ? 'on' : ''}" data-p="${p.id}" aria-pressed="${sel.has(p.id)}">${p.logo ? `<img src="${esc(`${api.IMG}w92${p.logo}`)}" alt="">` : ''}${esc(p.name)}</button>`;
  const f = getFilters();
  const n = activeCount(f);
  const typeText = { movie: t('movies'), tv: t('series'), all: t('typeBoth') }[type];
  const picked = mine.filter((id) => sel.has(id));
  const servicesText = f.price === 'free' ? t('freeOnly') : !mine.length ? t('allPlatforms')
    : picked.length && picked.length <= 2 ? picked.map((id) => provName(id) || id).join(', ') : t('myServices')(picked.length || mine.length);
  // One quiet line of links; each opens its choices underneath (one at a time).
  const link = (key, label) => `<button type="button" class="tlink" data-panel="${key}" aria-expanded="${openPanel === key}" aria-controls="fp-${key}">${label}</button>`;
  return `
    <div class="fline">${link('type', esc(typeText))}<i aria-hidden="true">·</i>${link('services', esc(servicesText))}<i aria-hidden="true">·</i>${link('filters', `${t('filtersT')}${n ? ` <span class="dcount">${n}</span>` : ''}`)}</div>
    <div class="fpanel" id="fp-type" ${openPanel === 'type' ? '' : 'hidden'}>
      <div class="fchips" role="group" aria-label="${esc(t('lookFor'))}">${[['movie', t('movies')], ['tv', t('series')], ['all', t('both')]].map(([v, l]) => `<button type="button" class="tchip ${v === type ? 'on' : ''}" data-v="${v}" aria-pressed="${v === type}">${l}</button>`).join('')}</div>
    </div>
    <div class="fpanel" id="fp-services" ${openPanel === 'services' ? '' : 'hidden'}>
      <div class="fchips" role="group" aria-label="${esc(t('onWhere'))}">
        <button type="button" class="pchip ${sel.size ? '' : 'on'}" data-p="all" aria-pressed="${!sel.size}">${t('allShort')}</button>
        ${chips.map(chip).join('')}
        <a class="more" href="#settings">${t('addPlatform')}</a>
      </div>
    </div>
    <div class="fpanel" id="fp-filters" ${openPanel === 'filters' ? '' : 'hidden'}>${filterRows()}</div>`;
}
let openPanel = ''; // 'type', 'services' or 'filters'

// ---------- "Date and era" panel: sort, release period, era the story takes place in ----------
let datePanelOpen = false;
const getFilters = () => cleanFilters(store.getFilters());
// Titles to leave out of suggestions: "Not for me" ones, and seen ones when the filter says so.
function keepFn(withSeen = true) {
  const hidden = store.getHidden();
  const hideSeen = withSeen && getFilters().seen === 'hide';
  const list = hideSeen ? store.getList() : {};
  return (it) => !hidden[store.itemKey(it)] && !(hideSeen && list[store.itemKey(it)]?.status === 'seen');
}
const runtimeLabel = (k) => ({ 90: t('rt90'), 120: t('rt120'), long: t('rtLong') })[k];
const ageLabel = (k) => (k === 'kids' ? t('ageKids') : t('ageUpTo')(Number(k)));
const releaseLabel = (k) => (k === 'recent' ? t('recentR') : k === 'old' ? t('before1970') : t('decade')(Number(k)));
const sortLabel = (k) => ({ auto: t('sortAuto'), newest: t('newest'), oldest: t('oldest'), rating: t('topRated') })[k];
function filterRows(autoLabel = t('sortAuto')) {
  const f = getFilters();
  const row = (key, label, opts) => `
      <div class="frow"><span class="flabel">${label}</span>
        <div class="fchips" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button type="button" class="dchip ${f[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}" aria-pressed="${f[key] === v}">${esc(l)}</button>`).join('')}</div>
      </div>`;
  return `
      ${row('sort', t('sortBy'), SORTS.map((k) => [k, k === 'auto' ? autoLabel : sortLabel(k)]))}
      ${row('release', t('released'), [['any', t('allShort')], ...RELEASES.map((k) => [k, releaseLabel(k)])])}
      ${row('era', t('setIn'), [['any', t('allShort')], ...ERA_KEYS.map((k) => [k, t('eras')[k]])])}
      ${row('runtime', t('duration'), [['any', t('allShort')], ...RUNTIMES.map((k) => [k, runtimeLabel(k)])])}
      ${row('age', t('ageT'), [['any', t('allShort')], ...AGES.map((k) => [k, ageLabel(k)])])}
      ${row('price', t('priceT'), [['any', t('priceMine')], ['free', t('freeOnly')]])}
      ${row('seen', t('seenRow'), [['any', t('showSeen')], ['hide', t('hideSeen')]])}
      ${activeCount(f) ? `<button type="button" class="dreset link">${t('resetFilters')}</button>` : ''}`;
}
// The same rows folded under a "Filters" line (genres page).
function datePanel(autoLabel) {
  const n = activeCount(getFilters());
  return `
    <details class="dpanel" id="datePanel" ${datePanelOpen ? 'open' : ''}>
      <summary>${t('filtersT')}${n ? ` <span class="dcount">${n}</span>` : ''}</summary>
      ${filterRows(autoLabel)}
    </details>`;
}
// Binds the filter rows inside `box`; `onChange` reruns the search, then `redraw` redraws the panel.
function bindDatePanel(box, redraw, onChange) {
  const panel = box.querySelector('#datePanel');
  panel?.addEventListener('toggle', () => { datePanelOpen = panel.open; });
  box.querySelectorAll('.dchip').forEach((b) => b.addEventListener('click', () => {
    store.setFilters({ ...getFilters(), [b.dataset.k]: b.dataset.v });
    onChange(); redraw(); $(`.dchip[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`)?.focus();
  }));
  box.querySelector('.dreset')?.addEventListener('click', () => {
    store.setFilters({}); onChange(); redraw(); $('#datePanel summary, [data-panel="filters"]')?.focus();
  });
}

function bindFilterBar(onChange) {
  const box = $('#filterBox');
  box.innerHTML = filterBar();
  bindDatePanel(box, () => bindFilterBar(onChange), onChange);
  box.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => {
    openPanel = openPanel === b.dataset.panel ? '' : b.dataset.panel;
    box.querySelectorAll('[data-panel]').forEach((x) => {
      const on = x.dataset.panel === openPanel;
      x.setAttribute('aria-expanded', on); $(`#fp-${x.dataset.panel}`, box).hidden = !on;
    });
  }));
  box.querySelectorAll('.tchip').forEach((b) => b.addEventListener('click', () => {
    store.setMediaType(b.dataset.v); bindFilterBar(onChange); $(`.tchip[data-v="${b.dataset.v}"]`)?.focus(); onChange();
  }));
  box.querySelectorAll('.pchip').forEach((b) => b.addEventListener('click', () => {
    const region = api.getRegion();
    let next = [];
    if (b.dataset.p !== 'all') {
      const id = Number(b.dataset.p);
      const sel = new Set(store.getActive(region));
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      next = [...sel];
    }
    store.setActive(region, next); api.setProviders(store.effectiveProviders(region));
    bindFilterBar(onChange); $(`.pchip[data-p="${b.dataset.p}"]`)?.focus(); onChange();
  }));
}

// Search "by mood" (free sentence) or "by title" (name of a movie or series).
let searchMode = 'mood';
let lastTitle = '';
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
const SPEECH_LANG = { en: 'en-US', fr: 'fr-FR', es: 'es-ES', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', ary: 'fr-FR' };
const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const MIC = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

async function viewMood() {
  const isTitle = searchMode === 'title';
  view.innerHTML = `
    <section class="hero">
      <h2>${t('ask')}</h2>
      <div class="seg modes" id="modeSeg" role="group" aria-label="${esc(t('find'))}">${[['mood', t('byMood')], ['title', t('byTitle')]].map(([v, l]) => `<button type="button" data-m="${v}" class="${v === searchMode ? 'on' : ''}" aria-pressed="${v === searchMode}">${l}</button>`).join('')}</div>
      <form id="moodForm" class="searchrow" autocomplete="off">
        <div class="field">
          <input id="moodInput" type="search" enterkeyhint="search" aria-label="${esc(t('ask'))}" placeholder="${esc(isTitle ? t('titlePh') : t('askPh'))}" value="${esc(isTitle ? lastTitle : lastQuery)}" aria-autocomplete="list" aria-controls="sugg">
          <ul id="sugg" class="sugg" role="listbox" aria-label="${esc(t('suggestions'))}" hidden></ul>
        </div>
        ${SR ? `<button type="button" id="micBtn" class="mic" aria-label="${esc(t('voice'))}" title="${esc(t('voice'))}">${MIC}</button>` : ''}
        <button class="go" aria-label="${esc(t('find'))}" title="${esc(t('find'))}">${ARROW}</button>
      </form>
      <p class="hint" id="voiceMsg" role="status" hidden></p>
      ${isTv() && !isTitle ? `<div class="chips" id="presets">${t('presets').map((p) => `<button type="button" class="chip" data-q="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
      <div id="filterBox"></div>
      <div class="who-row" ${isTitle ? 'hidden' : ''}><span class="hint">${t('whoT')}</span>
        <div class="fchips" role="group" aria-label="${esc(t('whoT'))}">${picks.COMPANY_KEYS.map((k) => `<button type="button" class="wchip tlink ${who === k ? 'on' : ''}" data-w="${k}" aria-pressed="${who === k}">${esc(t('who')[k])}</button>`).join('')}</div>
      </div>
    </section>
    <div id="moodOut"></div>
    <section id="tonight" class="home" aria-labelledby="tonightH" hidden></section>
    <div class="surprise-row"><button type="button" class="tlink" id="surpriseBtn">${t('surprise')}</button><a class="tlink" href="#party" id="partyBtn">${t('partyBtn')}</a></div>
    <section id="homeList" class="home" aria-labelledby="homeListH" hidden></section>`;
  const input = $('#moodInput');
  const rerun = () => (searchMode === 'title' ? runTitle(lastTitle) : runMood(lastQuery));
  bindFilterBar(rerun);
  const go = (q) => { hideSugg(); if (searchMode === 'title') runTitle(q); else { dropped.clear(); runMood(q); } };
  view.querySelectorAll('.wchip').forEach((b) => b.addEventListener('click', () => {
    who = who === b.dataset.w ? '' : b.dataset.w;
    view.querySelectorAll('.wchip').forEach((c) => { const on = c.dataset.w === who; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    dropped.delete('age');
    rerun();
  }));
  $('#moodForm').addEventListener('submit', (e) => { e.preventDefault(); go(input.value); });
  // Emptying the field (its own × button included) goes back to the evening's picks.
  input.addEventListener('input', () => { if (!input.value.trim() && (searchMode === 'title' ? lastTitle : lastQuery)) { if (searchMode === 'title') runTitle(''); else runMood(''); } });
  view.querySelectorAll('#presets .chip').forEach((c) => c.addEventListener('click', () => { input.value = c.dataset.q; go(c.dataset.q); }));
  view.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
    if (searchMode === b.dataset.m) return;
    searchMode = b.dataset.m; viewMood(); $(`#modeSeg [data-m="${searchMode}"]`)?.focus();
  }));
  bindSuggestions(input, go);
  if (SR) $('#micBtn').addEventListener('click', () => startVoice(input, go));
  $('#surpriseBtn').addEventListener('click', () => surprise());
  rerun();
  // Load the country's service logos and names, then redraw the bar.
  if ((!providerNames.size || store.getProviders(api.getRegion()).some((id) => !providerNames.has(id))) && api.hasCredential()) { await loadProviderNames(); if ($('#filterBox')) bindFilterBar(rerun); }
}

// ---------- Home: three picks for tonight, then my list ----------
// Shown while there is no search. The request holds only the visible filters (type, services, who);
// taste and lists are applied here, in the browser.
let tonightCache = { key: '', items: [] };
let tonightOffset = null; // null = the evening's own three
const searching = () => !!(searchMode === 'title' ? lastTitle : lastQuery);
function showHome() {
  const on = !searching();
  $('.hero')?.classList.toggle('compact', !on);
  if ($('#tonight')) $('#tonight').hidden = !on;
  if (!on) { if ($('#homeList')) $('#homeList').hidden = true; return; }
  drawTonight();
  drawHomeList();
}

// Different picks every evening, the same ones all evening long.
const eveningOffset = (n) => {
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return n > 3 ? (day % Math.min(4, Math.floor(n / 3))) * 3 : 0;
};

let tonightRun = 0; // only the latest call may draw
async function drawTonight() {
  const run = ++tonightRun;
  const box = $('#tonight');
  if (!box) return;
  const f = getFilters();
  const company = picks.COMPANY[who];
  if (f.age === 'any' && company?.age) f.age = company.age;
  const type = store.getMediaType();
  const key = JSON.stringify([f, type, who, api.getProviders(), api.getRegion(), getLang()]);
  if (tonightCache.key !== key) {
    box.innerHTML = `<h3 id="tonightH">${t('threeT')}</h3>${skeleton(t('loading'), 3)}`;
    try {
      const types = type === 'all' ? ['movie', 'tv'] : [type];
      const base = { sort_by: 'popularity.desc', 'vote_count.gte': 300, without_genres: company?.exclude.join(',') || undefined };
      const lists = await Promise.all(types.map((ty) => api.discover(ty, discoverParams(ty, f, base, new Date(), api.getRegion()))));
      if (run !== tonightRun) return;
      tonightCache = { key, items: lists.flat() };
      tonightOffset = null;
    } catch (e) { if (run === tonightRun) box.innerHTML = `<h3 id="tonightH">${t('threeT')}</h3>${errorBox(e)}`; return; }
  }
  const profile = tasteProfile();
  const list = store.getList();
  const keep = keepFn();
  const mood = { movieGenres: new Set(), tvGenres: new Set(), exclude: new Set(company?.exclude) };
  const score = (it) => scoreItem(it, mood, profile) + picks.companyBonus(it, who);
  const scores = new Map(tonightCache.items.map((it) => [it, score(it)]));
  // Neither seen nor already in my list, which is shown just below.
  const items = sortItems(tonightCache.items.filter((it) => !list[store.itemKey(it)] && keep(it)).sort((a, b) => scores.get(b) - scores.get(a)), f.sort);
  const offset = tonightOffset ?? (f.sort === 'auto' ? eveningOffset(items.length) : 0);
  const ctx = { who, liked: profile.count >= 3 ? profile.liked : null, free: f.price === 'free', onServices: !!api.getProviders().length };
  const why = (it) => { const r = reasonTexts(picks.reasons(it, ctx)); return r.length ? r : [t('popular')]; };
  box.innerHTML = `<div class="home-head"><h3 id="tonightH">${t('threeT')}</h3>${items.length > 3 ? `<button type="button" class="tlink" id="tonightNext">${t('threeMore')}</button>` : ''}</div>
    ${items.length ? `<div class="picks">${picks.takePicks(items, offset).map((it) => card(it, { reasons: why(it) }, list)).join('')}</div>` : `<p class="hint">${t('empty')}</p>`}`;
  $('#tonightNext', box)?.addEventListener('click', () => { tonightOffset = (offset + 3) % items.length; drawTonight(); $('#tonightNext')?.focus(); });
}

const HOME_LIST = 6;
function drawHomeList() {
  const box = $('#homeList');
  if (!box) return;
  const list = store.getList();
  const mine = Object.values(list).filter((e) => e.status === 'towatch').sort((a, b) => b.updatedAt - a.updatedAt);
  box.hidden = searching();
  box.innerHTML = `<div class="home-head"><h3 id="homeListH">${t('myList')}</h3>${mine.length ? `<a class="tlink" href="#lists">${esc(t('seeAll')(mine.length))}</a>` : ''}</div>
    ${mine.length ? `<div class="grid strip">${mine.slice(0, HOME_LIST).map((it) => card(it, {}, {})).join('')}</div>` : `<p class="hint">${t('homeEmpty')}</p>`}`;
}

// Reasons as short texts. The rating is already next to the year: only repeated when it is the sole reason.
const reasonTexts = (list) => (list.length > 1 ? list.filter(([k]) => k !== 'rating') : list).map(reasonText);
const reasonText = ([k, v]) => ({
  close: () => t('closeTo')(v), mood: () => t('fits')(v), towatch: () => t('whyList'), who: () => t('whyWho')[v],
  taste: () => t('whyTaste'), rating: () => t('whyRating')(v), free: () => t('whyFree'), services: () => t('whyServices'), recent: () => t('whyRecent'),
})[k]();

// ---------- "Pick for me": a random title ----------
// Drawn from the results on screen, otherwise from "To watch", otherwise from popular titles
// matching the filters and services. Seen and "Not for me" titles are left out.
const recentPicks = new Set();
async function surprise() {
  const btn = $('#surpriseBtn');
  const msg = $('#voiceMsg');
  const list = store.getList();
  const keep = keepFn();
  const fresh = (it) => list[store.itemKey(it)]?.status !== 'seen' && keep(it);
  let pool = [...view.querySelectorAll('#moodOut .card')].map((c) => ({ media_type: c.dataset.type, id: Number(c.dataset.id) })).filter(fresh);
  if (!pool.length) pool = Object.values(list).filter((e) => e.status === 'towatch' && keep(e));
  if (btn) btn.disabled = true;
  try {
    if (!pool.length) {
      const type = store.getMediaType();
      const types = type === 'all' ? ['movie', 'tv'] : [type];
      // A random page among the first three, then page 1 if that one is empty (narrow filters).
      const fetchPage = (page) => Promise.all(types.map((ty) => api.discover(ty, { ...discoverParams(ty, getFilters(), { sort_by: 'popularity.desc', 'vote_count.gte': 300 }, new Date(), api.getRegion()), page })))
        .then((lists) => lists.flat().filter(fresh));
      const page = 1 + Math.floor(Math.random() * 3);
      pool = await fetchPage(page);
      if (!pool.length && page > 1) pool = await fetchPage(1);
    }
    const pick = pickRandom(pool, recentPicks);
    if (!pick) { if (msg) { msg.hidden = false; msg.textContent = t('surpriseNone'); } return; }
    recentPicks.add(store.itemKey(pick));
    if (msg) msg.hidden = true;
    openDetail(pick.media_type, pick.id, { reroll: surprise }); // replaces the open title page, if any
  } catch (e) { if (msg) { msg.hidden = false; msg.textContent = errorText(e); } } finally { if (btn) btn.disabled = false; }
}

// ---------- Sharing: native share sheet on phones, otherwise copy the link and show a QR code ----------
async function shareLink(url, title, text) {
  if (!isTv() && navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title, text, url }); return 'shared'; } catch { return 'cancelled'; }
  }
  if (!isTv()) { try { await navigator.clipboard.writeText(url); return 'copied'; } catch { /* no clipboard: the QR code and the link remain */ } }
  return 'qr';
}
const shareBox = (url, how) => `<div class="share-box" role="status">
    <div class="qr">${qrSvg(url, { label: t('share') })}</div>
    <div><p>${how === 'copied' ? t('linkCopied') : t('scanShare')}</p><p class="hint share-url">${esc(url)}</p></div>
  </div>`;

// ---------- Suggestions while typing ----------
let suggTimer = 0;
let suggSeq = 0;
function hideSugg() { const l = $('#sugg'); if (l) { l.hidden = true; l.innerHTML = ''; } }
function bindSuggestions(input, go) {
  const list = $('#sugg');
  const show = (html) => { list.innerHTML = html; list.hidden = !html; };
  const option = (p) => `<li role="none"><button type="button" role="option" class="sg" data-q="${esc(p)}">${esc(p)}</button></li>`;
  // Empty mood field: example sentences (a TV shows them on the page instead).
  const examples = () => { if (searchMode === 'mood' && !isTv()) show(t('presets').map(option).join('')); else hideSugg(); };
  input.addEventListener('click', () => { if (!input.value.trim()) examples(); });
  input.closest('.field').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) hideSugg(); });
  input.addEventListener('input', () => {
    clearTimeout(suggTimer);
    const q = input.value.trim();
    const seq = ++suggSeq;
    if (!q) { examples(); return; }
    if (q.length < 2) { hideSugg(); return; }
    if (searchMode === 'mood') {
      // Presets that contain what was typed (ignoring accents).
      const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
      const hits = t('presets').filter((p) => words.every((w) => norm(p).includes(w))).slice(0, 5);
      show(hits.map(option).join(''));
      return;
    }
    // By title: the first 6 TMDB results, once typing stops.
    suggTimer = setTimeout(async () => {
      try {
        const items = (await api.searchTitle(q)).slice(0, 6);
        if (seq !== suggSeq) return;
        show(items.map((it) => `<li role="none"><button type="button" role="option" class="sg title" data-type="${esc(it.media_type)}" data-id="${esc(it.id)}">
          ${it.poster_path ? `<img src="${esc(`${api.IMG}w92${it.poster_path}`)}" alt="">` : '<span class="noimg-s" aria-hidden="true"></span>'}
          <span><strong>${esc(titleOf(it))}</strong><small>${it.media_type === 'tv' ? t('tv') : t('movie')} · ${esc(year(it)) || '—'}</small></span></button></li>`).join(''));
      } catch { hideSugg(); }
    }, 250);
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.sg');
    if (!b) return;
    if (b.dataset.id) { hideSugg(); openDetail(b.dataset.type, b.dataset.id); return; }
    input.value = b.dataset.q; go(b.dataset.q);
  });
  // Keyboard (phone / computer): Down arrow enters the list, Escape closes it.
  const items = () => [...list.querySelectorAll('.sg')];
  input.addEventListener('keydown', (e) => {
    if (isTv()) return;
    if (e.key === 'ArrowDown' && list.hidden && !input.value.trim()) examples();
    if (e.key === 'ArrowDown' && !list.hidden && items().length) { e.preventDefault(); items()[0].focus(); }
    if (e.key === 'Escape') hideSugg();
  });
  list.addEventListener('keydown', (e) => {
    if (isTv()) return;
    const all = items(); const i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) input.focus(); else all[i - 1].focus(); }
    if (e.key === 'Escape') { hideSugg(); input.focus(); }
  });
}
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { if (!e.target.closest?.('.field')) hideSugg(); });

// ---------- Voice search (when the browser supports it) ----------
let recog = null;
function startVoice(input, go) {
  const mic = $('#micBtn');
  const msg = $('#voiceMsg');
  if (recog) { recog.stop(); return; }
  recog = new SR();
  recog.lang = SPEECH_LANG[getLang()] || 'en-US';
  recog.interimResults = true;
  recog.maxAlternatives = 1;
  let finalText = '';
  mic.classList.add('on'); mic.setAttribute('aria-pressed', 'true');
  msg.hidden = false; msg.textContent = t('listening');
  recog.onresult = (e) => {
    const txt = [...e.results].map((r) => r[0].transcript).join('');
    input.value = txt;
    if (e.results[e.results.length - 1].isFinal) finalText = txt;
  };
  recog.onerror = (e) => { msg.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? t('voiceDenied') : t('voiceErr'); };
  recog.onend = () => {
    recog = null;
    mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false');
    if (finalText.trim()) { msg.hidden = true; go(finalText); }
  };
  try { recog.start(); } catch { recog = null; msg.textContent = t('voiceErr'); }
}

// ---------- Title and mood search ----------
// Criteria removed from the current sentence, and who is watching (memory only, never stored).
const dropped = new Set();
let droppedFor = '';
let who = '';
let moodRun = 0; // only the latest search may draw its results

async function runTitle(q) {
  moodRun++;
  lastTitle = q.trim();
  const out = $('#moodOut');
  showHome();
  if (!lastTitle || !out) { if (out) out.innerHTML = ''; return; }
  out.innerHTML = skeleton(t('searching'));
  try {
    const run = moodRun;
    const first = await api.searchTitle(lastTitle);
    if (run !== moodRun) return;
    pagedGrid(out, first, (k) => api.searchTitle(lastTitle, k + 1), () => ({}), `<p class="hint">${esc(t('titleResults')(lastTitle))}</p>`);
  } catch (e) { out.innerHTML = errorBox(e); }
}

async function runMood(q) {
  lastQuery = q.trim();
  const out = $('#moodOut');
  const run = ++moodRun;
  showHome();
  if (!lastQuery || !out) { if (out) out.innerHTML = ''; return; }
  if (droppedFor !== lastQuery) { dropped.clear(); droppedFor = lastQuery; }
  const mood = picks.withCompany(dropCriteria(parseMood(lastQuery), dropped), who);
  const typed = mood.type !== 'all'; // named in the sentence, so it can be removed
  // When the sentence names neither movie nor series, follow the Movies / Series / Both choice.
  if (mood.type === 'all') mood.type = store.getMediaType();
  const moods = mood.moods.map(moodLabel);
  // Buttons win over the sentence; otherwise "années 80" or "au Moyen Âge" in the sentence count.
  const chosen = getFilters();
  const familyAge = chosen.age === 'any' && !dropped.has('age') && picks.COMPANY[who]?.age;
  const f = {
    ...chosen,
    age: familyAge || chosen.age,
    release: chosen.release !== 'any' ? chosen.release : (mood.release || 'any'),
    era: chosen.era !== 'any' ? chosen.era : (mood.era || 'any'),
  };
  const dated = f.release !== 'any' || needsDiscover(f);
  out.innerHTML = skeleton(t('searching'));
  try {
    const pool = new Map();
    const add = (list, why) => list.forEach((it) => {
      const k = store.itemKey(it);
      if (!pool.has(k)) pool.set(k, { ...it, _why: why });
      else if (it._fromSimilar) pool.get(k)._fromSimilar = true;
    });
    let ref = null;
    let recKeys = null;
    let refWhy = '';

    if (mood.similarTo) {
      const found = await api.searchTitle(mood.similarTo);
      ref = found[0];
      if (ref) {
        const recs = await api.recommendations(ref.media_type, ref.id);
        // An era cannot be checked on recommendations (TMDB gives no keywords there): then search like with services.
        if (!api.getProviders().length && !needsDiscover(f)) add(recs.map((r) => ({ ...r, _fromSimilar: true })), t('closeTo')(titleOf(ref)));
        else {
          // With a services filter: search the same genres as the reference title on your
          // services, and favour what is also among its recommendations.
          recKeys = new Set(recs.map((r) => store.itemKey(r)));
          for (const g of ref.genre_ids || []) (ref.media_type === 'tv' ? mood.tvGenres : mood.movieGenres).add(g);
          refWhy = t('closeTo')(titleOf(ref));
        }
      }
    }

    const types = mood.type === 'all' ? ['movie', 'tv'] : [mood.type];
    const today = new Date();
    const recentFrom = `${today.getFullYear() - 3}-01-01`;
    const paramsFor = (type) => {
      const genres = [...(type === 'tv' ? mood.tvGenres : mood.movieGenres)];
      if (!genres.length && !mood.recent && !dated && ref) return null;
      const dateKey = type === 'tv' ? 'first_air_date' : 'primary_release_date';
      // A chosen release period replaces the "recent" / "classic" dates of the sentence.
      const ownDates = f.release === 'any';
      return discoverParams(type, f, {
        with_genres: genres.join('|'),
        without_genres: [...mood.exclude].join(','),
        sort_by: mood.classic ? 'vote_average.desc' : 'popularity.desc',
        'vote_count.gte': mood.classic ? 1500 : 200,
        [`${dateKey}.gte`]: ownDates && mood.recent ? recentFrom : undefined,
        [`${dateKey}.lte`]: ownDates && mood.classic ? '2005-12-31' : undefined,
        'with_runtime.lte': mood.short && type === 'movie' ? 105 : undefined,
      }, today, api.getRegion());
    };
    const why = moods.length ? t('fits')(moods.join(', ')) : t('popular');
    // Pages p1 and p2 of the TMDB search for each type (movies / series).
    const fetchPages = async (p1, p2) => {
      const lists = await Promise.all(types.map((type) => {
        const params = paramsFor(type);
        if (!params) return Promise.resolve([]);
        return Promise.all([api.discover(type, { ...params, page: p1 }), api.discover(type, { ...params, page: p2 })]).then((a) => a.flat());
      }));
      lists.forEach((list) => add(list, why));
    };
    await fetchPages(1, 2);
    if (run !== moodRun) return;

    const profile = tasteProfile();
    const keep = keepFn();
    const used = new Set();
    // Rank everything found and not shown yet.
    const ranked = () => {
      let items = [...pool.values()].filter((it) => !used.has(store.itemKey(it)) && keep(it));
      if (recKeys) items.forEach((it) => { if (recKeys.has(store.itemKey(it))) { it._fromSimilar = true; it._why = refWhy; } });
      if (mood.type !== 'all') items = items.filter((it) => it.media_type === mood.type);
      if (ref) items = items.filter((it) => !(it.id === ref.id && it.media_type === ref.media_type));
      items = items.filter((it) => inRelease(it, f.release));
      const score = (it) => scoreItem(it, mood, profile) + picks.companyBonus(it, who);
      return sortItems(items.sort((a, b) => score(b) - score(a)), f.sort);
    };
    const take = (items) => { const sel = items.slice(0, 30); sel.forEach((it) => used.add(store.itemKey(it))); return sel; };
    const first = take(ranked());
    lastResults = first;

    // What was understood, one removable tag per criterion.
    const genreLabel = (g) => genreMaps(getLang()).movie[g] || genreMaps(getLang()).tv[g] || '';
    const tags = [
      ...mood.moods.map((l) => [`mood:${l}`, moodLabel(l)]),
      ...[...mood.exclude].filter((g) => genreLabel(g) && !picks.COMPANY[who]?.exclude.includes(g)).map((g) => [`x:${g}`, t('without')(genreLabel(g))]),
      mood.similarTo && ref ? ['similar', `${t('near')} ${titleOf(ref)} (${year(ref)})`] : null,
      typed ? ['type', t('only')(mood.type)] : null,
      mood.recent && f.release === 'any' ? ['recent', t('recent')] : null,
      mood.classic ? ['classic', t('classic')] : null,
      mood.short ? ['short', t('short')] : null,
      f.release !== 'any' ? ['release', `${releaseLabel(f.release)}`] : null,
      f.era !== 'any' ? ['era', t('eras')[f.era]] : null,
      f.sort !== 'auto' ? ['sort', `${t('sortBy')} : ${sortLabel(f.sort)}`] : null,
      f.runtime !== 'any' ? ['runtime', runtimeLabel(f.runtime)] : null,
      f.age !== 'any' ? ['age', ageLabel(f.age)] : null,
      f.price === 'free' ? ['price', t('freeOnly')] : null,
      f.seen === 'hide' ? ['seen', t('noSeenSum')] : null,
      f.price !== 'free' && store.getActive(api.getRegion()).length ? ['services', api.getProviders().map((id) => provName(id) || id).join(', ')] : null,
    ].filter(Boolean);
    const notes = [
      mood.similarTo && !ref ? esc(t('notFound')(mood.similarTo)) : '',
      profile.count >= 3 ? `<i>${t('tasteBoost')}</i>` : '',
    ].filter(Boolean).join(' · ');
    const header = `<div class="understood"><span class="${tags.length ? 'sr-only' : 'hint'}">${t('understood')}</span>
      ${tags.map(([k, l]) => `<button type="button" class="tag" data-drop="${esc(k)}" aria-label="${esc(t('removeTag')(l))}">${esc(l)} <span aria-hidden="true">×</span></button>`).join('')}
      ${tags.length ? '' : `<span class="hint">${t('nothing')}.</span>`}${notes ? `<span class="hint">${notes}</span>` : ''}</div>`;

    // "Show more": first the rest of what was already found, then the next TMDB pages.
    const next = async (k) => {
      if (ranked().length < 30) await fetchPages(2 * k + 1, 2 * k + 2);
      return take(ranked());
    };
    out.innerHTML = `${header}<section class="three" aria-labelledby="threeH"></section><div class="all-res"></div>`;
    const all = $('.all-res', out);
    pagedGrid(all, first, next, (it) => ({ why: it._why }));

    // Three titles not seen yet, with the reasons for each.
    const candidates = first.filter((it) => store.getEntry(it)?.status !== 'seen');
    const ctx = {
      ref: ref ? titleOf(ref) : '',
      moods: mood.moods.map((l) => ({ label: moodLabel(l), ...moodGenres(l) })),
      who,
      liked: profile.count >= 3 ? profile.liked : null,
      free: f.price === 'free',
      onServices: !!api.getProviders().length,
      today,
    };
    const box = $('.three', out);
    let offset = 0;
    const drawThree = () => {
      const list = store.getList();
      const three = picks.takePicks(candidates, offset);
      box.innerHTML = `<h3 id="threeH">${t('threeT')}</h3>
        <div class="picks">${three.map((it) => card(it, { reasons: reasonTexts(picks.reasons(it, { ...ctx, toWatch: list[store.itemKey(it)]?.status === 'towatch' })) }, list)).join('')}</div>
        <div class="three-row">${candidates.length > 3 ? `<button type="button" class="three-next tlink">${t('threeMore')}</button>` : ''}
          ${first.length > 3 ? `<button type="button" class="all-btn tlink" aria-expanded="${!all.hidden}">${t('allResults')}</button>` : ''}</div>`;
      $('.three-next', box)?.addEventListener('click', () => { offset = (offset + 3) % candidates.length; drawThree(); $('.three-next', box).focus(); });
      $('.all-btn', box)?.addEventListener('click', () => { all.hidden = !all.hidden; $('.all-btn', box).setAttribute('aria-expanded', !all.hidden); });
    };
    all.hidden = candidates.length > 0;
    if (candidates.length) drawThree(); else box.remove();

    out.querySelectorAll('.tag').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.drop;
      if (['sort', 'runtime', 'price', 'seen'].includes(k) || (['release', 'era', 'age'].includes(k) && chosen[k] !== 'any')) {
        store.setFilters({ ...getFilters(), [k]: k === 'sort' ? 'auto' : 'any' });
        dropped.add(k); // the sentence or "who" must not bring it back
      } else if (k === 'services') {
        store.setActive(api.getRegion(), []); api.setProviders(store.effectiveProviders(api.getRegion()));
      } else dropped.add(k);
      bindFilterBar(() => runMood(lastQuery));
      await runMood(lastQuery);
      ($('#moodOut .tag') || $('#moodInput'))?.focus();
    }));
  } catch (e) { if (run === moodRun) out.innerHTML = errorBox(e); }
}

// ---------- Movie night with several people (see party.js) ----------
let lastResults = []; // the last mood search results: the default titles of a movie night
let partyStop = null;
const PARTY_KEY = 'cine.party';
const partyBase = () => location.origin + location.pathname;
const miniCard = (it, label) => `
  <div class="pcard">${it.poster_path ? `<img loading="lazy" src="${esc(`${api.IMG}w185${it.poster_path}`)}" alt="">` : `<div class="noimg">${esc(it.title)}</div>`}
    <strong>${esc(it.title)}</strong><small>${esc(label)}</small></div>`;
// Participants, matches and the most liked titles. On the host screen the posters open the title page.
function drawBoard(el, st, canOpen) {
  if (!el) return;
  const n = st.guests.length;
  const people = n ? `<p class="hint">${esc(t('partyPeople')(n))} ${st.guests.map((g) => `<span class="guest">${esc(g.name || t('partyGuest'))} ${g.done ? '✔' : `${g.voted}/${st.deck.length}`}</span>`).join(' ')}</p>` : `<p class="hint">${t('partyWaiting')}</p>`;
  const show = (list) => (canOpen ? `<div class="grid">${list.map((it) => card(it, { why: t('partyLikes')(it.likes, n) })).join('')}</div>`
    : `<div class="pgrid">${list.map((it) => miniCard(it, t('partyLikes')(it.likes, n))).join('')}</div>`);
  el.innerHTML = `${people}
    ${st.matches.length ? `<h3 class="match">🎉 ${t('partyMatch')}</h3>${show(st.matches.slice(0, 6))}` : ''}
    ${st.ranked.length ? `<h3>${t('partyTop')}</h3>${show(st.ranked.filter((it) => !st.matches.includes(it)).slice(0, 8))}` : ''}`;
}

async function viewPartyHost(fresh = false) {
  document.querySelectorAll('header nav a').forEach((a) => a.classList.remove('on'));
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem(PARTY_KEY) || 'null'); } catch { /* new party */ }
  if (!s?.topic || fresh) {
    view.innerHTML = `<section class="panel"><h2>${t('partyTitle')}</h2>${skeleton(t('loading'), 4)}</section>`;
    try {
      // The titles: the last search results, otherwise popular titles matching the filters and services.
      const keep = keepFn();
      const list = store.getList();
      const ok = (it) => keep(it) && list[store.itemKey(it)]?.status !== 'seen';
      let items = lastResults.filter(ok);
      if (items.length < 6) {
        const type = store.getMediaType();
        const lists = await Promise.all((type === 'all' ? ['movie', 'tv'] : [type]).map((ty) => api.discover(ty, discoverParams(ty, getFilters(), { sort_by: 'popularity.desc', 'vote_count.gte': 300 }, new Date(), api.getRegion()))));
        items = lists.flat().filter(ok).sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      }
      if (!items.length) { view.innerHTML = `<section class="panel"><h2>${t('partyTitle')}</h2><p>${t('surpriseNone')}</p></section>`; return; }
      s = party.newParty();
      await party.post(s, { k: 'deck', items: items.slice(0, 20).map(party.deckItem) });
      sessionStorage.setItem(PARTY_KEY, JSON.stringify(s));
    } catch (e) { view.innerHTML = `<section class="panel"><h2>${t('partyTitle')}</h2>${errorBox(e)}</section>`; return; }
    if (location.hash !== '#party') return;
  }
  const link = party.partyLink(partyBase(), s);
  view.innerHTML = `
    <section class="panel party-host">
      <h2>${t('partyTitle')}</h2>
      <div class="pairbox">
        <div class="qr">${qrSvg(link, { label: t('partyTitle') })}</div>
        <div>
          <ol>${t('partySteps').map((x) => `<li>${x}</li>`).join('')}</ol>
          <p class="hint share-url">${esc(link)}</p>
          <div class="row"><a class="btn" href="#party=${esc(s.topic)}.${esc(s.secret)}" id="voteHere">🗳️ ${t('partyVoteHere')}</a><button type="button" id="newParty">🔄 ${t('partyNew')}</button></div>
        </div>
      </div>
      <div id="partyBoard" class="party-board" aria-live="polite"><p class="hint">${t('partyWaiting')}</p></div>
    </section>`;
  $('#newParty').addEventListener('click', () => { partyStop?.(); partyStop = null; viewPartyHost(true); });
  partyStop?.();
  partyStop = party.follow(s, (msgs) => drawBoard($('#partyBoard'), party.tally(msgs), api.hasCredential()));
}

// Guest page (opened from the QR code): needs no TMDB key.
function viewPartyGuest(s) {
  document.querySelectorAll('header nav a').forEach((a) => a.classList.remove('on'));
  const whoKey = `cine.partyWho.${s.topic}`;
  const votesKey = `cine.partyVotes.${s.topic}`;
  let who = sessionStorage.getItem(whoKey);
  if (!who) { who = `g-${Math.random().toString(36).slice(2, 10)}`; sessionStorage.setItem(whoKey, who); }
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(votesKey) || '{}'); } catch { /* none */ }
  const likes = new Set(saved.likes || []);
  const nopes = new Set(saved.nopes || []);
  let name = localStorage.getItem('cine.partyName') || '';
  let joined = !!saved.joined;
  let deck = [];
  let timer = 0;
  view.innerHTML = `
    <section class="panel party">
      <h2>${t('partyTitle')}</h2>
      <div id="partyStage"><p class="hint">${t('partyNoDeck')}</p></div>
      <div id="partyBoard" class="party-board" aria-live="polite"></div>
    </section>`;
  const sendVotes = () => {
    clearTimeout(timer);
    sessionStorage.setItem(votesKey, JSON.stringify({ likes: [...likes], nopes: [...nopes], joined }));
    party.post(s, { k: 'votes', who, name, likes: [...likes], nopes: [...nopes], done: !!deck.length && deck.every((it) => likes.has(party.itemKey(it)) || nopes.has(party.itemKey(it))) }).catch(() => {});
  };
  const next = () => deck.find((it) => !likes.has(party.itemKey(it)) && !nopes.has(party.itemKey(it)));
  const vote = (it, yes) => {
    const k = party.itemKey(it);
    (yes ? likes : nopes).add(k);
    // Several votes go in one message (the relay limits requests); the last one goes at once.
    clearTimeout(timer);
    if (next()) timer = setTimeout(sendVotes, 1500); else sendVotes();
    stage();
  };
  function stage() {
    const box = $('#partyStage');
    if (!box) return;
    if (!joined) {
      box.innerHTML = `<form id="partyJoin" class="row"><input id="partyName" maxlength="30" placeholder="${esc(t('partyNamePh'))}" value="${esc(name)}" autocomplete="given-name"><button class="primary">${t('partyGo')}</button></form><p class="hint">${t('partyHint')}</p>`;
      $('#partyJoin').addEventListener('submit', (e) => {
        e.preventDefault();
        name = $('#partyName').value.trim().slice(0, 30);
        localStorage.setItem('cine.partyName', name);
        joined = true; sendVotes(); stage();
      });
      return;
    }
    if (!deck.length) { box.innerHTML = `<p class="hint">${t('partyNoDeck')}</p>`; return; }
    const it = next();
    if (!it) { box.innerHTML = `<p class="party-done">${t('partyDone')}</p>`; return; }
    const done = deck.length - deck.filter((x) => !likes.has(party.itemKey(x)) && !nopes.has(party.itemKey(x))).length;
    box.innerHTML = `
      <p class="hint">${esc(t('partyProgress')(done + 1, deck.length))}</p>
      <article class="swipe" id="swipeCard" tabindex="-1">
        ${it.poster_path ? `<img src="${esc(`${api.IMG}w500${it.poster_path}`)}" alt="" draggable="false">` : `<div class="noimg">${esc(it.title)}</div>`}
        <div class="swipe-meta"><h3>${esc(it.title)} <small>${esc(it.date.slice(0, 4))}</small></h3>
          ${it.vote_average ? `<p class="hint">★ ${it.vote_average.toFixed(1)}</p>` : ''}<p>${esc(it.overview)}</p></div>
      </article>
      <div class="row swipe-btns"><button type="button" id="voteNo" class="no">${t('partyNo')}</button><button type="button" id="voteYes" class="primary yes">👍 ${t('partyYes')}</button></div>`;
    $('#voteNo').addEventListener('click', () => vote(it, false));
    $('#voteYes').addEventListener('click', () => vote(it, true));
    // Swipe with a finger (or the mouse): right = yes, left = no.
    const c = $('#swipeCard');
    let x0 = null;
    c.addEventListener('pointerdown', (e) => { x0 = e.clientX; c.setPointerCapture?.(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (x0 !== null) c.style.setProperty('--dx', `${e.clientX - x0}px`); });
    const end = (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null; c.style.setProperty('--dx', '0px');
      if (Math.abs(dx) > 80) vote(it, dx > 0);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', () => { x0 = null; c.style.setProperty('--dx', '0px'); });
  }
  stage();
  partyStop?.();
  partyStop = party.follow(s, (msgs) => {
    const st = party.tally(msgs);
    const had = deck.length;
    deck = st.deck;
    if (!had && deck.length) stage();
    drawBoard($('#partyBoard'), st, false);
  });
}
document.addEventListener('keydown', (e) => {
  // Phone / computer keyboard on the vote card: ← no, → yes (with a remote, arrows move the focus).
  if (isTv() || !$('#swipeCard') || e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'ArrowRight') $('#voteYes')?.click();
  if (e.key === 'ArrowLeft') $('#voteNo')?.click();
});

// ---------- "Explore": trending and genres share one menu entry ----------
const exploreTabs = (cur) => `<nav class="seg explore" aria-label="${esc(t('nav')[1])}">${['#trending', '#genres'].map((h, i) => `<a href="${h}" class="${h === cur ? 'on' : ''}" ${h === cur ? 'aria-current="page"' : ''}>${t('exploreTabs')[i]}</a>`).join('')}</nav>`;

// ---------- "Trending" view ----------
let trendType = 'all';
const fmtDay = (d) => { try { return new Intl.DateTimeFormat(intlLang(), { day: 'numeric', month: 'long' }).format(new Date(d)); } catch { return d; } };
async function viewTrending() {
  const cinema = trendType === 'cinema' || trendType === 'soon';
  view.innerHTML = `${exploreTabs('#trending')}
    <section class="toolbar">
      <h2>${cinema ? t('inCinemas') : t('trends')}</h2>
      <div class="seg">${[['all', t('all')], ['movie', t('movies')], ['tv', t('series')], ['cinema', t('nowPlaying')], ['soon', t('comingSoon')]].map(([v, l]) => `<button data-v="${v}" class="${v === trendType ? 'on' : ''}" aria-pressed="${v === trendType}">${l}</button>`).join('')}</div>
    </section><div id="trendOut">${skeleton()}</div>`;
  view.querySelectorAll('.toolbar .seg button').forEach((b) => b.addEventListener('click', () => { trendType = b.dataset.v; viewTrending(); $(`.seg button[data-v="${trendType}"]`)?.focus(); }));
  if (cinema) return viewCinema(trendType === 'soon');
  try {
    const type = trendType;
    const [p1, p2] = await Promise.all([api.trending(type, 'week', 1), api.trending(type, 'week', 2)]);
    const items = [...p1, ...p2];
    const isNew = store.diffTrending(items);
    const nb = items.filter(isNew).length;
    const header = (api.getProviders().length ? `<p class="hint">${t('trendsAllPlatforms')}</p>` : '') + (nb ? `<p class="hint">${t('newSince')(nb)}</p>` : '');
    const next = (k) => Promise.all([api.trending(type, 'week', 2 * k + 1), api.trending(type, 'week', 2 * k + 2)]).then((a) => a.flat());
    pagedGrid($('#trendOut'), items, next, (it) => ({ isNew: isNew(it) }), header, keepFn(false));
  } catch (e) { $('#trendOut').innerHTML = errorBox(e); }
}

// In cinemas now / coming soon, in the chosen country (TMDB now_playing / upcoming).
async function viewCinema(soon) {
  const out = $('#trendOut');
  const today = new Date().toISOString().slice(0, 10);
  // "Coming soon": only titles not out yet, soonest first.
  const shape = (items) => (soon ? items.filter((it) => (it.release_date || '') > today).sort((a, b) => a.release_date.localeCompare(b.release_date)) : items);
  try {
    const get = (p) => (soon ? api.upcoming(p) : api.nowPlaying(p));
    const [p1, p2] = await Promise.all([get(1), get(2)]);
    const header = `<p class="hint">${esc(t(soon ? 'soonHint' : 'cinemaHint')(countryName(api.getRegion())))}</p>`;
    const next = (k) => Promise.all([get(2 * k + 1), get(2 * k + 2)]).then((a) => shape(a.flat()));
    pagedGrid(out, shape([...p1, ...p2]), next, (it) => (soon && it.release_date ? { why: t('outOn')(fmtDay(it.release_date)) } : {}), header, keepFn(false));
  } catch (e) { out.innerHTML = errorBox(e); }
}

// ---------- "Genres" view ----------
const genreState = { type: 'movie', genre: 35 };
async function viewGenres() {
  const map = genreMaps(getLang())[genreState.type];
  if (!map[genreState.genre]) genreState.genre = Number(Object.keys(map)[0]);
  view.innerHTML = `${exploreTabs('#genres')}
    <section class="toolbar">
      <h2>${t('byTheme')}</h2>
      <div class="seg" id="gType">${[['movie', t('movies')], ['tv', t('series')]].map(([v, l]) => `<button data-v="${v}" class="${v === genreState.type ? 'on' : ''}">${l}</button>`).join('')}</div>
    </section>
    <div class="filters" id="genreFilters">${datePanel(t('popularS'))}</div>
    <div class="chips">${Object.entries(map).map(([id, n]) => `<button class="chip ${Number(id) === genreState.genre ? 'on' : ''}" data-g="${id}">${n}</button>`).join('')}</div>
    <div id="pill">${platformPill()}</div>
    <div id="genreOut">${skeleton()}</div>`;
  view.querySelectorAll('#gType button').forEach((b) => b.addEventListener('click', () => { genreState.type = b.dataset.v; viewGenres(); }));
  const gf = $('#genreFilters');
  // viewGenres redraws the whole page, the panel included.
  bindDatePanel(gf, () => {}, viewGenres);
  view.querySelectorAll('.chips .chip').forEach((c) => c.addEventListener('click', () => { genreState.genre = Number(c.dataset.g); viewGenres(); }));
  refreshPill();
  try {
    const type = genreState.type;
    const params = discoverParams(type, getFilters(), { with_genres: genreState.genre, sort_by: 'popularity.desc', 'vote_count.gte': 150 }, new Date(), api.getRegion());
    const [a, b] = await Promise.all([api.discover(type, params), api.discover(type, { ...params, page: 2 })]);
    const next = (k) => Promise.all([api.discover(type, { ...params, page: 2 * k + 1 }), api.discover(type, { ...params, page: 2 * k + 2 })]).then((r) => r.flat());
    pagedGrid($('#genreOut'), [...a, ...b], next, () => ({}), '', keepFn());
  } catch (e) { $('#genreOut').innerHTML = errorBox(e); }
}

// ---------- "My lists" view ----------
let listTab = 'towatch';
function viewLists() {
  const all = Object.values(store.getList()).sort((a, b) => b.updatedAt - a.updatedAt);
  const items = all.filter((e) => e.status === listTab);
  const count = (s) => all.filter((e) => e.status === s).length;
  view.innerHTML = `
    <section class="toolbar">
      <h2>${t('library')}</h2>
      <div class="seg">${[['towatch', `${t('toWatch')} (${count('towatch')})`], ['seen', `${t('seenP')} (${count('seen')})`], ['shows', t('showsTab')], ['custom', t('customTab')], ['people', t('peopleTab')], ['taste', t('taste')], ['year', t('myYear')]].map(([v, l]) => `<button data-v="${v}" class="${v === listTab ? 'on' : ''}">${l}</button>`).join('')}</div>
    </section>
    ${['towatch', 'seen'].includes(listTab) && items.length ? `<div class="row list-share"><button type="button" class="tlink" id="shareList">${t('shareList')}</button></div><div id="listShareBox"></div>` : ''}
    <div id="listOut">${['taste', 'year', 'shows', 'custom', 'people'].includes(listTab) ? '' : grid(items, (it) => ({ rating: it.rating }), {})}</div>`;
  view.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { listTab = b.dataset.v; viewLists(); }));
  $('#shareList')?.addEventListener('click', async () => {
    const box = $('#listShareBox');
    if (box.innerHTML) { box.innerHTML = ''; return; }
    const url = listLink(location.origin + location.pathname, items);
    const how = await shareLink(url, t('appName'), t('shareListText')(Math.min(items.length, MAX_SHARED)));
    if (how === 'copied' || how === 'qr') box.innerHTML = shareBox(url, how);
  });
  if (listTab === 'taste') viewTaste(all);
  if (listTab === 'year') viewYear(all);
  if (listTab === 'shows') viewShows(all);
  if (listTab === 'custom') viewCustom();
  if (listTab === 'people') viewPeople();
}

function viewPeople() {
  const people = Object.values(store.getPeople()).sort((a, b) => a.name.localeCompare(b.name));
  $('#listOut').innerHTML = people.length
    ? `<ul class="people">${people.map((p) => `<li><a class="btn" href="#person/${p.id}">${p.profile_path ? `<img src="${esc(`${api.IMG}w92${p.profile_path}`)}" alt="">` : ''}${esc(p.name)}</a></li>`).join('')}</ul>`
    : `<p class="empty">${t('noPeople')}</p>`;
}

function viewCustom() {
  const lists = store.getLists();
  const out = $('#listOut');
  out.innerHTML = lists.length ? lists.map((l) => `<section class="custom"><div class="toolbar"><h3>${esc(l.name)} (${Object.keys(l.items).length})</h3>
      ${Object.keys(l.items).length ? `<button type="button" data-sharel="${esc(l.id)}">${t('shareList')}</button>` : ''}
      <button type="button" class="link" data-del="${esc(l.id)}">${t('deleteList')}</button></div>
      <div class="sharebox-l"></div>${grid(Object.values(l.items))}</section>`).join('') : `<p class="empty">${t('noCustom')}</p>`;
  out.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    // Two presses: the first one asks for confirmation.
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = t('confirmDelete'); return; }
    store.deleteList(b.dataset.del); viewLists();
  }));
  out.querySelectorAll('[data-sharel]').forEach((b) => b.addEventListener('click', async () => {
    const box = b.closest('.custom').querySelector('.sharebox-l');
    if (box.innerHTML) { box.innerHTML = ''; return; }
    const items = Object.values(store.getLists().find((l) => l.id === b.dataset.sharel)?.items || {});
    const url = listLink(location.origin + location.pathname, items); // titles only: no list name, no note
    const how = await shareLink(url, t('appName'), t('shareListText')(Math.min(items.length, MAX_SHARED)));
    if (how === 'copied' || how === 'qr') box.innerHTML = shareBox(url, how);
  }));
}

// ---------- "My year": what was seen in a year ----------
let reviewYear = null;
async function viewYear(all) {
  const out = $('#listOut');
  const years = seenYears(all);
  if (!years.length) { out.innerHTML = `<p class="hint">${t('yearEmpty')}</p>`; return; }
  if (!years.includes(reviewYear)) reviewYear = years[0];
  const year = reviewYear;
  // Imported movies have no runtime yet: fetch it once (at most 300 per year) and save it.
  const missing = api.hasCredential() ? missingRuntime(all, year).slice(0, 300) : [];
  if (missing.length) {
    out.innerHTML = skeleton(t('loading'), 6);
    for (let i = 0; i < missing.length; i += 6) {
      await Promise.all(missing.slice(i, i + 6).map((e) => api.tmdb(`/movie/${e.id}`).then((d) => {
        if (d.runtime > 0) { store.patchEntry(store.itemKey(e), { runtime: d.runtime }); e.runtime = d.runtime; }
      }).catch(() => {})));
    }
    if (listTab !== 'year' || !$('#listOut')) return;
  }
  const s = yearStats(all, year);
  const gName = (g) => genreMaps(getLang()).movie[g] || genreMaps(getLang()).tv[g] || '';
  const months = Array.from({ length: 12 }, (_, m) => { try { return new Intl.DateTimeFormat(intlLang(), { month: 'short' }).format(new Date(2026, m, 1)); } catch { return String(m + 1); } });
  const maxM = Math.max(1, ...s.months);
  const maxG = Math.max(1, ...s.genres.map(([, n]) => n));
  const hours = Math.round(s.minutes / 60);
  const tile = (n, label) => `<div class="tile"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`;
  out.innerHTML = `
    <section class="panel review">
      <div class="seg" id="yearSeg" role="group" aria-label="${esc(t('myYear'))}">${years.map((y) => `<button type="button" data-y="${y}" class="${y === year ? 'on' : ''}" aria-pressed="${y === year}">${y}</button>`).join('')}</div>
      <h3>${esc(t('yearTitle')(year))}</h3>
      <div class="tiles">
        ${tile(s.movies, t('movies'))}${tile(s.series, t('series'))}
        ${s.timed ? tile(`${hours} h`, t('hoursOfFilm')) : ''}
        ${s.avgRating ? tile(`${s.avgRating} ★`, t('avgRating')) : ''}
        ${s.decade ? tile(t('decade')(s.decade), t('favDecade')) : ''}
      </div>
      <h3>${t('perMonth')}</h3>
      <div class="bars months" role="table" aria-label="${esc(t('perMonth'))}">${s.months.map((n, m) => `
        <div class="bar" role="row" title="${esc(`${months[m]} : ${n}`)}"><span class="v" role="cell">${n || ''}</span><span class="fill" data-h="${(n / maxM) * 100}"></span><span class="l" role="rowheader">${esc(months[m])}</span></div>`).join('')}</div>
      ${s.genres.length ? `<h3>${t('topGenres')}</h3>
      <div class="hbars">${s.genres.map(([g, n]) => `<div class="hbar"><span class="l">${esc(gName(g))}</span><span class="track"><span class="fill" data-w="${(n / maxG) * 100}"></span></span><span class="v">${n}</span></div>`).join('')}</div>` : ''}
    </section>
    ${s.favourites.length ? `<h3>${t('favourites')}</h3>${grid(s.favourites, (it) => ({ rating: it.rating }))}` : ''}`;
  // Bar sizes through the CSSOM (the CSP forbids inline style attributes).
  out.querySelectorAll('[data-h]').forEach((el) => el.style.setProperty('--h', `${el.dataset.h}%`));
  out.querySelectorAll('[data-w]').forEach((el) => el.style.setProperty('--w', `${el.dataset.w}%`));
  out.querySelectorAll('#yearSeg button').forEach((b) => b.addEventListener('click', () => { reviewYear = Number(b.dataset.y); viewYear(Object.values(store.getList())); $(`#yearSeg [data-y="${b.dataset.y}"]`)?.focus(); }));
}

async function viewTaste(all) {
  const out = $('#listOut');
  const profile = buildProfile(all);
  if (profile.count < 3) { out.innerHTML = `<p class="hint">${t('tasteEmpty')}</p>`; return; }
  const names = (ids) => ids.slice(0, 6).map((g) => genreMaps(getLang()).movie[g] || genreMaps(getLang()).tv[g]).filter(Boolean);
  const chips = (ids, cls) => names(ids).map((n) => `<span class="chip ${cls}">${esc(n)}</span>`).join('');
  out.innerHTML = `
    <section class="panel taste">
      <p>${t('tasteIntro')(profile.count)}</p>
      ${profile.liked.length ? `<h3>${t('likes')}</h3><div class="chips">${chips(profile.liked, 'like')}</div>` : ''}
      ${profile.disliked.length ? `<h3>${t('dislikes')}</h3><div class="chips">${chips(profile.disliked, 'dislike')}</div>` : ''}
      <p class="hint">${t('tasteLocal')}</p>
    </section>
    <h3>${t('forYou')}</h3><div id="forYou">${skeleton(t('loading'), 6)}</div>`;
  if (!api.hasCredential()) { $('#forYou').innerHTML = ''; return; }
  try {
    const known = new Set([...all.map((e) => `${e.media_type}:${e.id}`), ...Object.keys(store.getHidden())]);
    const mood = { movieGenres: new Set(), tvGenres: new Set(), exclude: new Set(profile.disliked) };
    const jobs = ['movie', 'tv'].map((type) => {
      const map = genreMaps('en')[type];
      const liked = profile.liked.filter((g) => map[g]).slice(0, 3);
      const disliked = profile.disliked.filter((g) => map[g] && !liked.includes(g));
      if (!liked.length) return Promise.resolve([]);
      return api.discover(type, { with_genres: liked.join('|'), without_genres: disliked.join(','), 'vote_count.gte': 300 });
    });
    const items = (await Promise.all(jobs)).flat()
      .filter((it) => !known.has(`${it.media_type}:${it.id}`))
      .sort((a, b) => scoreItem(b, mood, profile) - scoreItem(a, mood, profile))
      .slice(0, 24);
    $('#forYou').innerHTML = grid(items);
  } catch (e) { $('#forYou').innerHTML = errorBox(e); }
}

// ---------- "Settings" view ----------
function viewSettings() {
  view.innerHTML = `
    <section class="panel">
      <h2>${t('settings')}</h2>
      <h3>${t('lang')}</h3>${langSwitch()}
      <h3>${t('theme')}</h3>
      <div class="seg" id="themeSeg">${[['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]].map(([v, l]) => `<button type="button" data-t="${v}" class="${v === store.getTheme() ? 'on' : ''}" aria-pressed="${v === store.getTheme()}">${l}</button>`).join('')}</div>
      <h3>${t('display')}</h3>
      <p class="hint">${t('displayHint')}</p>
      <div class="seg" id="dispSeg">${[['auto', t('dispAuto')], ['screen', t('dispScreen')], ['tv', t('dispTv')]].map(([v, l]) => `<button type="button" data-d="${v}" class="${v === store.getDisplay() ? 'on' : ''}" aria-pressed="${v === store.getDisplay()}">${l}</button>`).join('')}</div>
      <h3>${t('country')}</h3>
      <p class="hint">${t('countryHint')}</p>
      ${countrySelect('countrySel')}
      <h3>${t('platforms')}</h3>
      <p class="hint">${t('platformsHint')}</p>
      <div id="provPick">${api.hasCredential() ? loading() : ''}</div>
      <h3>${t('tmdbKey')}</h3>${keyForm()}
      <h3>${t('transfer')}</h3>
      <p class="hint">${t('transferHint')}</p>
      <div id="recvSlot"><button type="button" id="recvBtn">${t('receiveBtn')}</button></div>
      <h3>${t('backup')}</h3>
      <p class="hint">${t('backupHint')}</p>
      <div class="row"><button id="exp">${t('exp')}</button><label class="btn">${t('imp')}<input id="imp" type="file" accept="application/json" hidden></label></div>
      <p id="ioMsg" class="hint"></p>
      <h3>${t('importExt')}</h3>
      <p class="hint">${t('importExtHint')}</p>
      <label class="btn">${t('importExtBtn')}<input id="extImp" type="file" accept=".zip,.csv,.json,application/zip,text/csv,application/json" multiple hidden></label>
      <p id="extMsg" class="hint" role="status"></p>
      <h3>${t('pushTitle')}</h3>
      <div id="pushBox"></div>
      <h3>${t('hiddenTitles')}</h3>
      <p class="hint" id="hiddenMsg">${esc(t('hiddenHint')(Object.keys(store.getHidden()).length))}</p>
      ${Object.keys(store.getHidden()).length ? `<button type="button" id="unhideAll">${t('unhideAll')}</button>` : ''}
      <h3>${t('install')}</h3>
      <p class="hint">${t('installHint')}</p>
    </section>`;
  bindKeyForm();
  bindLangSwitch(viewSettings);
  $('#countrySel').addEventListener('change', (e) => { setCountry(e.target.value); viewSettings(); });
  view.querySelectorAll('#themeSeg button').forEach((b) => b.addEventListener('click', () => {
    store.setTheme(b.dataset.t); applyTheme(); viewSettings(); $(`#themeSeg [data-t="${b.dataset.t}"]`)?.focus();
  }));
  $('#recvBtn').addEventListener('click', () => {
    $('#recvSlot').innerHTML = receivePanel();
    startReceive();
    $('#pairBox').scrollIntoView({ block: 'center' });
  });
  view.querySelectorAll('#dispSeg button').forEach((b) => b.addEventListener('click', () => {
    store.setDisplay(b.dataset.d); setTv(resolveTv(b.dataset.d, location.search)); viewSettings(); $(`#dispSeg [data-d="${b.dataset.d}"]`)?.focus();
  }));
  renderProviderPicker();
  renderPush();
  $('#unhideAll')?.addEventListener('click', () => { store.clearHidden(); viewSettings(); $('#hiddenMsg')?.focus(); });
  $('#exp').addEventListener('click', () => {
    const blob = new Blob([store.exportData()], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `choisis-ton-film-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); URL.revokeObjectURL(a.href);
  });
  $('#extImp').addEventListener('change', (e) => runImport([...e.target.files]));
  $('#imp').addEventListener('change', async (e) => {
    try { const n = store.importData(await e.target.files[0].text()); $('#ioMsg').textContent = t('imported')(n); } catch (err) { $('#ioMsg').textContent = errorText(err); }
  });
}

// Phone notifications through the ntfy app.
function renderPush(msg = '') {
  const box = $('#pushBox');
  if (!box) return;
  const topic = store.getPush();
  if (!topic) {
    box.innerHTML = `<p class="hint">${t('pushHint')}</p><p class="hint">${t('pushNames')}</p><button type="button" id="pushOn">${t('pushOn')}</button>`;
    $('#pushOn').addEventListener('click', () => { store.setPush(push.newTopic()); renderPush(); $('#pushTest')?.focus(); });
    return;
  }
  const url = push.topicUrl(topic);
  box.innerHTML = `
    <div class="pairbox push">
      <div class="qr">${qrSvg(url, { label: t('pushTitle') })}</div>
      <div><ol>${t('pushSteps').map((x) => `<li>${x}</li>`).join('')}</ol>
        <p class="hint">${t('pushTopic')} <code>${esc(topic)}</code></p>
        <p class="warn" role="note">${t('pushPrivacy')} ${t('pushNames')}</p>
        <div class="row"><button type="button" id="pushTest">${t('pushTest')}</button><button type="button" class="link" id="pushOff">${t('pushOff')}</button></div>
        <p class="hint" id="pushMsg" role="status">${esc(msg)}</p></div>
    </div>`;
  $('#pushTest').addEventListener('click', async () => {
    try { await push.notify(topic, { title: t('appName'), message: t('pushTestMsg'), tags: ['tada'] }); renderPush(t('pushSent')); } catch (e) { renderPush(`${t('pairErr')} (${e.message})`); }
    $('#pushTest')?.focus();
  });
  $('#pushOff').addEventListener('click', () => { store.setPush(''); renderPush(); $('#pushOn')?.focus(); });
}

// Import from Letterboxd, IMDb or Trakt: read the files, match each title to TMDB (4 at a time), save.
async function runImport(files) {
  const say = (txt) => { const m = $('#extMsg'); if (m) m.textContent = txt; };
  try {
    let rows = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name)) for (const e of await unzip(await f.arrayBuffer())) rows.push(...readFile(e.name, e.text));
      else rows.push(...readFile(f.name, await f.text()));
    }
    rows = mergeRows(rows).slice(0, 3000);
    if (!rows.length) throw Object.assign(new Error('Unrecognised file'), { code: 'errBadFile' });
    const found = [];
    const missed = [];
    let done = 0;
    for (let i = 0; i < rows.length; i += 4) {
      await Promise.all(rows.slice(i, i + 4).map(async (r) => {
        try {
          const it = await resolveImport(r, api.tmdb);
          if (it) found.push({ ...it, genre_ids: it.genre_ids || (it.genres || []).map((g) => g.id), status: r.status, rating: r.rating, seenAt: r.seenAt });
          else missed.push(r.title);
        } catch { missed.push(r.title); }
        done++;
      }));
      say(t('importing')(done, rows.length));
    }
    store.importEntries(found);
    say(t('importDone')(found.length, missed.length) + (missed.length ? ` ${missed.slice(0, 15).join(', ')}${missed.length > 15 ? '…' : ''}` : ''));
  } catch (err) { say(errorText(err)); }
}

async function renderProviderPicker() {
  const box = $('#provPick');
  if (!box || !api.hasCredential()) return;
  const all = await loadProviderNames();
  // The country's top 30, plus already ticked ones further down the list.
  const mine = store.getProviders(api.getRegion());
  const list = [...all.slice(0, 30), ...all.slice(30).filter((p) => mine.includes(p.id))];
  if (!$('#provPick')) return;
  const draw = () => {
    const sel = new Set(store.getProviders(api.getRegion()));
    box.innerHTML = `<div class="provs">${list.map((p) => `
      <button type="button" class="prov-pick ${sel.has(p.id) ? 'on' : ''}" data-p="${p.id}" aria-pressed="${sel.has(p.id)}">
        <img src="${esc(`${api.IMG}w92${p.logo}`)}" alt=""><span>${esc(p.name)}</span></button>`).join('')}</div>
      ${sel.size ? `<button type="button" class="link" id="provClear">${t('clearAll')}</button>` : ''}`;
    box.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.p);
      const next = sel.has(id) ? [...sel].filter((x) => x !== id) : [...sel, id];
      store.setProviders(api.getRegion(), next); api.setProviders(store.effectiveProviders(api.getRegion())); draw();
    }));
    $('#provClear', box)?.addEventListener('click', () => { store.setProviders(api.getRegion(), []); api.setProviders([]); draw(); });
  };
  draw();
}

// ---------- Title dialog ----------
async function openDetail(type, id, opts = {}) {
  const dlg = $('#detail');
  dlg.innerHTML = `<div class="sheet"><div class="sk-backdrop" aria-hidden="true"></div><div class="body"><p class="sr-only" role="status">${t('loading')}</p><div class="sk-line wide"></div><div class="sk-line"></div><div class="sk-line"></div></div></div>`;
  if (!dlg.open) {
    dlg.showModal();
    // Empty the dialog on close so that a playing trailer stops (unless a title was opened again at once).
    dlg.addEventListener('close', () => { if (!dlg.open) dlg.innerHTML = ''; }, { once: true });
  }
  let playing = false;
  let whereOpen = false;
  let moreOpen = null; // "More…": open from the start when it holds a note or a list of mine
  let shared = ''; // '' or how the link was shared ('copied', 'qr')
  try {
    const d = await api.details(type, id);
    const it = { ...d, media_type: type, genre_ids: d.genres.map((g) => g.id) };
    const provRow = (label, list) => list?.length ? `<div class="prov"><span>${label}</span>${list.map((p) => `<img class="${store.getProviders(api.getRegion()).includes(p.provider_id) ? 'mine' : ''}" title="${esc(p.provider_name)}" alt="${esc(p.provider_name)}" src="${esc(`${api.IMG}w92${p.logo_path}`)}">`).join('')}</div>` : '';
    const trailer = (d.videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer') || (d.videos?.results || []).find((v) => v.site === 'YouTube');
    const runtime = d.runtime ? `${Math.floor(d.runtime / 60)}h${String(d.runtime % 60).padStart(2, '0')}` : (d.number_of_seasons ? t('seasons')(d.number_of_seasons) : '');
    const cast = (d.credits?.cast || []).slice(0, 12);
    const initials = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const castBlock = cast.length ? `<h3>${t('cast')}</h3><ul class="cast">${cast.map((c) => `
      <li><button type="button" class="person" data-person="${esc(c.id)}" aria-label="${esc(t('seePerson')(c.name))}">${c.profile_path ? `<img loading="lazy" src="${esc(`${api.IMG}w185${c.profile_path}`)}" alt="">` : `<span class="noface" aria-hidden="true">${esc(initials(c.name || '?'))}</span>`}
        <strong>${esc(c.name)}</strong>${c.character ? `<small>${esc(c.character)}</small>` : ''}</button></li>`).join('')}</ul>` : '';
    const director = (d.credits?.crew || []).find((c) => c.job === 'Director')?.name || (d.created_by || []).map((c) => c.name).join(', ');
    const saga = type === 'movie' && d.belongs_to_collection ? await api.collection(d.belongs_to_collection.id).catch(() => null) : null;
    const sagaBlock = () => {
      const list = store.getList();
      const info = saga && picks.sagaInfo(saga, id, (p) => list[store.itemKey(p)]?.status === 'seen');
      if (!info) return '';
      return `<section class="saga"><h3>${esc(info.name)}</h3>
        ${info.missing ? `<p class="saga-missing">${esc(t('sagaMissing')(info.missing.n, info.missing.title))}</p>` : ''}
        <ol>${info.parts.map((p) => `<li><button type="button" data-part="${esc(p.id)}" ${p.id === it.id ? 'aria-current="true"' : ''}>
          <span class="num">${p.n}</span> <strong>${esc(p.title)}</strong>
          <small>${esc(year(p)) || '—'}${p.seen ? ` · ✓ ${t('seen')}` : ''}${p.released ? '' : ` · ${t('soon')}`}</small></button></li>`).join('')}</ol></section>`;
    };
    const fmtDate = (ms) => new Intl.DateTimeFormat(intlLang(), { dateStyle: 'medium' }).format(new Date(ms));
    // Viewings, custom lists and private note.
    const mineBlock = (entry) => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const views = entry?.status === 'seen' ? `<section class="views"><h3>${t('viewingsT')}</h3>
        ${entry.seenAt ? `<p class="hint">${esc(t('firstSeen')(fmtDate(entry.seenAt)))}</p>` : ''}
        ${(entry.rewatches || []).length ? `<ul>${entry.rewatches.map((x) => `<li>${esc(t('rewatched')(fmtDate(x)))} <button type="button" class="link" data-unview="${x}" aria-label="${esc(t('removeTag')(fmtDate(x)))}">✕</button></li>`).join('')}</ul>` : ''}
        <div class="row"><input type="date" id="viewDate" value="${today}" max="${today}" aria-label="${esc(t('rewatchDate'))}"><button type="button" id="addView">${t('addRewatch')}</button></div></section>` : '';
      const lists = store.getLists();
      const k = store.itemKey(it);
      return { views, own: `<section class="mylists"><h3>${t('inMyLists')}</h3>
          <div class="chips">${lists.map((l) => `<button type="button" class="chip ${l.items[k] ? 'on' : ''}" data-list="${esc(l.id)}" aria-pressed="${!!l.items[k]}">${esc(l.name)}</button>`).join('')}</div>
          <form class="row" id="newList"><input id="listName" maxlength="60" placeholder="${esc(t('newListPh'))}" aria-label="${esc(t('newListPh'))}"><button>${t('createList')}</button></form></section>
        <section class="note"><h3><label for="noteText">${t('noteT')}</label></h3>
          <textarea id="noteText" rows="3" maxlength="${NOTE_MAX}">${esc(store.getNote(it))}</textarea>
          <p class="hint">${t('noteHint')}</p></section>` };
    };
    const bindMine = () => {
      $('#addView', dlg)?.addEventListener('click', () => {
        const time = dayToTime($('#viewDate', dlg).value);
        if (time && time <= Date.now() + 86400000) { store.setRewatch(it, time, true); render(); $('#addView', dlg).focus(); }
      });
      dlg.querySelectorAll('[data-unview]').forEach((b) => b.addEventListener('click', () => { store.setRewatch(it, Number(b.dataset.unview), false); render(); $('#addView', dlg)?.focus(); }));
      dlg.querySelectorAll('[data-list]').forEach((b) => b.addEventListener('click', () => {
        store.toggleInList(b.dataset.list, it); render(); $(`[data-list="${b.dataset.list}"]`, dlg)?.focus(); refreshBadges();
      }));
      $('#newList', dlg).addEventListener('submit', (e) => {
        e.preventDefault();
        const id = store.createList($('#listName', dlg).value);
        if (!id) return;
        store.toggleInList(id, it); render(); $(`[data-list="${id}"]`, dlg)?.focus(); refreshBadges();
      });
      $('#noteText', dlg).addEventListener('input', (e) => store.setNote(it, e.target.value)); // saved as you type
    };
    const render = () => {
      const entry = store.getEntry(it);
      const st = entry?.status;
      const myRating = entry?.rating || 0;
      const hidden = store.isHidden(it);
      const link = titleLink(location.origin + location.pathname, it);
      // All regions come in one response: changing country needs no new request.
      const prov = d['watch/providers']?.results?.[api.getRegion()] || {};
      const mine = store.getProviders(api.getRegion());
      // Where to watch, in a few words: my services first, then the cheapest way.
      const best = [['flatrate', prov.flatrate], ['free', [...(prov.free || []), ...(prov.ads || [])]], ['rent', prov.rent], ['buy', prov.buy]].find(([, l]) => l?.length);
      const names = best ? [...new Set([...best[1]].sort((a, b) => mine.includes(b.provider_id) - mine.includes(a.provider_id)).map((p) => p.provider_name))] : [];
      const where = best ? `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''} · ${t(best[0])}` : '—';
      const own = mineBlock(entry);
      if (moreOpen === null) moreOpen = !!store.getNote(it) || store.getLists().some((l) => l.items[store.itemKey(it)]);
      const offers = provRow(t('flatrate'), prov.flatrate) + provRow(t('free'), [...(prov.free || []), ...(prov.ads || [])]) + provRow(t('rent'), prov.rent) + provRow(t('buy'), prov.buy);
      dlg.innerHTML = `
        <div class="sheet">
          ${playing ? `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(encodeURIComponent(trailer.key))}?autoplay=1&rel=0&playsinline=1&hl=${esc(getLang())}" title="${esc(`${t('trailer')} : ${titleOf(d)}`)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen tabindex="-1"></iframe></div>
            <p class="hint yt"><a href="https://www.youtube.com/watch?v=${esc(encodeURIComponent(trailer.key))}" target="_blank" rel="noopener">${t('onYoutube')}</a></p>`
    : (d.backdrop_path ? `<img class="backdrop" src="${esc(`${api.IMG}${isTv() ? 'w1280' : 'w780'}${d.backdrop_path}`)}" alt="">` : '')}
          <button class="close" aria-label="${esc(t('close'))}">✕</button>
          <div class="body">
            <h2>${esc(titleOf(d))} <small>${esc(year(d))}</small></h2>
            <p class="hint">${type === 'tv' ? t('tv') : t('movie')}${runtime ? ` · ${runtime}` : ''} · ${esc(d.genres.map((g) => g.name).join(', '))}${d.vote_average ? ` · ★ ${Number(d.vote_average).toFixed(1)}` : ''}</p>
            <details class="where" ${whereOpen ? 'open' : ''}>
              <summary><span>${t('whereIn')}</span><strong>${esc(where)}</strong></summary>
              ${offers || `<p class="hint">${t('noOffer')}</p>`}
              ${/^https:\/\//.test(prov.link || '') ? `<p class="hint"><a href="${esc(prov.link)}" target="_blank" rel="noopener">${t('allOffers')}</a></p>` : ''}
              ${countrySelect('detailCountry')}
            </details>
            ${d.tagline ? `<p class="tagline">${esc(d.tagline)}</p>` : ''}
            <p>${esc(d.overview || t('noOverview'))}</p>
            ${director ? `<p class="hint">${t('by')} ${esc(director)}</p>` : ''}
            <div class="actions">
              ${trailer ? `<button type="button" class="primary" data-trailer>${playing ? t('closeTrailer') : t('trailer')}</button>` : ''}
              <div class="links">
                <button type="button" data-s="towatch" class="tlink ${st === 'towatch' ? 'on' : ''}" aria-pressed="${st === 'towatch'}">${st === 'towatch' ? t('inList') : t('addList')}</button>
                <button type="button" data-s="seen" class="tlink ${st === 'seen' ? 'on' : ''}" aria-pressed="${st === 'seen'}">${st === 'seen' ? t('isSeen') : t('markSeen')}</button>
                <button type="button" class="tlink" data-share aria-expanded="${!!shared}">${t('share')}</button>
                ${opts.reroll ? `<button type="button" class="tlink" data-reroll>${t('another')}</button>` : ''}
                <button type="button" class="tlink" data-plus aria-expanded="${moreOpen}" aria-controls="morePanel">${t('moreActions')}</button>
              </div>
            </div>
            ${shared ? shareBox(link, shared) : ''}
            <div class="moreact" id="morePanel" ${moreOpen ? '' : 'hidden'}>
              <div class="links">
                <button type="button" class="tlink" data-more>${t('similar')}</button>
                <button type="button" class="tlink ${hidden ? 'on' : ''}" data-hide aria-pressed="${hidden}">${hidden ? t('hiddenOn') : t('notForMe')}</button>
              </div>
              ${own.own}
            </div>
            <div class="rating">
              <span class="hint">${t('rate')}</span>
              ${[1, 2, 3, 4, 5].map((n) => `<button class="star ${n <= myRating ? 'on' : ''}" data-r="${n}" aria-label="${esc(t('stars')(n))}">★</button>`).join('')}
              ${myRating ? `<button class="link" data-r="0">${t('clearRate')}</button>` : ''}
            </div>
            ${type === 'tv' ? trackBlock(it, d, entry) : ''}
            ${own.views}
            ${sagaBlock()}
            ${castBlock}
          </div>
        </div>`;
      $('.where', dlg).addEventListener('toggle', (e) => { whereOpen = e.target.open; });
      $('[data-plus]', dlg).addEventListener('click', (e) => {
        moreOpen = !moreOpen;
        $('#morePanel', dlg).hidden = !moreOpen; e.currentTarget.setAttribute('aria-expanded', moreOpen);
      });
      $('.close', dlg).addEventListener('click', () => dlg.close());
      dlg.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => {
        store.setRating(it, Number(b.dataset.r)); render(); refreshBadges();
      }));
      $('#detailCountry', dlg).addEventListener('change', (e) => { setCountry(e.target.value); render(); $('#detailCountry', dlg)?.focus(); });
      dlg.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
        store.setStatus(it, st === b.dataset.s ? null : b.dataset.s);
        // Added to "to watch": record right away where it streams, for future alerts.
        if (store.getEntry(it)?.status === 'towatch') store.setSnap(store.itemKey(it), alerts.snapshot(d, api.getRegion()));
        render(); $(`[data-s="${b.dataset.s}"]`, dlg)?.focus(); refreshBadges();
      }));
      $('[data-trailer]', dlg)?.addEventListener('click', () => {
        playing = !playing; render();
        $('[data-trailer]', dlg)?.focus();
        if (playing) $('.player', dlg)?.scrollIntoView({ block: 'nearest' });
      });
      dlg.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => {
        if (Number(b.dataset.part) !== it.id) openDetail('movie', Number(b.dataset.part), opts);
      }));
      dlg.querySelectorAll('[data-person]').forEach((b) => b.addEventListener('click', () => {
        dlg.close(); location.hash = `#person/${b.dataset.person}`;
      }));
      $('[data-hide]', dlg).addEventListener('click', () => {
        const on = !store.isHidden(it);
        store.setHidden(it, on);
        if (on) view.querySelectorAll(`.card[data-type="${type}"][data-id="${it.id}"]`).forEach((c) => c.remove());
        if ($('#tonight') && !searching()) drawTonight();
        render(); $('[data-hide]', dlg)?.focus();
      });
      $('[data-share]', dlg).addEventListener('click', async () => {
        if (shared) { shared = ''; render(); $('[data-share]', dlg)?.focus(); return; }
        const how = await shareLink(link, titleOf(d), t('shareText')(titleOf(d)));
        if (how === 'copied' || how === 'qr') { shared = how; render(); $('[data-share]', dlg)?.focus(); }
      });
      $('[data-reroll]', dlg)?.addEventListener('click', () => opts.reroll());
      bindMine();
      if (type === 'tv') bindTrack(dlg, it, d, () => { render(); refreshBadges(); });
      $('[data-more]', dlg).addEventListener('click', () => {
        dlg.close(); lastQuery = t('likeQ')(titleOf(d)); location.hash = '#mood'; route();
      });
    };
    render();
  } catch (e) { dlg.innerHTML = `<div class="sheet">${errorBox(e)}</div>`; }
}

// ---------- Series follow-up, episode by episode ----------
function trackText(st, progress) {
  if (!st.next) return st.ended ? t('trackFinished') : (st.upcoming ? t('trackUpToDate')(fmtDay(st.upcoming.date)) : t('trackAllSeen'));
  if (st.behind) return t('trackBehind')(epCode(st.next), st.behind);
  if (st.upcoming) return t('trackUpToDate')(fmtDay(st.upcoming.date));
  return progress ? t('trackAllSeen') : t('trackStart');
}
function trackBlock(it, d, entry) {
  const st = seriesState(entry?.progress, d);
  if (!entry?.follow) {
    return `<div class="track"><h3>${t('trackTitle')}</h3><p class="hint">${t('trackHint')}</p><button type="button" data-follow>➕ ${t('follow')}</button></div>`;
  }
  const p = entry.progress || { s: 0, e: 0 };
  const cur = st.seasons.find((x) => x.n === p.s);
  return `<div class="track"><h3>${t('trackTitle')}</h3>
    <p class="track-state">${esc(trackText(st, entry.progress))}</p>
    <div class="row">
      ${st.next && st.nextAired ? `<button type="button" class="primary" data-ep-next>✓ ${esc(t('epSeen')(epCode(st.next)))}</button>` : ''}
      <label class="ep-pick">${t('seenUpTo')}
        <select id="epS" aria-label="${esc(t('season'))}"><option value="0">—</option>${st.seasons.map((x) => `<option value="${x.n}" ${x.n === p.s ? 'selected' : ''}>${esc(t('season'))} ${x.n}</option>`).join('')}</select>
        <select id="epE" aria-label="${esc(t('episode'))}" ${cur ? '' : 'disabled'}>${cur ? Array.from({ length: cur.count }, (_, i) => `<option value="${i + 1}" ${i + 1 === p.e ? 'selected' : ''}>${esc(t('episode'))} ${i + 1}</option>`).join('') : '<option>—</option>'}</select>
      </label>
      <button type="button" class="link" data-unfollow>${t('unfollow')}</button>
    </div></div>`;
}
function bindTrack(dlg, it, d, redraw) {
  const key = store.itemKey(it);
  const focus = (sel) => { const el = $(sel, dlg); el?.focus(); return !!el; };
  $('[data-follow]', dlg)?.addEventListener('click', () => {
    if (!store.getEntry(it)) store.setStatus(it, 'towatch');
    store.patchEntry(key, { follow: true });
    store.setSnap(key, alerts.snapshot(d, api.getRegion()));
    redraw(); focus('[data-ep-next]') || focus('#epS');
  });
  $('[data-unfollow]', dlg)?.addEventListener('click', () => {
    const e = store.getEntry(it);
    store.patchEntry(key, { follow: undefined });
    if (e && e.status === 'towatch') store.setSnap(key, alerts.snapshot(d, api.getRegion()));
    redraw(); focus('[data-follow]');
  });
  const setProgress = (p) => {
    const st = seriesState(p, d);
    store.patchEntry(key, { progress: p, updatedAt: Date.now() });
    // Last episode of a finished series: the series counts as seen.
    if (!st.next && st.ended && store.getEntry(it)?.status !== 'seen') { store.setStatus(it, 'seen'); store.patchEntry(key, { follow: true, progress: p }); }
  };
  $('[data-ep-next]', dlg)?.addEventListener('click', () => {
    const next = nextEpisode(store.getEntry(it)?.progress, seriesState(null, d).seasons);
    if (next) setProgress(next);
    redraw(); focus('[data-ep-next]') || focus('#epS');
  });
  $('#epS', dlg)?.addEventListener('change', (e) => {
    const sN = Number(e.target.value);
    const season = seriesState(null, d).seasons.find((x) => x.n === sN);
    setProgress(sN ? { s: sN, e: season ? season.count : 1 } : { s: 0, e: 0 });
    redraw(); focus('#epE');
  });
  $('#epE', dlg)?.addEventListener('change', (e) => {
    setProgress({ s: Number($('#epS', dlg).value), e: Number(e.target.value) });
    redraw(); focus('#epE');
  });
}

// "Series" tab: followed series, the next episode of each, and the calendar of the coming episodes.
async function viewShows(all) {
  const out = $('#listOut');
  const followed = all.filter((e) => e.media_type === 'tv' && e.follow);
  if (!followed.length) { out.innerHTML = `<p class="hint">${t('showsEmpty')}</p>`; return; }
  if (!api.hasCredential()) { out.innerHTML = ''; return; }
  out.innerHTML = skeleton(t('loading'), Math.min(6, followed.length));
  const rows = [];
  for (let i = 0; i < followed.length; i += 4) {
    rows.push(...await Promise.all(followed.slice(i, i + 4).map((e) => api.details('tv', e.id).then((d) => ({ e, d, st: seriesState(e.progress, d) })).catch(() => null))));
  }
  if (listTab !== 'shows' || !$('#listOut')) return;
  const ok = rows.filter(Boolean).sort((a, b) => (b.st.behind > 0) - (a.st.behind > 0) || (a.st.upcoming?.date || '9').localeCompare(b.st.upcoming?.date || '9'));
  const soon = ok.filter((r) => r.st.upcoming).sort((a, b) => a.st.upcoming.date.localeCompare(b.st.upcoming.date));
  out.innerHTML = `
    <ul class="shows">${ok.map(({ e, st }) => `
      <li>
        <button type="button" class="card show-open" data-type="tv" data-id="${e.id}" title="${esc(e.title)}">${e.poster_path ? `<img loading="lazy" src="${esc(`${api.IMG}w185${e.poster_path}`)}" alt="">` : ''}</button>
        <div><strong>${esc(e.title)}</strong><p class="hint">${esc(trackText(st, e.progress))}</p>
          ${st.next && st.nextAired ? `<button type="button" class="ep-next" data-id="${e.id}">✓ ${esc(t('epSeen')(epCode(st.next)))}</button>` : ''}</div>
      </li>`).join('')}</ul>
    ${soon.length ? `<h3>${t('calendar')}</h3><ul class="calendar">${soon.map(({ e, st }) => `<li><time datetime="${esc(st.upcoming.date)}">${esc(fmtDay(st.upcoming.date))}</time> <strong>${esc(e.title)}</strong> <span class="hint">${esc(epCode(st.upcoming))}</span></li>`).join('')}</ul>` : ''}`;
  out.querySelectorAll('.ep-next').forEach((b) => b.addEventListener('click', () => {
    const r = ok.find((x) => String(x.e.id) === b.dataset.id);
    const p = nextEpisode(store.getEntry(r.e)?.progress, r.st.seasons);
    if (p) store.patchEntry(store.itemKey(r.e), { progress: p, updatedAt: Date.now() });
    viewShows(Object.values(store.getList())).then(() => $(`.ep-next[data-id="${b.dataset.id}"]`)?.focus());
  }));
}

// ---------- A list shared by someone else (#shared/m603.t1399...) ----------
async function viewShared(refs) {
  document.querySelectorAll('header nav a').forEach((a) => a.classList.remove('on'));
  view.innerHTML = `<section class="toolbar"><h2>${esc(t('sharedTitle')(refs.length))}</h2></section><div id="sharedOut">${skeleton(t('loading'), Math.min(refs.length, 12))}</div>`;
  const items = [];
  for (let i = 0; i < refs.length; i += 6) {
    const got = await Promise.all(refs.slice(i, i + 6).map((r) => api.details(r.media_type, r.id)
      .then((d) => ({ ...d, media_type: r.media_type, genre_ids: (d.genres || []).map((g) => g.id) })).catch(() => null)));
    items.push(...got.filter(Boolean));
  }
  const out = $('#sharedOut');
  if (!out) return;
  const add = () => {
    const list = store.getList();
    const missing = items.filter((it) => !list[store.itemKey(it)]);
    out.innerHTML = `<p class="hint">${t('sharedHint')}</p>
      ${missing.length ? `<div class="row"><button type="button" class="primary" id="addAll">＋ ${esc(t('addAll')(missing.length))}</button></div>` : `<p class="hint">✔ ${t('allInLists')}</p>`}
      ${grid(items)}`;
    $('#addAll')?.addEventListener('click', () => {
      missing.forEach((it) => { store.setStatus(it, 'towatch'); store.setSnap(store.itemKey(it), alerts.snapshot(it, api.getRegion())); });
      add(); $('.card', out)?.focus();
    });
  };
  add();
}

// ---------- Person page ----------
async function viewPerson(id) {
  document.querySelectorAll('header nav a').forEach((a) => a.classList.remove('on'));
  view.innerHTML = `<section class="person-head"><div class="sk-face" aria-hidden="true"></div><div><div class="sk-line wide"></div><div class="sk-line"></div></div></section>${skeleton()}`;
  try {
    const p = await api.person(id);
    if (location.hash !== `#person/${id}`) return; // the user navigated away meanwhile
    // Roles (movies and series), without duplicates, best known first.
    const seen = new Map();
    for (const c of [...(p.combined_credits?.cast || []), ...(p.combined_credits?.crew || [])]) {
      if (!['movie', 'tv'].includes(c.media_type)) continue;
      const k = `${c.media_type}:${c.id}`;
      if (!seen.has(k)) seen.set(k, { ...c, _role: c.character || c.job || '' });
    }
    const all = [...seen.values()].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
    const fmt = (d) => { try { return new Intl.DateTimeFormat(intlLang(), { dateStyle: 'long' }).format(new Date(d)); } catch { return d; } };
    const age = (from, to = new Date()) => Math.floor((new Date(to) - new Date(from)) / 31557600000);
    const life = [
      p.birthday ? t('born')(fmt(p.birthday), p.deathday ? null : age(p.birthday), p.place_of_birth) : '',
      p.deathday ? t('died')(fmt(p.deathday), p.birthday ? age(p.birthday, p.deathday) : null) : '',
    ].filter(Boolean).join(' · ');
    const bio = (p.biography || '').trim();
    const short = bio.length > 600 ? `${bio.slice(0, bio.lastIndexOf(' ', 560))}…` : bio;
    view.innerHTML = `
      <button type="button" class="link back" id="personBack">← ${t('back')}</button>
      <section class="person-head">
        ${p.profile_path ? `<img class="face" src="${esc(`${api.IMG}w342${p.profile_path}`)}" alt="">` : `<span class="face noface" aria-hidden="true">${esc((p.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</span>`}
        <div>
          <h2>${esc(p.name)}</h2>
          ${life ? `<p class="hint">${esc(life)}</p>` : ''}
          <div class="row follow-row"><button type="button" id="followPerson" aria-pressed="${!!store.getPeople()[p.id]}" class="${store.getPeople()[p.id] ? 'primary' : ''}">${store.getPeople()[p.id] ? t('following') : t('followPerson')}</button><span class="follow-hint">${t('followHint')}</span></div>
          ${bio ? (short === bio ? `<p class="bio">${esc(bio)}</p>` : `<p class="bio" id="bio">${esc(short)}</p><button type="button" class="link" id="bioMore">${t('readMore')}</button>`) : ''}
        </div>
      </section>
      <h3>${t('filmography')(all.length)}</h3>
      <div id="personOut"></div>`;
    $('#personBack').addEventListener('click', () => { if (history.length > 1) history.back(); else { location.hash = '#mood'; } });
    $('#followPerson').addEventListener('click', (e) => {
      const on = !store.getPeople()[p.id];
      store.followPerson(p, on);
      e.target.textContent = on ? t('following') : t('followPerson');
      e.target.classList.toggle('primary', on); e.target.setAttribute('aria-pressed', on);
      renderAlerts();
    });
    $('#bioMore')?.addEventListener('click', (e) => { $('#bio').textContent = bio; e.target.remove(); });
    let k = 0;
    const page = (n) => all.slice(n * 30, n * 30 + 30);
    pagedGrid($('#personOut'), page(0), async () => page(++k), (it) => ({ why: it._role ? t('as')(it._role) : '' }));
  } catch (e) { view.innerHTML = errorBox(e); }
}

function refreshBadges() { if ((location.hash || '#mood') === '#lists') viewLists(); else drawHomeList(); renderAlerts(); }

// ---------- "To watch" alerts ----------
const alertText = (a) => (a.kind === 'person' ? t('alertPerson')(a.name, a.title) : a.kind === 'season' ? t('alertSeason')(a.title, a.n)
  : a.kind === 'episode' ? t('alertEpisode')(a.title, epCode(a))
    : t('alertPlatform')(a.title, a.names.join(', ')));
// Banner at the top of the Mood and My lists pages.
function renderAlerts() {
  const box = $('#alerts');
  if (!box) return;
  const here = ['', '#mood', '#lists'].includes(location.hash);
  const list = here && api.hasCredential() ? store.getAlerts() : [];
  box.hidden = !list.length;
  if (!list.length) { box.innerHTML = ''; return; }
  const text = alertText;
  box.innerHTML = `
    <div class="alerts-head"><h2>${t('alertsTitle')}</h2><button type="button" class="linkish" data-clear>${t('alertsClear')}</button></div>
    <ul>${list.map((a) => `
      <li><button type="button" class="alert-open" data-type="${esc(a.media_type)}" data-id="${esc(a.id)}" data-key="${esc(a.key)}">
        ${a.poster_path ? `<img src="${esc(`${api.IMG}w92${a.poster_path}`)}" alt="">` : ''}<span>${esc(text(a))}</span></button>
        <button type="button" class="alert-x" data-key="${esc(a.key)}" aria-label="${esc(t('alertHide')(a.title))}">✕</button></li>`).join('')}</ul>`;
}
$('#alerts')?.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.matches('[data-clear]')) store.clearAlerts();
  else if (b.matches('.alert-x')) store.dismissAlert(b.dataset.key);
  else if (b.matches('.alert-open')) { store.dismissAlert(b.dataset.key); openDetail(b.dataset.type, b.dataset.id); }
  renderAlerts();
});

// Checks the "to watch" titles (at most once a day per title, 4 at a time).
let checking = false;
async function checkAlerts() {
  if (checking || !api.hasCredential()) return;
  checking = true;
  try {
    const region = api.getRegion();
    const mine = store.getProviders(region);
    const snaps = store.getSnaps();
    const list = store.getList();
    const keys = alerts.due(list, snaps);
    const found = [];
    for (let i = 0; i < keys.length; i += 4) {
      await Promise.all(keys.slice(i, i + 4).map(async (k) => {
        const [type, id] = k.split(':');
        try {
          const cur = alerts.snapshot(await api.details(type, id), region);
          alerts.compare(snaps[k], cur, mine, !!list[k].follow).forEach((a) => found.push({ ...a, key: k, id: Number(id), media_type: type, title: list[k].title, poster_path: list[k].poster_path }));
          store.setSnap(k, cur);
        } catch { /* offline or title removed: try again later */ }
      }));
    }
    // New releases of followed people, each person at most once a day.
    const people = Object.values(store.getPeople()).filter((p) => Date.now() - p.checked > 20 * 3600e3).slice(0, 20);
    for (const p of people) {
      try {
        const works = newReleases((await api.person(p.id)).combined_credits, p);
        works.forEach((w) => found.push({ kind: 'person', person: p.id, name: p.name, key: `person:${p.id}:${w.media_type}:${w.id}`, id: w.id, media_type: w.media_type, title: w.title || w.name, poster_path: w.poster_path }));
        store.markPerson(p.id, works.map((w) => `${w.media_type}:${w.id}`));
      } catch { /* offline: try again later */ }
    }
    store.addAlerts(found);
    // Also on the phone, through the ntfy app, when notifications are on.
    const topic = store.getPush();
    if (topic && found.length) {
      push.notify(topic, { title: t('alertsTitle').replace(/^\W+/u, ''), message: found.map(alertText).join('\n'), click: /^https:/.test(location.href) ? location.origin + location.pathname : '', tags: ['bell'] }).catch(() => {});
    }
  } finally { checking = false; }
  renderAlerts();
}

// ---------- Navigation ----------
const ROUTES = { '#mood': viewMood, '#trending': viewTrending, '#genres': viewGenres, '#lists': viewLists, '#settings': viewSettings, '#party': () => viewPartyHost() };
// Addresses from before v0.16 (French route names), kept so that bookmarks and installed apps still work.
const LEGACY_ROUTES = { '#envie': '#mood', '#tendances': '#trending', '#listes': '#lists', '#reglages': '#settings' };
// Clickjacking guard: GitHub Pages cannot send frame-ancestors / X-Frame-Options headers (and CSP
// frame-ancestors is ignored in a <meta> tag), so refuse to run inside another site's frame.
const framed = typeof window !== 'undefined' && window.top !== window.self;
function route() {
  if (framed) {
    document.querySelector('header nav')?.remove();
    view.innerHTML = `<section class="panel"><h2><a href="${esc(location.href.split('#')[0])}" target="_blank" rel="noopener">${esc(t('appName'))} ↗</a></h2></section>`;
    return;
  }
  const renamed = LEGACY_ROUTES[location.hash] || location.hash.replace(/^#personne\//, '#person/');
  if (renamed !== location.hash) history.replaceState(null, '', renamed);
  stopListen?.(); stopListen = null;
  partyStop?.(); partyStop = null;
  const guest = party.parseParty(location.hash);
  if (guest) { viewPartyGuest(guest); window.scrollTo(0, 0); return; }
  const p = pair.parsePair(location.hash);
  renderAlerts();
  if (p) { viewPair(p); window.scrollTo(0, 0); return; }
  // Shared links: a title opens over the Mood page; a list gets its own page.
  const one = parseTitle(location.hash);
  if (one) { pendingTitle = one; history.replaceState(null, '', `${location.pathname}#mood`); }
  const shared = parseList(location.hash);
  if (shared && api.hasCredential()) { viewShared(shared); window.scrollTo(0, 0); return; }
  const person = /^#person\/(\d+)$/.exec(location.hash);
  if (person && api.hasCredential()) { viewPerson(person[1]); window.scrollTo(0, 0); return; }
  const h = ROUTES[location.hash] ? location.hash : '#mood';
  document.querySelectorAll('header nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === (h === '#genres' ? '#trending' : h)));
  if (!api.hasCredential() && h !== '#lists') return needKey();
  ROUTES[h]();
  window.scrollTo(0, 0);
  if (pendingTitle && api.hasCredential()) { const { type, id } = pendingTitle; pendingTitle = null; openDetail(type, id); }
}
let pendingTitle = null;

view.addEventListener('click', (e) => {
  const c = e.target.closest('.card');
  if (c) openDetail(c.dataset.type, c.dataset.id);
});
$('#detail').addEventListener('click', (e) => { if (e.target.id === 'detail') e.target.close(); });
window.addEventListener('hashchange', route);
// "Mood" tapped while already on the page: clear the search and go back to the evening's picks.
$('header nav a[href="#mood"]')?.addEventListener('click', () => {
  if (!['', '#mood'].includes(location.hash)) return;
  lastQuery = ''; lastTitle = ''; route();
});

applyTheme();
setTv(resolveTv(store.getDisplay(), location.search));
applyLocale();
api.setCredential(store.getKey());
route();
// Alerts: at startup, then whenever the app comes back to the foreground (titles checked today are skipped).
setTimeout(checkAlerts, 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkAlerts(); });
// A screen left on (often the TV) checks again every 3 hours, so phone notifications keep coming.
setInterval(checkAlerts, 3 * 3600e3);

if ('serviceWorker' in navigator) {
  // When a new version is published, reload once to show it right away.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
