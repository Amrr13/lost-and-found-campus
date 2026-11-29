import { buildings, categories, starterItems } from './data.js';
import { icons } from './icons.js';
import { smartMatches } from './report-matching.js';
import { analyzePhoto, comparePhotoAnalyses } from './photo-analysis.js';
import { bindRadar, paintRadarFixture, renderRadar } from './radar.js';
import { bindFlows, renderFlows } from './flows.js';
import { bindCommunity, renderCommunity } from './community.js';

const root = document.querySelector('#app');
const storageKey = 'nmu-lost-found-campus-v1';
const sessionKey = 'nmu-lost-found-campus-session';
const captureRoute = /^\/figma-sheet\/?$/.test(location.pathname);
const demoEmail = 'Amr223101258@Nmu.edu.eg';
const primaryScreens = new Set(['home', 'map', 'post', 'leaderboard', 'profile']);
const screenNames = new Set(['auth', ...primaryScreens, 'detail', 'chat', 'alerts', 'success']);
const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
const clean = (value) => String(value ?? '').trim();

function storageRecord(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

const stored = captureRoute ? {} : storageRecord(storageKey);
const existingSession = captureRoute ? null : storageRecord(sessionKey).user;
const legacySession = stored.user;
const defaults = {
  user: null,
  items: structuredClone(starterItems),
  points: 450,
  returned: 6,
  messages: {},
  verified: {},
  claimed: {},
  completed: {},
  acceptedMatches: {},
  gear: [{ id: 'bag-01', name: 'Everyday Backpack', category: 'Bags' }],
  dismissed: [],
  redeemed: [],
  activity: [],
  alertsRead: false,
  profiles: {},
};
const viewDefaults = {
  screen: 'auth',
  activeTab: 'home',
  authMode: 'login',
  authEmail: demoEmail,
  postMode: 'lost',
  feedStatus: 'all',
  feedQuery: '',
  feedCategory: '',
  feedBuilding: '',
  leaderboardTab: 'heroes',
  alertsTab: 'matches',
};
let state = { ...structuredClone(defaults), ...stored, ...viewDefaults, user: existingSession || legacySession || null };
if (state.user && (typeof state.user.email !== 'string' || !academicDetails(state.user.email) || typeof state.user.name !== 'string')) state.user = null;

function save() {
  const fields = Object.keys(defaults).filter((field) => field !== 'user');
  try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(fields.map((field) => [field, state[field]])))); }
  catch { toast('This browser could not save your session. Changes still work in this tab.'); }
}

