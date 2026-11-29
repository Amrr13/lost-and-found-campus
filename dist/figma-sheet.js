const styles = ['styles.css', 'radar.css', 'flows.css', 'community.css'];
const variants = [
  { title: 'Academic sign-up · verified', route: 'auth', patch: { authMode: 'signup', authEmail: 'Amr223101258@Nmu.edu.eg' } },
  { title: 'Academic email · invalid', route: 'auth', patch: { authEmail: 'amr@gmail.com' } },
  { title: 'Building filter · open', route: 'home', dropdown: '#feed-building' },
  { title: 'Search · no matching items', route: 'home', patch: { feedQuery: 'Orange umbrella' } },
  { title: 'Map · heatmap and pin sheet', route: 'map', patch: { mapFixture: { heat: true, selected: 'airpods' } } },
  { title: 'Found item · photo carousel', route: 'detail', flow: 'detail-photo', patch: { itemId: 'wallet' } },
  { title: 'Found item · verification error', route: 'detail', flow: 'detail-error', patch: { itemId: 'wallet' } },
  { title: 'Item link · copy dialog', route: 'detail', flow: 'detail-copy', patch: { itemId: 'wallet' } },
  { title: 'Found item · WhatsApp unlocked', route: 'detail', patch: { itemId: 'wallet', verified: { wallet: true } } },
  { title: 'Lost item · found-it action', route: 'detail', patch: { itemId: 'macbook' } },
  { title: 'Found post · expanded options', route: 'post', flow: 'post-expanded', patch: { postMode: 'found' } },
  { title: 'Found post · AI tags', route: 'post', flow: 'post-ai-ready', patch: { postMode: 'found' } },
  { title: 'Found post · location menu', route: 'post', flow: 'post-location-open', patch: { postMode: 'found' } },
  { title: 'Found post · security desk menu', route: 'post', flow: 'post-desk-open', patch: { postMode: 'found' } },
  { title: 'Found post · WhatsApp validation', route: 'post', flow: 'post-whatsapp-error', patch: { postMode: 'found' } },
  { title: 'Safe chat · handover PIN error', route: 'chat', flow: 'chat-pin-error', patch: { itemId: 'airpods', verified: { airpods: true } } },
  { title: 'Safe chat · message draft', route: 'chat', flow: 'chat-draft', patch: { itemId: 'airpods', verified: { airpods: true } } },
  { title: 'Safe chat · message sent', route: 'chat', flow: 'chat-sent', patch: { itemId: 'airpods', verified: { airpods: true } } },
  { title: 'Claim approved · PIN and QR', route: 'success', patch: { successType: 'claim', successItemId: 'wallet' } },
  { title: 'Claim approved · PIN copied', route: 'success', flow: 'success-copied', patch: { successType: 'claim', successItemId: 'wallet' } },
  { title: 'Handover PIN · copy dialog', route: 'success', flow: 'success-copy-dialog', patch: { successType: 'claim', successItemId: 'wallet' } },
  { title: 'Handover · item returned', route: 'success', patch: { successType: 'returned', successItemId: 'airpods' } },
  { title: 'Leaderboard · Faculty Cup', route: 'leaderboard', patch: { leaderboardTab: 'faculty' } },
  { title: 'Leaderboard · rewards shop', route: 'leaderboard', patch: { leaderboardTab: 'rewards' } },
  { title: 'Rewards · confirm redemption', route: 'leaderboard', community: 'reward-confirm', patch: { leaderboardTab: 'rewards' } },
  { title: 'Rewards · voucher ready', route: 'leaderboard', community: 'reward-voucher', patch: { leaderboardTab: 'rewards' } },
  { title: 'Rewards · insufficient balance', route: 'leaderboard', community: 'reward-insufficient', patch: { leaderboardTab: 'rewards' } },
  { title: 'Notifications · activity alerts', route: 'alerts', patch: { alertsTab: 'activity' } },
  { title: 'My Gear QR Vault · open tag', route: 'profile', community: 'gear-qr' },
  { title: 'My Gear QR Vault · remove tag', route: 'profile', community: 'gear-remove' },
];

const mainPatches = {
  auth: { authEmail: 'Amr223101258@Nmu.edu.eg' },
  map: { mapFixture: {} },
  detail: { itemId: 'wallet' },
  post: { postMode: 'lost' },
  chat: { itemId: 'airpods', verified: { airpods: true } },
  success: { successType: 'posted', successItemId: 'airpods' },
  leaderboard: { leaderboardTab: 'heroes' },
  alerts: { alertsTab: 'matches' }
};

const plain = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function captureSize(value, url) {
  return value
    .replace(/(-?\d*\.?\d+)(?:dvh|svh|lvh|vh)\b/g, (_, amount) => `calc(var(--fs-viewport-height) * ${Number(amount) / 100})`)
    .replace(/(-?\d*\.?\d+)(?:dvw|svw|lvw|vw)\b/g, '$1cqw')
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, _, address) => {
      if (/^(?:data:|#)/i.test(address)) return match;
      return `url("${new URL(address, url).href}")`;
    });
}

function scopedSelectors(text) {
  const list = text.split(/,(?![^()]*\))/).map(selector => selector.trim()).filter(Boolean);
  const scoped = list.map(selector => {
    if (/^:root\b|^body\b/.test(selector)) return selector.replace(/^:root\b|^body\b/, '.fs-app');
    return `:where(.fs-app) ${selector}`;
  });
  for (const selector of scoped.slice()) {
    if (/:(hover|focus-visible|active)\b/.test(selector)) {
      scoped.push(selector.replace(/:(hover|focus-visible|active)\b/g, '.fs-$1'));
    }
  }
  return scoped.join(', ');
}

function scopeRule(rule, url) {
  if (rule instanceof CSSStyleRule) return `${scopedSelectors(rule.selectorText)} { ${captureSize(rule.style.cssText, url)} }`;
  if (rule instanceof CSSMediaRule) {
    if (!/\b(?:min|max)-width\b/.test(rule.conditionText)) return '';
    return `@container lf-capture ${rule.conditionText} { ${[...rule.cssRules].map(child => scopeRule(child, url)).join('\n')} }`;
  }
  if (rule instanceof CSSFontFaceRule) return captureSize(rule.cssText, url);
  if (rule instanceof CSSSupportsRule) return `@supports ${rule.conditionText} { ${[...rule.cssRules].map(child => scopeRule(child, url)).join('\n')} }`;
  return '';
}