function saveSession(user) {
  state.user = user;
  try {
    if (user) localStorage.setItem(sessionKey, JSON.stringify({ user }));
    else localStorage.removeItem(sessionKey);
  } catch { toast('This browser could not update the saved sign-in.'); }
  save();
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name] ?? icons['circle-help']}</svg>`;
}

function qr(value) {
  if (typeof window.qrcode !== 'function') return '';
  const code = window.qrcode(0, 'M');
  const data = new TextEncoder().encode(String(value));
  code.addData(Array.from(data, (character) => String.fromCharCode(character)).join(''));
  code.make();
  return code.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: 'Scannable QR code' });
}

const item = (id) => state.items.find((record) => record.id === id);
const isClosed = (record) => Boolean(state.completed[record.id]);
const matchesFor = (view) => smartMatches(view, { comparePhotos: comparePhotoAnalyses });
const analyzedImages = new Map();

function refreshMatchViews() {
  if (state.screen !== 'home' && state.screen !== 'alerts') return;
  const active = root.contains(document.activeElement) ? document.activeElement : null;
  render();
  if (active?.id) document.getElementById(active.id)?.focus({ preventScroll: true });
}

function updatePhotoAnalysis(record, descriptor) {
  if (!state.items.includes(record)) return;
  record.photoAnalysis = descriptor;
  save();
  refreshMatchViews();
}

async function refreshPhotoAnalysis() {
  const reports = state.items.filter((record) => record.image && !record.photoAnalysis && !isClosed(record));
  if (!state.items.some((record) => record.authorEmail && record.image && !isClosed(record))) return;
  const signatures = await Promise.all(reports.map(async (record) => {
    if (!analyzedImages.has(record.image)) {
      analyzedImages.set(record.image, analyzePhoto(record.image, { useModel: !record.own && !!record.authorEmail }).catch(() => null));
    }
    return { record, descriptor: await analyzedImages.get(record.image) };
  }));
  let updated = false;
  for (const { record, descriptor } of signatures) {
    if (!descriptor || record.photoAnalysis || !state.items.includes(record)) continue;
    record.photoAnalysis = descriptor;
    if (record.authorEmail) {
      // Earlier uploads stored filename guesses in these fields.
      record.color = '';
      record.brand = '';
      record.vision = { ...record.vision, color: descriptor.dominantColor };
    }
    updated = true;
  }
  if (updated) {
    save();
    refreshMatchViews();
  }
}
const badge = (status) => `<span class="status-badge ${status === 'found' ? 'is-found' : status === 'returned' ? 'is-returned' : 'is-lost'}"><span aria-hidden="true"></span>${status === 'found' ? 'FOUND' : status === 'returned' ? 'RETURNED' : 'LOST'}</span>`;
const brandMark = `<svg class="brand-mark" aria-hidden="true" width="40" height="40" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="17" fill="#4F46E5"/>
  <path d="M32 11 49 18v13c0 11-7.5 17-17 22-9.5-5-17-11-17-22V18l17-7Z" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M37.8 28.5c0 4-5.8 8.2-5.8 8.2s-5.8-4.2-5.8-8.2a5.8 5.8 0 1 1 11.6 0Z" stroke="white" stroke-width="2.3" stroke-linejoin="round"/>
  <circle cx="32" cy="28.5" r="1.7" fill="white"/>
  <path d="M27 41h10" stroke="white" stroke-width="2.3" stroke-linecap="round"/>
</svg>`;

let toastTimeout;
function toast(message) {
  const region = document.querySelector('#toast-region');
  region.innerHTML = `<div class="toast">${icon('circle-check',20)}<span>${esc(message)}</span></div>`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { region.innerHTML = ''; }, 3800);
}

function activity(entry) {
  state.activity.unshift({ ...entry, timestamp: Date.now() });
  state.alertsRead = false;
}

function readRoute() {
  const [requested, id] = location.hash.slice(1).split('/');
  const screen = requested === 'item' ? 'detail' : requested;
  let itemId = '';
  try { itemId = id ? decodeURIComponent(id) : ''; } catch { /* Ignore malformed shared links. */ }
  return { screen: screenNames.has(screen) ? screen : 'home', itemId };
}

function routeHref(screen, id) {
  return `#${screen}${['detail', 'chat'].includes(screen) && id ? `/${encodeURIComponent(id)}` : ''}`;
}

const routeFields = ['itemId','postMode','prefillItemId','gearDraft','mapItemId','successType','successItemId','successPreview','alertsTab','leaderboardTab'];
let renderedAddress;
function enter(screen, patch, activeTab, focus) {
  if (screen !== state.screen) {
    for (const name of ['itemId','prefillItemId','gearDraft','mapItemId','successType','successItemId','successPreview']) delete state[name];
    if (screen === 'post') state.postMode = 'lost';
  }
  Object.assign(state, patch, { screen, activeTab });
  renderedAddress = location.href;
  render();
  if (focus) {
    window.scrollTo(0, 0);
    root.querySelector('main')?.focus({ preventScroll: true });
  }
}

function go(screen, patch = {}, options = {}) {
  if (!screenNames.has(screen) || captureRoute) return;
  if (!state.user && screen !== 'auth') {
    state.pendingRoute = { screen, itemId: patch.itemId };
    screen = 'auth';
    patch = {};
  }
  const activeTab = primaryScreens.has(screen) ? screen : state.activeTab;
  const routePatch = Object.fromEntries(routeFields.filter((field) => field in patch).map((field) => [field, patch[field]]));
  const href = routeHref(screen, routePatch.itemId);
  const currentIndex = history.state?.campus?.index || 0;
  const replace = options.replace || location.hash === href;
  const index = options.reset ? 0 : currentIndex + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ campus: { index, screen, patch: routePatch, activeTab } }, '', href);
  enter(screen, routePatch, activeTab, options.focus !== false);
}