async function loadSheetStyles() {
  const parsed = await Promise.all(styles.map(async file => {
    const url = new URL(file, import.meta.url);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Unable to load ${file} for the capture sheet.`);
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(await response.text());
    return [...sheet.cssRules].map(rule => scopeRule(rule, url)).join('\n');
  }));
  const scoped = document.createElement('style');
  scoped.dataset.figmaCaptureStyles = '';
  scoped.textContent = parsed.join('\n');
  const captureStyles = document.createElement('link');
  captureStyles.rel = 'stylesheet';
  captureStyles.href = new URL('figma-sheet.css', import.meta.url).href;
  await new Promise((resolve, reject) => {
    captureStyles.addEventListener('load', resolve, { once: true });
    captureStyles.addEventListener('error', reject, { once: true });
    document.head.append(captureStyles);
  });
  document.head.insertBefore(scoped, captureStyles);
}

function frame(title, device, markup, options = {}) {
  const { route = 'component', dropdown = '', sample = false } = options;
  return `<figure class="fs-frame-slot">
    <figcaption>${plain(title)}</figcaption>
    <div class="fs-frame" data-device="${device}" data-fs-route="${plain(route)}">
      <div class="fs-app${sample ? ' fs-sample-app' : ''}" ${dropdown ? ` data-fs-dropdown="${plain(dropdown)}"` : ''}>${markup}</div>
    </div>
  </figure>`;
}

function artboard(capture, screen, index) {
  const patch = mainPatches[screen.id];
  return `<section class="fs-artboard" data-figma-artboard="${plain(screen.id)}" aria-label="${plain(screen.title)}">
    <h2>${String(index + 1).padStart(2, '0')}. ${plain(screen.title)}</h2>
    <div class="fs-artboard-pair">
      ${frame('Desktop · 1440 px', 'desktop', capture.screen(screen.id, 1440, patch), { route: screen.id })}
      ${frame('Mobile · 390 px', 'mobile', capture.screen(screen.id, 390, patch), { route: screen.id })}
    </div>
  </section>`;
}

function renderVariant(capture, variant) {
  const { route, title, flow, community, patch = {}, dropdown } = variant;
  let markup;
  if (flow) markup = capture.flowFixture(route, flow, 390, patch);
  else if (community) markup = capture.communityFixture(route, community, 390, patch);
  else markup = capture.screen(route, 390, patch);
  return frame(title, 'specimen', markup, { route, dropdown });
}

function staticButtons() {
  const states = [['Default', ''], ['Hover', 'fs-hover'], ['Pressed', 'fs-active'], ['Focus', 'fs-focus-visible'], ['Disabled', '']];
  return `<div class="fs-button-grid">
    <span>State</span><span>Primary</span><span>Secondary</span><span>Quiet</span>
    ${states.map(([name, css]) => `<span>${name}</span>${[['primary', 'Continue'], ['secondary', 'View details'], ['quiet', 'Cancel']].map(([kind, text]) =>
      `<button class="btn btn-${kind} ${css}" type="button"${name === 'Disabled' ? ' disabled' : ''}>${text}</button>`).join('')}`).join('')}
  </div>`;
}

function toastGallery(capture) {
  const examples = [
    'Ownership check passed.',
    'Item link copied.',
    'Handover PIN copied.',
    'Gear tag created.',
    'Gear tag removed from your vault.',
    'Gear tag scanned. Add details to report the item.',
    'Karma reward redeemed.',
    'Match dismissed.',
    'Your photo is still opening.',
    'This browser could not save your session. Changes still work in this tab.',
    'This browser could not update the saved sign-in.'
  ];
  return `<div class="fs-toast-stack">${examples.map(message => `<div class="toast" role="status">${capture.icon('circle-check', 20)}<span>${message}</span></div>`).join('')}</div>`;
}

function filterGallery(capture) {
  return `<div class="fs-component-row">${capture.badge('lost')}${capture.badge('found')}
    <button type="button" class="filter-pill selected" aria-pressed="true">${capture.icon('layout-grid', 15)} All items</button>
    <button type="button" class="filter-pill lost"><span class="filter-dot"></span> Lost (14)</button>
    <button type="button" class="filter-pill found"><span class="filter-dot"></span> Found (28)</button>
  </div>
  <div class="fs-component-row">
    <button type="button" class="radar-heat-toggle" role="switch" aria-checked="false">${capture.icon('flame', 17)} Lost item heatmap <span class="radar-switch"></span></button>
    <button type="button" class="radar-heat-toggle" role="switch" aria-checked="true">${capture.icon('flame', 17)} Lost item heatmap <span class="radar-switch"></span></button>
  </div>`;
}

function selectList(select, label) {
  const optionMarkup = [...select.options].map(option => `<div role="option" aria-selected="${option.selected}">${plain(option.textContent)}</div>`).join('');
  return `<div class="fs-open-select" role="listbox" aria-label="${plain(label)}">${optionMarkup}</div>`;
}

function selectLabel(select) {
  const label = select.labels?.[0] || select.closest('label');
  if (!label) return select.getAttribute('aria-label');
  const text = label.cloneNode(true);
  text.querySelectorAll('select, svg, button, .flow-fixture-menu, [role="listbox"]').forEach(element => element.remove());
  return text.textContent.trim() || select.getAttribute('aria-label');
}

function openDropdowns(canvas) {
  for (const app of canvas.querySelectorAll('[data-fs-dropdown]')) {
    const select = app.querySelector(app.dataset.fsDropdown);
    if (!select) continue;
    const label = selectLabel(select) || 'Campus buildings';
    const list = document.createElement('div');
    list.className = 'fs-staged-dropdown';
    list.innerHTML = selectList(select, label);
    (select.closest('.filter-top') || select.parentElement).after(list);
  }
  const specimens = canvas.querySelector('[data-fs-select-gallery]');
  if (!specimens) return;
  const fieldNames = new Set();
  for (const select of canvas.querySelectorAll('.fs-app select')) {
    const label = selectLabel(select);
    if (!label || fieldNames.has(label) || select.options.length < 2) continue;
    fieldNames.add(label);
    const gallery = frame(`${label} · open`, 'specimen', selectList(select, label), { sample: true });
    specimens.insertAdjacentHTML('beforeend', gallery);
  }
}

function uniqueFrameIds(frame, index) {
  const ids = new Map();
  for (const element of frame.querySelectorAll('[id]')) {
    const original = element.id;
    const id = `fs-${index}-${original}`;
    ids.set(original, id);
    element.id = id;
  }
  const references = ['for', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'list', 'form'];
  for (const element of frame.querySelectorAll(references.map(attribute => `[${attribute}]`).join(', '))) {
    for (const attribute of references) {
      if (!element.hasAttribute(attribute)) continue;
      const values = element.getAttribute(attribute).split(/\s+/);
      element.setAttribute(attribute, values.map(value => ids.get(value) || value).join(' '));
    }
  }
}

function sampleComponents(capture) {
  const sample = { sample: true };
  return [
    frame('Buttons · interaction states', 'specimen', staticButtons(), sample),
    frame('Toasts · visible messages', 'specimen', toastGallery(capture), sample),
    frame('Filters, badges and switches', 'specimen', filterGallery(capture), sample),
    frame('Feed card · campus security', 'specimen', capture.itemCard(capture.items.find(item => item.id === 'airpods') || capture.items[0]), sample)
  ].join('');
}

export async function renderFigmaSheet(capture) {
  const builtInLinks = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(link => styles.some(file => new URL(link.href).pathname.endsWith(`/${file}`)));
  await loadSheetStyles();
  builtInLinks.forEach(link => { link.disabled = true; });
  document.body.style.margin = '0';
  document.title = 'Lost and Found Campus · Figma capture';
  capture.root.innerHTML = `<main class="figma-sheet" data-figma-sheet aria-label="Lost and Found Campus capture sheet">
    <header class="fs-sheet-header">
      <h1>Lost and Found Campus</h1>
      <p>Figma capture sheet · 10 screens · Desktop and mobile</p>
    </header>
    ${capture.screens.map((screen, index) => artboard(capture, screen, index)).join('')}
    <section class="fs-overlay-gallery" aria-labelledby="fs-overlays-heading">
      <header class="fs-overlay-title">
        <h2 id="fs-overlays-heading">Component &amp; Overlay States</h2>
        <p>Open dialogs, field and button states, feedback, and alternate screen content.</p>
      </header>
      <div class="fs-sample-grid">${sampleComponents(capture)}</div>
      <div class="fs-sample-grid" data-fs-select-gallery></div>
      <div class="fs-overlay-grid">${variants.map(variant => renderVariant(capture, variant)).join('')}</div>
    </section>
  </main>`;
  const sheet = capture.root.querySelector('[data-figma-sheet]');
  for (const eventName of ['click', 'submit']) sheet.addEventListener(eventName, event => {
    if (eventName === 'submit' || event.target.closest('button, a, input, select')) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
  openDropdowns(sheet);
  for (const [index, app] of [...sheet.querySelectorAll('.fs-app')].entries()) uniqueFrameIds(app, index);
  const pictures = [...sheet.querySelectorAll('img[src]')];
  pictures.forEach(image => { image.loading = 'eager'; });
  await document.fonts.ready;
  for (const board of sheet.querySelectorAll('[data-fs-route="map"] .fs-app')) capture.mountRadar(board);
  await Promise.allSettled([...sheet.querySelectorAll('img[src]')].map(image => image.decode()));
  sheet.dataset.captureReady = 'true';
  return sheet;
}