function back() {
  if (history.state?.campus?.index > 0) history.back();
  else go(state.activeTab === state.screen ? 'home' : state.activeTab, {}, { replace: true });
}

function actions() {
  const unread = !state.alertsRead;
  return `<div class="header-actions">
    <a class="icon-btn header-action" href="${routeHref('chat', 'airpods')}" data-route="chat" data-id="airpods" aria-label="Messages">${icon('message-circle', 21)}</a>
    <a class="icon-btn header-action" href="${routeHref('alerts')}" data-route="alerts" aria-label="Notifications${unread ? ', unread' : ''}">${icon('bell', 21)}${unread ? '<span class="unread-dot" aria-hidden="true"></span>' : ''}</a>
  </div>`;
}

function header(title, subtitle = '') {
  const radar = state.screen === 'map';
  return `<header class="screen-heading"><div class="screen-heading-text">${radar ? '' : `<button type="button" class="icon-btn screen-back" data-back aria-label="Go back">${icon('chevron-left', 21)}</button>`}<div><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div></div>${radar ? `<div class="mobile-actions">${actions()}</div>` : ''}</header>`;
}

function masthead() {
  return `<header class="masthead"><div class="masthead-inner">
    <a class="brand-lockup" data-route="home" href="${routeHref('home')}" aria-label="Lost and Found Campus home">${brandMark}<span><strong>Lost &amp; Found<span class="brand-period">.</span></strong><small>NMU CAMPUS</small></span></a>
    <div class="masthead-right"><span class="campus-label">${icon('graduation-cap',16)}<span>New Mansoura University</span></span>${actions()}<a class="avatar avatar-main" href="${routeHref('profile')}" data-route="profile" aria-label="Open profile">${esc(initials(state.user?.name))}</a></div>
  </div></header>`;
}

function nav() {
  const tabs = [ ['home', 'house', 'Home'], ['map', 'map', 'Map Radar'], ['post', 'plus', 'Post'], ['leaderboard', 'trophy', 'Leaderboard'], ['profile', 'user-round', 'Profile'] ];
  return `<nav class="app-nav" aria-label="Main navigation">${tabs.map(([screen, symbol, title]) => {
    const active = screen === state.screen || !primaryScreens.has(state.screen) && screen === state.activeTab;
    return `<a href="${routeHref(screen)}" data-route="${screen}" class="nav-tab${active ? ' active' : ''}${screen === 'post' ? ' nav-post' : ''}" ${active ? 'aria-current="page"' : ''}><span class="nav-icon">${icon(symbol, screen === 'post' ? 26 : 21)}</span><span>${title}</span></a>`;
  }).join('')}</nav>`;
}

function itemCard(record) {
  const status = isClosed(record) ? 'returned' : record.status;
  const name = (record.poster || 'NMU Student').split(' ')[0];
  const art = record.image ? `<img src="${esc(record.image)}" alt="" loading="lazy" decoding="async">` : `<div class="item-placeholder">${icon(categories.find((category) => category.name === record.category)?.icon || 'package', 34)}</div>`;
  return `<article class="item-card"><button type="button" class="item-select" data-route="detail" data-id="${esc(record.id)}" aria-label="View ${esc(record.title)}">
    <div class="item-art">${art}<div class="item-overlay">${badge(status)}<span class="item-time">${esc(record.time || 'Just now')}</span></div></div>
    <div class="item-copy"><div class="item-title-row"><h3>${esc(record.title)}</h3><span class="item-chevron">${icon('chevron-right',17)}</span></div>
    <p class="item-location">${icon('map-pin',15)} ${esc(record.building)}</p>
    ${record.desk ? `<span class="desk-pill">${icon('shield-check',14)} At ${esc(record.desk)}</span>` : ''}
    <div class="item-poster"><span class="avatar avatar-mini">${esc(initials(record.poster))}</span><span>Posted by <b>${esc(name)}</b>${record.faculty ? ` <span class="mid-dot">·</span> ${esc(record.faculty)}` : ''}</span>${icon('badge-check', 15)}</div></div>
  </button></article>`;
}

function filteredItems() {
  const search = clean(state.feedQuery).toLowerCase().split(/\s+/).filter(Boolean);
  return state.items.filter((record) => {
    const haystack = [record.title, record.building, record.location, record.category, record.color, record.vision?.color, record.brand, record.description].join(' ').toLowerCase();
    return (!state.feedCategory || record.category === state.feedCategory)
      && (!state.feedBuilding || record.building === state.feedBuilding)
      && (state.feedStatus === 'all' || (!isClosed(record) && record.status === state.feedStatus))
      && search.every((part) => haystack.includes(part));
  });
}

function feedGrid() {
  const filtered = filteredItems();
  if (!filtered.length) return `<div class="feed-empty"><span class="empty-symbol">${icon('search-x',29)}</span><h3>No matching items</h3><p>Try a different keyword or clear your filters.</p><button class="btn btn-secondary" type="button" data-feed-clear>Clear filters</button></div>`;
  return filtered.map(itemCard).join('');
}

function home() {
  const found = 28 + state.items.filter((record) => record.status === 'found' && !isClosed(record)).length - starterItems.filter((record) => record.status === 'found').length;
  const lost = 14 + state.items.filter((record) => record.status === 'lost' && !isClosed(record)).length - starterItems.filter((record) => record.status === 'lost').length;
  const match = matchesFor(state)[0];
  const matchedReport = item(match?.found);
  const matchArt = matchedReport?.image
    ? `<img src="${esc(matchedReport.image)}" alt="">`
    : icon('sparkles', 88);
  const statuses = [['all', 'All items'], ['lost', `Lost (${lost})`], ['found', `Found (${found})`]];
  return `<section class="home-heading"><div><div class="campus-eyebrow"><span></span> YOUR CAMPUS COMMUNITY</div><h1>Welcome back, ${esc(state.user.first)} <span class="wave">👋</span></h1><p><span class="verified-inline">${icon('badge-check',16)} Verified student</span><span class="home-heading-dot">·</span> New Mansoura University</p></div><div class="home-heading-actions"><div class="mobile-actions">${actions()}</div><button class="karma-pill" type="button" data-route="leaderboard">${icon('zap',18)} <strong>${state.points.toLocaleString()} Pts</strong></button></div></section>
  <section class="match-hero"><div class="match-hero-image" aria-hidden="true">${matchArt}</div><div class="match-hero-content"><span class="match-eyebrow">${icon('sparkles',16)} ${match?.isExample ? 'Example match' : 'Smart matching'}</span><h2>${match ? `${match.score}% match similarity` : 'Keep your search going'}</h2><p>${matchedReport ? `<strong>${esc(matchedReport.title)}</strong> was reported at ${esc(matchedReport.building)}. Compare it with your lost report.` : 'Add a clear photo or a distinctive detail to your lost report. We’ll suggest similar found items here.'}</p><button type="button" class="btn match-button" data-route="alerts" data-alert-view="matches">${match ? 'View Match' : 'View Smart Matches'}</button></div></section>
  <div class="home-layout"><section class="feed-section" aria-labelledby="feed-title"><div class="feed-heading"><div><h2 id="feed-title">Campus feed</h2><p>Browse lost and found reports from verified students.</p></div><button class="btn btn-secondary map-view-button" type="button" data-route="map">${icon('map',19)} <span>Map View</span></button></div>
  <div class="feed-filters"><div class="filter-top"><label class="search-wrap">${icon('search',20)}<span class="sr-only">Search campus items</span><input id="feed-search" type="search" placeholder="Search by item, color, or campus building..." value="${esc(state.feedQuery)}" autocomplete="off"></label><label class="building-wrap">${icon('sliders-horizontal',18)}<span class="sr-only">Filter by campus building</span><select id="feed-building"><option value="">All buildings</option>${buildings.map((building) => `<option ${state.feedBuilding === building ? 'selected' : ''} value="${esc(building)}">${esc(building)}</option>`).join('')}</select>${icon('chevron-down',15)}</label></div>
  <div class="filter-status" aria-label="Item status">${statuses.map(([id, name]) => `<button class="filter-pill ${id} ${state.feedStatus === id ? 'selected' : ''}" data-feed-status="${id}" aria-pressed="${state.feedStatus === id}" type="button">${id === 'all' ? icon('layout-grid',15) : '<span class="filter-dot" aria-hidden="true"></span>'}${name}</button>`).join('')}</div>
  <div class="category-track" aria-label="Item categories">${categories.map((category) => `<button class="filter-pill category-pill ${state.feedCategory === category.name ? 'selected' : ''}" type="button" data-feed-category="${esc(category.name)}" aria-pressed="${state.feedCategory === category.name}">${icon(category.icon,16)}${esc(category.name)}</button>`).join('')}</div></div>
  <div class="feed-summary"><strong id="feed-count" role="status">${filteredItems().length} reports</strong><span>${icon('clock-3', 14)} Most recent</span></div><div class="feed-grid" id="feed-grid">${feedGrid()}</div></section>
  <aside class="home-aside" aria-label="Campus at a glance"><section class="panel side-card side-guide"><div class="side-icon">${icon('shield-check',23)}</div><h2>Pick up safely</h2><p>Meet in a public campus spot or collect your item from a staffed security desk.</p><div class="side-line">${icon('map-pin',17)} <span>Gate 2 Security</span><span class="open-note"><i></i> Open</span></div><button data-route="map" data-map-item="id-card" type="button" class="btn btn-quiet">Find a security desk ${icon('chevron-right',16)}</button></section>
  <section class="panel side-card side-karma"><div class="side-icon">${icon('trophy',23)}</div><h2>Campus heroes</h2><p>Earn Karma by helping students get their belongings back.</p><div class="side-line"><span class="avatar avatar-mini avatar-main">${esc(initials(state.user.name))}</span><span>Your balance</span><strong>${state.points.toLocaleString()} pts</strong></div><button data-route="leaderboard" type="button" class="btn btn-quiet">Explore rewards ${icon('chevron-right',16)}</button></section></aside></div>`;
}

function refreshFeed() {
  const grid = root.querySelector('#feed-grid');
  if (!grid) return;
  grid.innerHTML = feedGrid();
  const count = filteredItems().length;
  root.querySelector('#feed-count').textContent = `${count} ${count === 1 ? 'report' : 'reports'}`;
  root.querySelectorAll('[data-feed-status]').forEach((button) => {
    const active = button.dataset.feedStatus === state.feedStatus;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
  root.querySelectorAll('[data-feed-category]').forEach((button) => {
    const active = button.dataset.feedCategory === state.feedCategory;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function academicDetails(email) {
  const parts = clean(email).match(/^([a-z0-9][a-z0-9.!#$%&'*+/=?^_`{|}~-]*)@((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+)edu\.eg$/i);
  if (!parts || parts[1].includes('..') || parts[1].endsWith('.')) return null;
  const local = parts[1];
  const domain = parts[2].split('.').filter(Boolean).at(-1).toUpperCase();
  const id = local.match(/\d{4,}(?=\D*$)/)?.[0] || '';
  const first = local.match(/[a-z]+/i)?.[0] || 'Student';
  return { first: first[0].toUpperCase() + first.slice(1), id, domain };
}

function emailFeedback(email, required = false) {
  const details = academicDetails(email);
  if (details) return `<span class="verification-pill">${icon('circle-check',16)} Verified ${esc(details.domain)} Student${details.id ? ` <span aria-hidden="true">•</span> ID: ${esc(details.id)}` : ''}</span>`;
  if (required || clean(email).includes('@') && /\.[a-z]{2,}$/i.test(email)) return `<span class="auth-error">${icon('circle-alert',17)} Access restricted to verified university academic emails only.</span>`;
  return '<span class="auth-hint">Use your university email ending in .edu.eg.</span>';
}

function auth() {
  const signup = state.authMode === 'signup';
  return `<div class="auth-wrap">
    <main class="auth-main" id="main-content" tabindex="-1">
      <section class="auth-visual" aria-label="New Mansoura University community">
        <div class="auth-brand">${brandMark}<div><strong>Lost &amp; Found<span>.</span></strong><small>NMU CAMPUS</small></div></div>
        <div class="auth-story"><span class="auth-campus-tag">${icon('graduation-cap',17)} New Mansoura University</span><h1>Lost on campus?<br>Find it together<span>.</span></h1><p>Report, match, and recover your belongings with the students who share your campus.</p></div>
        <div class="auth-art" aria-hidden="true"><img src="assets/campus.webp" alt="" fetchpriority="high"></div>
        <div class="auth-trust"><span>${icon('shield-check',17)} Verified students</span><span>${icon('hand-heart',17)} Safe handovers</span></div>
      </section>
      <section class="auth-entry" aria-labelledby="auth-heading">
        <div class="auth-form-card">
          <div class="auth-mark">${icon('shield-check',28)}</div>
          <h2 id="auth-heading">${signup ? 'Join your campus' : 'Welcome back'}</h2>
          <p class="auth-subtitle">${signup ? 'Create your student profile with your academic email.' : 'Log in with your academic email to enter the NMU campus feed.'}</p>
          <div class="auth-toggle ${signup ? 'signup' : ''}" aria-label="Account action"><span class="auth-slide" aria-hidden="true"></span><button type="button" data-auth="login" aria-pressed="${!signup}">Log In</button><button type="button" data-auth="signup" aria-pressed="${signup}">Sign Up</button></div>
          <form id="auth-form" novalidate>
            ${signup ? `<label class="auth-label" for="auth-name">Full name</label><div class="auth-field">${icon('user-round',19)}<input id="auth-name" name="name" autocomplete="name" placeholder="Amr Mohamed Taher" value="${esc(state.authName || '')}" required></div>` : ''}
            <label class="auth-label" for="auth-email">Academic email</label><div class="auth-field">${icon('mail',19)}<input id="auth-email" name="email" type="email" inputmode="email" placeholder="${demoEmail}" value="${esc(state.authEmail)}" aria-describedby="email-feedback" autocomplete="email" required></div>
            <div id="email-feedback" class="email-feedback" aria-live="polite">${emailFeedback(state.authEmail, state.authError)}</div>
            ${signup ? `<label class="auth-label" for="auth-faculty">Faculty</label><div class="auth-field auth-select">${icon('graduation-cap',19)}<select id="auth-faculty" name="faculty"><option>CS &amp; AI</option><option>Engineering</option><option>Business</option><option>Other</option></select>${icon('chevron-down',16)}</div>` : ''}
            <button type="submit" class="btn btn-primary auth-submit">Continue to Campus Feed ${icon('chevron-right',19)}</button>
          </form>
          <div class="auth-demo">${icon('info',16)} Prototype access with university email format validation.</div>
        </div>
      </section>
    </main>
    <footer class="auth-footer"><span>Lost and Found Campus <span aria-hidden="true">·</span> NMU</span><span>Made for the campus community</span></footer>
  </div>`;
}

function takeGearRoute() {
  const params = new URLSearchParams(location.search);
  if (!params.has('gear')) return false;
  const title = clean(params.get('item')).slice(0, 72);
  const category = clean(params.get('category'));
  const url = new URL(location.href);
  ['gear', 'item', 'category'].forEach((key) => url.searchParams.delete(key));
  history.replaceState(null, '', url);
  go('post', { postMode: 'found', prefillItemId: undefined, gearDraft: { title, category } });
  toast('Gear tag scanned. Add details to report the item.');
  return true;
}

const flows = new Set(['detail','post','chat','success']);
const community = new Set(['leaderboard','alerts','profile']);
function contextFor(view = state) {
  return { root, state: view, go, render, save, signOut, toast, icon, esc, qr, itemCard, badge, item, header, back, activity, buildings, categories, refreshPhotoAnalysis, updatePhotoAnalysis, matches: () => matchesFor(view) };
}

function shell(content) {
  return `${masthead()}<main class="app-main screen-${state.screen}" id="main-content" tabindex="-1">${content}</main>${nav()}`;
}

function screenMarkup(context) {
  if (state.screen === 'auth' || !state.user) return auth();
  if (state.screen === 'home') return shell(home());
  if (state.screen === 'map') return shell(renderRadar(context));
  if (flows.has(state.screen)) return shell(renderFlows(context));
  return shell(renderCommunity(context));
}

function render() {
  const context = contextFor();
  root.innerHTML = screenMarkup(context);
  if (state.screen === 'map') bindRadar(context);
  else if (flows.has(state.screen)) bindFlows(context);
  else if (community.has(state.screen)) bindCommunity(context);
}

function signOut() {
  saveSession(null);
  delete state.pendingRoute;
  Object.assign(state, viewDefaults);
  delete state.authName;
  go('auth', {}, { replace: true, reset: true });
}

document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  document.querySelector('#main-content').focus();
});

root.addEventListener('click', (event) => {
  const route = event.target.closest('[data-route]');
  if (route) {
    if (route.tagName === 'A') {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
      event.preventDefault();
    }
    const screen = route.dataset.route;
    const patch = route.dataset.id ? { itemId: route.dataset.id } : {};
    if (screen === 'alerts') {
      state.alertsRead = true;
      patch.alertsTab = route.dataset.alertView || state.alertsTab;
      save();
    }
    if (route.dataset.mapItem) patch.mapItemId = route.dataset.mapItem;
    if (screen !== state.screen || Object.keys(patch).length) go(screen, patch);
    return;
  }
  if (event.target.closest('[data-back]')) { back(); return; }
  const authMode = event.target.closest('[data-auth]');
  if (authMode) { state.authMode = authMode.dataset.auth; render(); root.querySelector(`[data-auth="${state.authMode}"]`)?.focus(); return; }
  const status = event.target.closest('[data-feed-status]');
  const category = event.target.closest('[data-feed-category]');
  if (status) state.feedStatus = status.dataset.feedStatus;
  else if (category) state.feedCategory = state.feedCategory === category.dataset.feedCategory ? '' : category.dataset.feedCategory;
  else if (event.target.closest('[data-feed-clear]')) {
    Object.assign(state, { feedQuery: '', feedCategory: '', feedBuilding: '', feedStatus: 'all' });
    root.querySelector('#feed-search').value = '';
    root.querySelector('#feed-building').value = '';
    root.querySelector('#feed-search').focus();
  } else return;
  refreshFeed();
});

root.addEventListener('input', (event) => {
  if (event.target.id === 'auth-email') {
    state.authEmail = event.target.value;
    event.target.removeAttribute('aria-invalid');
    root.querySelector('#email-feedback').innerHTML = emailFeedback(state.authEmail);
  } else if (event.target.id === 'auth-name') {
    state.authName = event.target.value;
    event.target.setCustomValidity('');
  } else if (event.target.id === 'feed-search') {
    state.feedQuery = event.target.value;
    refreshFeed();
  }
});

root.addEventListener('change', (event) => {
  if (event.target.id !== 'feed-building') return;
  state.feedBuilding = event.target.value;
  refreshFeed();
});

root.addEventListener('submit', (event) => {
  if (event.target.id !== 'auth-form') return;
  event.preventDefault();
  const form = event.target;
  const email = clean(form.elements.email.value);
  const details = academicDetails(email);
  if (!details) {
    form.elements.email.setAttribute('aria-invalid','true');
    root.querySelector('#email-feedback').innerHTML = emailFeedback(email, true);
    form.elements.email.focus();
    return;
  }
  if (form.elements.name && !clean(form.elements.name.value)) { form.elements.name.setCustomValidity('Enter your full name.'); form.elements.name.reportValidity(); return; }
  const key = email.toLowerCase();
  const previousProfile = (state.profiles ||= {})[key];
  const name = clean(form.elements.name?.value) || previousProfile?.name || (key === demoEmail.toLowerCase() ? 'Amr Mohamed Taher' : details.first);
  const faculty = form.elements.faculty?.value || previousProfile?.faculty || (details.domain === 'NMU' ? 'CS & AI' : 'Student');
  const user = { first: name.split(/\s+/)[0], name, email, id: details.id, university: details.domain, faculty };
  state.profiles[key] = user;
  saveSession(user);
  const next = state.pendingRoute;
  delete state.pendingRoute;
  if (!takeGearRoute()) go(next?.screen || 'home', next?.itemId ? { itemId: next.itemId } : {}, { replace: true, reset: true });
  void refreshPhotoAnalysis();
});

function syncLocation(initial = false) {
  if (captureRoute || (!initial && renderedAddress === location.href)) return;
  const route = readRoute();
  if (!state.user) {
    if (initial && location.hash && !['auth','success'].includes(route.screen)) state.pendingRoute = route;
    go('auth', {}, { replace: true, reset: true, focus: !initial });
    return;
  }
  if (takeGearRoute()) return;
  const ownHistory = history.state?.campus;
  const memory = ownHistory?.screen === route.screen ? ownHistory : {};
  if (route.screen === 'auth' || (route.screen === 'success' && !memory.patch?.successType)) {
    go('home', {}, { replace: true, focus: !initial });
    return;
  }
  const activeTab = primaryScreens.has(route.screen) ? route.screen : memory.activeTab || state.activeTab;
  const patch = { ...memory.patch, itemId: route.itemId || undefined };
  if (!memory.screen) {
    history.replaceState({ campus: { screen: route.screen, patch, activeTab, index: ownHistory?.index ?? 0 } }, '', routeHref(route.screen, route.itemId));
  }
  enter(route.screen, patch, activeTab, !initial);
  if (initial) void refreshPhotoAnalysis();
}

window.addEventListener('popstate', () => syncLocation());
window.addEventListener('hashchange', () => syncLocation());
window.addEventListener('storage', (event) => {
  if (captureRoute || !state.user || (event.key !== sessionKey && event.key !== null)) return;
  const active = storageRecord(sessionKey).user;
  if (active?.email?.toLowerCase() !== state.user.email.toLowerCase()) {
    state.user = null;
    delete state.pendingRoute;
    go('auth', {}, { replace: true, reset: true });
  }
});

function fixture(name, patch, paint) {
  const liveState = state;
  const exampleUser = { first: 'Amr', name: 'Amr Mohamed Taher', email: demoEmail, id: '223101258', university: 'NMU', faculty: 'CS & AI' };
  state = {
    ...structuredClone(defaults), ...viewDefaults, screen: name, user: name === 'auth' ? null : exampleUser,
    itemId: 'wallet', successItemId: 'wallet', successType: 'posted',
    activeTab: primaryScreens.has(name) ? name : 'home', ...patch,
  };
  if (name === 'map') state.mapFixture ??= {};
  try { return paint(contextFor()); } finally { state = liveState; }
}

async function showCapture() {
  const [{ renderFigmaSheet }, { renderFlowFixture }, { renderCommunityFixture }] = await Promise.all([
    import('./figma-sheet.js'), import('./flows.js'), import('./community.js'),
  ]);
  const screens = [
    ['auth','Academic authentication'], ['home','Campus feed'], ['map','Campus radar'], ['detail','Item details'],
    ['post','Post an item'], ['chat','Campus messages'], ['success','Confirmation'], ['leaderboard','Leaderboard'],
    ['alerts','Matches and alerts'], ['profile','Student profile'],
  ].map(([id,title]) => ({ id, title }));
  return renderFigmaSheet({
    root, screens, icon, itemCard, items: starterItems, badge, qr, esc,
    screen: (name, width, patch = {}) => fixture(name, patch, (ctx) => name === 'post' ? shell(renderFlowFixture(ctx)) : screenMarkup(ctx)),
    flowFixture: (name, variant, width, patch = {}) => fixture(name, patch, (ctx) => shell(renderFlowFixture(ctx, variant))),
    communityFixture: (name, variant, width, patch = {}) => fixture(name, patch, (ctx) => shell(renderCommunity(ctx) + renderCommunityFixture(ctx, variant))),
    mountRadar: paintRadarFixture,
  });
}

if (captureRoute) {
  document.querySelector('.skip-link').hidden = true;
  showCapture().catch((error) => {
    root.innerHTML = '<main><h1>Figma sheet unavailable</h1><p>Reload after the capture assets are available.</p></main>';
    console.error(error);
  });
} else {
  if (legacySession && state.user && !existingSession) saveSession(state.user);
  syncLocation(true);
}
