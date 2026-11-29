import { analyzePhoto, suggestPhotoDetails } from './photo-analysis.js';

const defaultItemId = 'airpods';
const demoPin = '8492';
const desks = ['Gate 2 Security', 'Main Gate Security', 'Student Affairs Desk', 'Central Library Front Desk'];
const quickReplies = [
  ['map-pin', "Let’s meet at Central Library"],
  ['shield', 'I left it at Gate 2 Security'],
  ['clock-3', 'I’m in a lecture until 2 PM'],
  ['camera', 'Can you send a closer photo?'],
];
const modeWords = {
  lost: ['Give classmates enough detail to spot what you’re missing.', 'Keep a distinctive detail private so you can prove the item is yours.'],
  found: ['Help the owner recognize it and choose how they can pick it up.', 'A security desk can hold the item, and a private ownership question helps it reach the right person.'],
};
const ownershipMismatch = 'That detail doesn’t match. Check the question and try again.';
const pinMismatch = 'This PIN doesn’t match. Ask the owner to check their code.';

const conversationKey = state => state.itemId || defaultItemId;
const selectedItem = ctx => ctx.item(ctx.state.itemId || defaultItemId);
const chatItem = ctx => ctx.item(conversationKey(ctx.state)) || ctx.item(defaultItemId);
const successItem = ctx => ctx.item(ctx.state.successItemId) || selectedItem(ctx);
const owned = (ctx, item) => Boolean(
  item.authorEmail && item.authorEmail.toLowerCase() === ctx.state.user?.email?.toLowerCase()
  || item.own && ctx.state.user?.email?.toLowerCase() === 'amr223101258@nmu.edu.eg'
);
const claimPin = (ctx, item) => String(ctx.state.claimed?.[item.id] || demoPin);
const checked = (ctx, item) => Boolean(ctx.state.verified?.[item.id] || owned(ctx, item));
const label = status => ({ lost: 'Lost', found: 'Found' }[status] || 'Returned');
const escape = (ctx, value) => ctx.esc(String(value ?? ''));
const url = (ctx, value) => escape(ctx, /^(?:assets\/|\.\/assets\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(String(value ?? '')) ? value : '');
const resolvedStatus = (ctx, item) => ctx.state.completed?.[item.id] ? 'returned' : item.status;
const initial = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');

function symbol(ctx, name, size = 20) {
  return ctx.icon(name, size);
}

function action(ctx, id, copy, mode = 'primary', icon = '') {
  return `<button type="button" class="flow-btn is-${mode}" id="${id}">${icon ? symbol(ctx, icon, 17) : ''}${copy}</button>`;
}

function backButton(ctx) {
  return `<button type="button" class="flow-back" data-flow-back>${symbol(ctx, 'chevron-left', 18)} Back</button>`;
}

function thumb(ctx, item) {
  const photo = url(ctx, item.image);
  const categoryIcon = ctx.categories.find(category => category.name === item.category)?.icon || 'package';
  return `<span class="flow-thumb">${photo ? `<img src="${photo}" alt="">` : symbol(ctx, categoryIcon, 24)}</span>`;
}

function avatar(ctx, name, photo) {
  const image = url(ctx, photo);
  return `<span class="flow-avatar" aria-hidden="true">${image ? `<img src="${image}" alt="">` : escape(ctx, initial(name))}<span class="flow-avatar-verified">${symbol(ctx, 'badge-check', 15)}</span></span>`;
}

function statusPill(ctx, status) {
  return `<span class="flow-pill is-${status}">${status === 'returned' ? symbol(ctx, 'check', 13) : ''}${label(status)}</span>`;
}

function locationCard(ctx, item) {
  const active = !ctx.state.completed?.[item.id];
  return `<div class="flow-card flow-location">
    <div class="flow-mini-map" aria-hidden="true"><span class="flow-mini-map-pin">${symbol(ctx, 'map-pin', 22)}</span></div>
    <div class="flow-location-copy">
      <div><h3>${escape(ctx, item.building)}</h3><p>${escape(ctx, item.desk || item.location || 'Campus location')}</p></div>
      ${active ? `<button type="button" class="flow-icon-btn" id="flow-show-map" aria-label="Show item on Campus Radar">${symbol(ctx, 'map', 19)}</button>` : ''}
    </div>
  </div>`;
}

function whatsappLink(ctx, item) {
  if (!item.whatsapp) return '';
  const rawNumber = item.whatsapp === true || item.whatsapp === 'demo' ? '' : String(item.whatsapp);
  const number = rawNumber.replace(/\D/g, '');
  if (rawNumber && !/^[1-9]\d{7,14}$/.test(number)) return '';
  const message = `Hi! I’m reaching out from Lost and Found Campus about “${item.title}” at ${item.building}. Can we arrange a campus pickup?`;
  const href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  return `<a href="${escape(ctx, href)}" target="_blank" rel="noopener noreferrer" class="flow-btn is-whatsapp">${symbol(ctx, 'whatsapp', 17)} Continue on WhatsApp</a>`;
}

function verificationCard(ctx, item, verified) {
  if (!item.question || item.status !== 'found') return '';
  if (verified) return `<section class="flow-card flow-card-pad flow-verify"><div class="flow-verify-head"><span class="flow-square">${symbol(ctx, 'shield-check')}</span><div><h3>Ownership check passed</h3><p>Contact the finder or create a pickup PIN.</p></div></div></section>`;
  const hint = item.answer && !item.authorEmail ? `<small id="flow-answer-hint">Try “${escape(ctx, item.answer)}” in this demo.</small>` : '';
  return `<section class="flow-card flow-card-pad flow-verify" id="flow-verification">
      <div class="flow-verify-head"><span class="flow-square">${symbol(ctx, 'lock-keyhole')}</span><div><h3>Finder’s security check</h3><p>${escape(ctx, item.question)}</p></div></div>
      <form id="flow-ownership" class="flow-stack">
        <label class="flow-field"><span>Your answer</span><input class="flow-input" id="flow-answer" type="text" maxlength="150" autocomplete="off" placeholder="Describe a detail only you know" aria-describedby="flow-answer-error${hint ? ' flow-answer-hint' : ''}">${hint}</label>
        <p class="flow-error" id="flow-answer-error" role="alert" hidden></p>
        <div><button class="flow-btn is-secondary" type="submit">${symbol(ctx, 'shield-check', 17)} Check answer</button></div>
      </form>
    </section>`;
}

function detail(ctx) {
  const item = selectedItem(ctx);
  if (!item) return `<section class="flow-page">${backButton(ctx)}<h1>Report unavailable</h1><p>This shared report is unavailable in this browser.</p><button class="btn btn-primary" data-route="home" type="button">Back to Home Feed</button></section>`;
  const status = resolvedStatus(ctx, item);
  const photo = url(ctx, item.image);
  const alt = url(ctx, item.photo2) || photo;
  const verified = checked(ctx, item);
  const isMine = owned(ctx, item);
  const canContact = !item.question || verified;
  const whats = status === 'found' && canContact && !isMine ? whatsappLink(ctx, item) : '';
  const date = item.time || 'Just now';
  const poster = item.poster || 'Campus student';
  const zoom = photo && alt === photo;
  const photoBlock = photo ? `<img id="flow-hero-photo" src="${photo}" alt="${escape(ctx, item.title)}" draggable="false">` : symbol(ctx, 'package', 73);
  return `<section class="flow-page flow-detail">
    <div class="flow-head has-action"><div class="flow-head-main">${backButton(ctx)}<h1>${escape(ctx, item.title)}</h1><div class="flow-meta"><span>${symbol(ctx, 'tag', 15)} ${escape(ctx, item.category)}</span><span>${symbol(ctx, 'clock-3', 15)} ${escape(ctx, date)}</span></div></div>
    <button type="button" class="flow-icon-btn" id="flow-share" aria-label="Share item">${symbol(ctx, 'share-2', 19)}</button></div>
    <div class="flow-detail-grid">
      <div class="flow-stack">
        <section class="flow-card flow-gallery" aria-label="Item photos">
          <div class="flow-gallery-view" id="flow-gallery-view">
            ${photoBlock}
            <span class="flow-gallery-status">${statusPill(ctx, status)}</span>
            ${photo ? '<span class="flow-gallery-count" id="flow-photo-count">1 / 2</span>' : ''}
          </div>
          ${photo ? `<div class="flow-gallery-nav" aria-label="Photo views">
            <button type="button" data-flow-photo="0" aria-label="Overview photo" aria-pressed="true"><img src="${photo}" alt=""></button>
            <button type="button" data-flow-photo="1" aria-label="${zoom ? 'Close-up photo' : 'Second photo'}" aria-pressed="false"><img src="${alt}" alt="" class="${zoom ? 'is-close' : ''}"></button>
            <span class="flow-gallery-caption">Swipe to explore photos</span>
          </div>` : ''}
        </section>
        ${locationCard(ctx, item)}
      </div>
      <div class="flow-stack">
        <div class="flow-detail-copy flow-stack"><h2>About this item</h2><p>${escape(ctx, item.description)}</p></div>
        <section class="flow-card flow-card-pad flow-trust">
          <div class="flow-person">${avatar(ctx, poster, item.posterPhoto)}
            <div class="flow-person-copy"><strong>${escape(ctx, poster)}</strong><span>${escape(ctx, item.faculty || 'NMU')} · Posted this item</span></div></div>
          <div class="flow-trust-foot"><span class="flow-pill is-verified">${symbol(ctx, 'badge-check', 14)} Verified academic ID</span><span class="flow-pill is-reward">${symbol(ctx, 'star', 14)} Campus Hero · ${escape(ctx, item.rating || '4.9')} · ${escape(ctx, isMine ? ctx.state.returned : (item.returns || 6))} returned</span></div>
        </section>
        ${status === 'found' && !isMine ? verificationCard(ctx, item, verified) : ''}
      </div>
    </div>
    ${status === 'returned' ? `<p class="flow-confirm-text">${symbol(ctx, 'circle-check', 17)} This item has been returned.</p>` : isMine ? '' : `<div class="flow-actions-wrap">
      <div class="flow-actions">
        ${item.status === 'found' ? action(ctx, 'flow-contact', verified || !item.question ? 'Contact Finder' : 'Verify & Contact Finder', 'primary', 'message-circle') : action(ctx, 'flow-report-found', 'I Found This!', 'primary', 'hand-heart')}
        ${item.status === 'found' ? action(ctx, 'flow-claim', 'Claim Item', 'secondary', 'key-round') : action(ctx, 'flow-contact', 'Contact Owner', 'secondary', 'message-circle')}
        ${whats}
      </div>
      ${whats ? `<p class="flow-whatsapp-info">${item.whatsapp === 'demo' || item.whatsapp === true ? 'Demo link opens WhatsApp’s contact picker.' : 'The finder opted in. WhatsApp can show your number to the recipient.'}</p>` : ''}
    </div>`}
  </section>`;
}

function starterMessages(ctx, item) {
  if (item.authorEmail) return [];
  if (item.status === 'lost') {
    return [{ text: 'Thanks for looking out! Have you seen this on campus?', time: 'Just now', mine: false }];
  }
  return [
    { text: `Hi ${ctx.state.user?.first || 'there'}! Thanks for reaching out about the ${item.title}.`, time: 'Today · 11:04', mine: false },
    { text: item.desk ? `I left it at ${item.desk}. We can coordinate the pickup here.` : 'I can meet by the library between classes. What time works for you?', time: 'Today · 11:05', mine: false },
  ];
}

function chat(ctx) {
  const item = chatItem(ctx);
  if (!item || item.id !== conversationKey(ctx.state)) {
    return `<section class="flow-page flow-chat"><div class="flow-head-main">${backButton(ctx)}<h1>Conversation unavailable</h1><p>Open campus messages to browse current conversations.</p></div><div>${action(ctx, 'flow-chat-recovery', 'Open Campus Messages', 'primary', 'message-circle')}</div></section>`;
  }
  const choices = [...new Set([defaultItemId, 'wallet', ...Object.keys(ctx.state.messages || {}), item.id])]
    .map(id => ctx.item(id)).filter(Boolean);
  const poster = item.poster || 'Campus student';
  const history = ctx.state.messages?.[item.id] || starterMessages(ctx, item);
  const isComplete = Boolean(ctx.state.completed?.[item.id]);
  const isLocked = item.status === 'found' && item.question && !checked(ctx, item);
  const pinReady = Boolean(ctx.state.claimed?.[item.id] || !item.authorEmail);
  const whats = !isLocked && !isComplete && !owned(ctx, item) && item.status === 'found' ? whatsappLink(ctx, item) : '';
  return `<section class="flow-page flow-chat">
    <div class="flow-head"><div class="flow-head-main">${backButton(ctx)}<h1>Campus messages</h1><p>Chat with verified students and arrange a campus pickup.</p></div></div>
    <div class="flow-chat-layout">
      <aside class="flow-card flow-chat-inbox" aria-label="Conversations">
        <h2>Conversations</h2>
        ${choices.map(thread => `<button type="button" class="flow-thread-link" data-flow-chat-thread="${escape(ctx, thread.id)}" aria-current="${thread.id === item.id}">
          ${thumb(ctx, thread)}<span class="flow-person-copy"><strong>${escape(ctx, thread.poster)}</strong><small>${escape(ctx, thread.title)}</small></span>
        </button>`).join('')}
      </aside>
      <div class="flow-card flow-chat-panel">
        <div class="flow-chat-head"><div class="flow-person">${avatar(ctx, poster, item.posterPhoto)}<div class="flow-person-copy"><strong>${escape(ctx, poster)}</strong><span>${escape(ctx, item.faculty || 'NMU')} · Verified student</span></div></div>
          <div class="flow-person">${avatar(ctx, ctx.state.user?.name, ctx.state.user?.photo)}<div class="flow-person-copy"><strong>${escape(ctx, ctx.state.user?.name || 'You')}</strong><span>${escape(ctx, ctx.state.user?.faculty || 'NMU')} · You</span></div></div>
        </div>
        <section class="flow-handover">
          <div class="flow-handover-main"><div>${thumb(ctx, item)}<div class="flow-handover-copy"><h3>${escape(ctx, item.title)}</h3><p>${isComplete ? 'Return verified' : 'Enter the owner’s 4-digit handover PIN'}</p></div></div>
            ${isComplete ? `<span class="flow-pill is-found">${symbol(ctx, 'circle-check', 14)} Returned</span>` : isLocked ? action(ctx, 'flow-chat-detail', 'Verify ownership', 'secondary', 'lock-keyhole') : pinReady ? `<form id="flow-pin-form" class="flow-pin-controls">
              <input class="flow-input flow-pin-input" id="flow-pin" type="text" inputmode="numeric" maxlength="4" placeholder="····" autocomplete="off" aria-label="Four-digit handover PIN" aria-describedby="flow-pin-error">
              <button type="submit" class="flow-btn is-primary">Verify Return</button>
            </form>` : action(ctx, 'flow-chat-detail', 'Open item details', 'secondary', 'package')}
          </div>
          ${!isComplete && !isLocked && pinReady ? `<p class="flow-pin-hint">${!item.authorEmail && !ctx.state.claimed?.[item.id] ? 'Demo PIN 8492 · ' : ''}Verify a return to earn +100 Karma.</p>` : ''}
          <p class="flow-error" id="flow-pin-error" role="alert" hidden></p>
        </section>
        ${isLocked ? `<div class="flow-card-pad"><p class="flow-subline">Answer the finder’s security question to open this conversation.</p></div>` : `<div class="flow-messages" id="flow-message-list" aria-live="polite" role="log">
          <div class="flow-chat-day">Today</div>
          ${history.map(message => `<div class="flow-message ${message.mine ? 'is-mine' : ''}"><p class="flow-bubble">${escape(ctx, message.text)}</p><small>${escape(ctx, message.time)}${message.mine ? ' · Sent' : ''}</small></div>`).join('')}
          ${history.length ? '' : '<p class="flow-subline">Start with a quick reply or send your own message.</p>'}
        </div>
        ${isComplete ? '' : `<div class="flow-chat-replies" aria-label="Quick replies">${quickReplies.map(([icon, copy], index) => `<button class="flow-chip" type="button" data-flow-reply="${index}">${symbol(ctx, icon, 14)} ${escape(ctx, copy)}</button>`).join('')}</div>
        <form class="flow-compose" id="flow-compose"><input class="flow-input" id="flow-message" type="text" maxlength="500" placeholder="${item.status === 'found' ? 'Message the finder…' : 'Message the owner…'}" autocomplete="off" aria-label="Message"><button class="flow-btn is-primary" type="submit" aria-label="Send message" disabled>${symbol(ctx, 'send', 19)}</button></form>`}`}
        <div class="flow-chat-footer"><span>${symbol(ctx, 'lock-keyhole', 14)} In-app chat keeps phone numbers private.</span>${whats}</div>
      </div>
    </div>
  </section>`;
}

function confetti() {
  const colors = ['#f59e0b', '#70dcae', '#a49af7', '#4f46e5', '#f696a0'];
  return Array.from({ length: 12 }, (_, index) => {
    const angle = 2 * Math.PI * index / 12;
    const distance = index % 2 ? 72 : 81;
    return `<i class="flow-confetti" style="--dx:${Math.round(Math.cos(angle) * distance)}px;--dy:${Math.round(Math.sin(angle) * distance)}px;--spin:${index * 31}deg;--confetti-color:${colors[index % colors.length]}"></i>`;
  }).join('');
}

function completedPreview(ctx, item, status) {
  if (!item) return '';
  return `<article class="flow-card flow-preview-card">${thumb(ctx, item)}<div class="flow-preview-copy"><h3>${escape(ctx, item.title)}</h3><span>${symbol(ctx, 'map-pin', 15)} ${escape(ctx, item.building)}</span></div>${statusPill(ctx, status || item.status)}</article>`;
}

function success(ctx) {
  const original = ctx.state.successType || 'posted';
  const tab = ctx.state.successPreview || original;
  const item = successItem(ctx);
  const pin = item ? claimPin(ctx, item) : demoPin;
  const options = [['posted', 'Item Posted'], ['claim', 'Pickup PIN']];
  if (original === 'returned') options.push(['returned', 'Return Verified']);
  const names = {
    posted: ['You’re live on campus!', 'Your report is now on the NMU Campus Feed.'],
    claim: ['Your pickup PIN is ready', 'Share this code with the finder at pickup.'],
    returned: ['It’s back where it belongs!', 'You verified the handover and closed the case.'],
  };
  const [title, description] = names[tab] || names.posted;
  const isPreview = tab !== original;
  return `<section class="flow-page flow-success">
    <div class="flow-tabs" aria-label="Confirmation view">
      ${options.map(([type, copy]) => `<button class="flow-tab" data-flow-success="${type}" type="button" aria-pressed="${type === tab}">${copy}</button>`).join('')}
    </div>
    <div class="flow-success-head">
      <div class="flow-celebrate ${tab === 'claim' ? 'is-pin' : ''}" aria-hidden="true">${tab === 'claim' ? '' : confetti()}${symbol(ctx, tab === 'claim' ? 'key-round' : 'check', 51)}</div>
      <h1>${title}</h1><p>${isPreview ? 'Preview of this confirmation.' : description}</p>
    </div>
    <div class="flow-success-content">
      ${tab === 'claim' ? `<section class="flow-card flow-card-pad flow-pin-card">
        <div><span class="flow-pill is-verified">${symbol(ctx, 'shield-check', 15)} Secure pickup</span>
          <h2>4-digit Handover PIN</h2><div class="flow-pin-code">#${escape(ctx, pin)}</div>
          <p>Show this PIN or QR code to the finder at pickup so they can claim their Hero Points.</p>
          ${action(ctx, 'flow-copy-pin', 'Copy PIN', 'secondary', 'copy')}
        </div>
        <div class="flow-pin-qr" aria-label="QR code for handover PIN" role="img">${ctx.qr(pin)}</div>
      </section>` : ''}
      ${completedPreview(ctx, item, tab === 'returned' ? 'returned' : '')}
      ${tab === 'posted' || tab === 'returned' ? `<section class="flow-card flow-card-pad flow-reward-card">
        <span class="flow-square">${symbol(ctx, 'zap', 24)}</span>
        <div><h2>+${tab === 'returned' ? '100' : '50'} Karma Points ${isPreview ? 'Reward' : 'Earned!'}</h2>
        <p>${tab === 'returned' ? 'Your return counts toward your Campus Hero rank.' : 'AI Smart Matching is scanning for reports about your item.'}</p></div>
      </section>` : ''}
    </div>
    <div class="flow-actions">
      ${action(ctx, 'flow-success-home', 'Back to Home Feed', 'primary', 'house')}
      ${action(ctx, 'flow-success-rank', 'View Leaderboard Rank', 'secondary', 'trophy')}
      ${tab === 'claim' && !isPreview ? action(ctx, 'flow-success-chat', 'Open Chat', 'outline', 'message-circle') : ''}
    </div>
  </section>`;
}

export function renderFlows(ctx) {
  return ({ detail, post, chat, success })[ctx.state.screen]?.(ctx) || '';
}

function node(ctx, selector) {
  return ctx.root.querySelector(selector);
}

function on(ctx, selector, event, handler) {
  node(ctx, selector)?.addEventListener(event, handler);
}

function all(ctx, selector, handler) {
  ctx.root.querySelectorAll(selector).forEach(handler);
}

function normalizeAnswer(value) {
  return value.normalize('NFKC').toLowerCase().trim().replace(/[\s\p{P}]+/gu, ' ').trim();
}

function ensureOwnership(ctx, item) {
  if (item.status !== 'found' || !item.question || checked(ctx, item)) return true;
  const input = node(ctx, '#flow-answer');
  const error = node(ctx, '#flow-answer-error');
  const provided = normalizeAnswer(input.value);
  const expected = normalizeAnswer(item.answer || '');
  if (!provided || !expected || !` ${provided} `.includes(` ${expected} `)) {
    input.setAttribute('aria-invalid', 'true');
    error.textContent = provided ? ownershipMismatch : 'Enter your answer to continue.';
    error.hidden = false;
    input.focus();
    return false;
  }
  (ctx.state.verified ||= {})[item.id] = true;
  ctx.save();
  return true;
}

function manualCopy(ctx, value, type, fixture = false) {
  return `<dialog class="flow-card flow-copy-dialog${fixture ? ' is-fixture' : ''}" aria-labelledby="flow-copy-title" ${fixture ? 'open' : ''}>
    <div class="flow-copy-heading"><span class="flow-square">${symbol(ctx, 'copy')}</span><h2 id="flow-copy-title">Copy ${type}</h2></div>
    <p>Select and copy the ${type === 'item link' ? 'link' : 'PIN'} below.</p>
    <input class="flow-input" type="text" value="${escape(ctx, value)}" aria-label="${type}" readonly>
    <form method="dialog"><button type="submit" class="flow-btn is-primary">Done</button></form>
  </dialog>`;
}

async function copy(ctx, value, message, type) {
  try {
    await navigator.clipboard.writeText(value);
    ctx.toast(message);
  } catch {
    const page = node(ctx, '.flow-page');
    if (!page?.isConnected || page.querySelector('.flow-copy-dialog')) return;
    page.insertAdjacentHTML('beforeend', manualCopy(ctx, value, type));
    const dialog = page.querySelector('.flow-copy-dialog');
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
    const input = dialog.querySelector('input');
    input.focus();
    input.select();
  }
}

function bindDetail(ctx) {
  const item = selectedItem(ctx);
  if (!item) return;
  let activePhoto = 0;
  const photo = node(ctx, '#flow-hero-photo');
  const photo2 = url(ctx, item.photo2);
  let pointerX = null;

  function setPhoto(index) {
    if (!photo) return;
    activePhoto = index;
    photo.src = index === 1 && photo2 ? item.photo2 : item.image;
    photo.classList.toggle('is-close', index === 1 && !photo2);
    photo.alt = `${item.title}${index ? ' detail' : ''}`;
    node(ctx, '#flow-photo-count').textContent = `${index + 1} / 2`;
    all(ctx, '[data-flow-photo]', button => button.setAttribute('aria-pressed', String(Number(button.dataset.flowPhoto) === index)));
  }

  all(ctx, '[data-flow-photo]', button => button.addEventListener('click', () => setPhoto(Number(button.dataset.flowPhoto))));
  on(ctx, '#flow-gallery-view', 'pointerdown', event => { pointerX = event.clientX; });
  on(ctx, '#flow-gallery-view', 'pointercancel', () => { pointerX = null; });
  on(ctx, '#flow-gallery-view', 'pointerup', event => {
    if (pointerX !== null && Math.abs(event.clientX - pointerX) > 25) setPhoto(1 - activePhoto);
    pointerX = null;
  });
  on(ctx, '#flow-share', 'click', async () => {
    const link = new URL(location.href);
    link.hash = `detail/${encodeURIComponent(item.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: `${label(item.status)} item at ${item.building}`, url: link.href });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copy(ctx, link.href, 'Item link copied.', 'item link');
  });
  on(ctx, '#flow-show-map', 'click', () => ctx.go('map', { mapItemId: item.id }));
  on(ctx, '#flow-answer', 'input', event => {
    event.target.removeAttribute('aria-invalid');
    node(ctx, '#flow-answer-error').hidden = true;
  });
  on(ctx, '#flow-ownership', 'submit', event => {
    event.preventDefault();
    if (!ensureOwnership(ctx, item)) return;
    ctx.render();
    node(ctx, '#flow-contact')?.focus({ preventScroll: true });
    ctx.toast('Ownership check passed.');
  });
  on(ctx, '#flow-contact', 'click', () => {
    if (ensureOwnership(ctx, item)) ctx.go('chat', { itemId: item.id });
  });
  on(ctx, '#flow-claim', 'click', () => {
    if (!ensureOwnership(ctx, item)) return;
    const newPin = item.authorEmail ? String(1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000) : demoPin;
    (ctx.state.claimed ||= {})[item.id] ||= newPin;
    ctx.save();
    ctx.go('success', { successType: 'claim', successItemId: item.id, successPreview: null });
  });
  on(ctx, '#flow-report-found', 'click', () => ctx.go('post', { postMode: 'found', prefillItemId: item.id, gearDraft: undefined }));
}

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function compressedImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 980 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const graphics = canvas.getContext('2d');
      if (!graphics) return reject(new Error('Photo could not be opened.'));
      graphics.fillStyle = '#f8fafc';
      graphics.fillRect(0, 0, canvas.width, canvas.height);
      graphics.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', .8));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Choose a supported image such as JPG, PNG or WebP.'));
    };
    image.src = objectUrl;
  });
}

function bindPost(ctx) {
  const page = node(ctx, '.flow-post');
  const form = node(ctx, '#flow-post-form');
  if (!page || !form) return;
  const info = node(ctx, '#flow-upload-status');
  const preview = node(ctx, '#flow-upload-preview');
  const upload = node(ctx, '#flow-upload');
  const scanButton = node(ctx, '#flow-ai');
  const guesses = node(ctx, '#flow-ai-results');
  const titleField = node(ctx, '#flow-item-title');
  const categoryField = node(ctx, '#flow-category-value');
  let image = '';
  let photoAnalysis = null;
  let photoInsight = null;
  let guessedTags = null;
  let attachedSuggestions = {};
  let imageVersion = 0;
  let readingImage = false;

  function foundField(key, enabled) {
    const panel = node(ctx, `#flow-option-${key}`);
    panel.hidden = !enabled;
    panel.querySelectorAll('input, select').forEach(input => {
      input.disabled = !enabled;
      input.required = enabled;
      input.setCustomValidity('');
    });
  }

  function setMode(mode) {
    ctx.state.postMode = mode;
    page.dataset.mode = mode;
    const isFind = mode === 'found';
    node(ctx, '#flow-found-options').hidden = !isFind;
    node(ctx, '#flow-mode-workflow').textContent = modeWords[mode][0];
    node(ctx, '#flow-mode-tip').textContent = modeWords[mode][1];
    all(ctx, '[data-flow-mode]', button => button.setAttribute('aria-pressed', String(button.dataset.flowMode === mode)));
    all(ctx, '[data-flow-switch]', button => {
      foundField(button.dataset.flowSwitch, isFind && button.getAttribute('aria-checked') === 'true');
    });
  }

  function setCategory(category) {
    categoryField.value = category;
    node(ctx, '#flow-category-error').hidden = true;
    all(ctx, '[data-flow-category]', button => button.setAttribute('aria-pressed', String(button.dataset.flowCategory === category)));
  }

  node(ctx, '#flow-post-date').value = localDate();
  const source = ctx.item(ctx.state.prefillItemId);
  if (source && ctx.buildings.includes(source.building)) node(ctx, '#flow-building').value = source.building;
  setMode(page.dataset.mode);
  all(ctx, '[data-flow-mode]', button => button.addEventListener('click', () => setMode(button.dataset.flowMode)));
  all(ctx, '[data-flow-category]', button => button.addEventListener('click', () => {
    delete attachedSuggestions.category;
    setCategory(button.dataset.flowCategory);
  }));
  all(ctx, '[data-flow-switch]', button => button.addEventListener('click', () => {
    const enabled = button.getAttribute('aria-checked') !== 'true';
    button.setAttribute('aria-checked', String(enabled));
    foundField(button.dataset.flowSwitch, enabled);
  }));
  on(ctx, '#flow-upload', 'change', async () => {
    const file = upload.files[0];
    if (!file) return;
    const version = ++imageVersion;
    readingImage = true;
    scanButton.disabled = true;
    info.textContent = 'Opening your photo…';
    info.classList.remove('flow-error');
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image under 15 MB.');
      const resized = await compressedImage(file);
      const descriptor = await analyzePhoto(resized, { useModel: false }).catch(() => null);
      if (version !== imageVersion || !form.isConnected) return;
      if (titleField.value === attachedSuggestions.title) titleField.value = '';
      if (categoryField.value === attachedSuggestions.category) setCategory('');
      attachedSuggestions = {};
      image = resized;
      photoAnalysis = descriptor;
      photoInsight = analyzePhoto(resized).catch(() => null).then((enhanced) => {
        if (enhanced && version === imageVersion) photoAnalysis = enhanced;
        return enhanced;
      });
      guessedTags = null;
      preview.src = image;
      preview.hidden = false;
      guesses.hidden = true;
      node(ctx, '#flow-upload-empty').hidden = true;
      node(ctx, '#flow-upload-change').hidden = false;
      info.textContent = descriptor ? 'Photo ready for visual matching.' : 'Photo added. Describe its shape, color or markings to help us match it.';
    } catch (error) {
      if (version !== imageVersion || !form.isConnected) return;
      info.textContent = error.message;
      info.classList.add('flow-error');
    } finally {
      if (version === imageVersion && form.isConnected) {
        readingImage = false;
        scanButton.disabled = false;
      }
    }
  });
  on(ctx, '#flow-ai', 'click', async () => {
    if (!image) {
      info.textContent = 'Add an item photo to use AI Vision.';
      info.classList.add('flow-error');
      upload.focus();
      return;
    }
    info.classList.remove('flow-error');
    info.textContent = 'Looking for details in your photo…';
    scanButton.disabled = true;
    const version = imageVersion;
    const enhanced = await photoInsight;
    const suggestion = enhanced ? await suggestPhotoDetails(enhanced).catch(() => null) : null;
    if (version !== imageVersion || !form.isConnected) return;
    guessedTags = { ...suggestion, color: suggestion?.color || photoAnalysis?.dominantColor || '' };
    if (!categoryField.value && ctx.categories.some(entry => entry.name === guessedTags.category)) {
      setCategory(guessedTags.category);
      attachedSuggestions.category = guessedTags.category;
    }
    if (!titleField.value.trim() && guessedTags.title) {
      titleField.value = guessedTags.title;
      attachedSuggestions.title = guessedTags.title;
    }
    const tags = [
      ['tag', guessedTags.type],
      [categoryIcon(ctx, guessedTags.category), guessedTags.category],
      ['palette', guessedTags.color],
    ].filter(([, value]) => value);
    guesses.innerHTML = tags.map(([icon, value]) => `<span class="flow-pill">${symbol(ctx, icon, 13)} ${escape(ctx, value)}</span>`).join('');
    guesses.hidden = !tags.length;
    scanButton.disabled = false;
    info.textContent = guessedTags.title
      ? 'Review the suggested details before publishing.'
      : 'Add the item name and a distinctive detail to help us find the right match.';
  });
  form.addEventListener('input', event => {
    if (event.target === titleField) delete attachedSuggestions.title;
    if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (readingImage) {
      ctx.toast('Your photo is still opening.');
      return;
    }
    const fields = new FormData(form);
    const title = fields.get('title').trim();
    const description = fields.get('description').trim();
    const category = fields.get('category');
    const question = String(fields.get('question') || '').trim();
    const answer = String(fields.get('answer') || '').trim();
    const whatsapp = String(fields.get('whatsapp') || '').trim();
    function error(field, message) {
      form.elements.namedItem(field).setCustomValidity(message);
      form.elements.namedItem(field).reportValidity();
    }
    if (!title) return error('title', 'Enter the item title.');
    if (!description) return error('description', 'Describe the item.');
    if (!category) {
      node(ctx, '#flow-category-error').hidden = false;
      node(ctx, '[data-flow-category]')?.focus();
      return;
    }
    if (fields.has('question') && !question) return error('question', 'Enter a security question.');
    if (fields.has('answer') && !normalizeAnswer(answer)) return error('answer', 'Enter the identifying detail you expect the owner to provide.');
    if (whatsapp && (!/^\+[\d ().-]+$/.test(whatsapp) || !/^[1-9]\d{7,14}$/.test(whatsapp.replace(/\D/g, '')))) {
      return error('whatsapp', 'Enter a number starting with + and your country code.');
    }
    const user = ctx.state.user;
    const suggestedType = category === guessedTags?.category ? guessedTags.type : undefined;
    const item = {
      id: globalThis.crypto.randomUUID?.() || `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: page.dataset.mode,
      title,
      description,
      category,
      building: fields.get('building'),
      location: String(fields.get('location') || '').trim(),
      date: fields.get('date'),
      poster: user?.name || 'Campus student',
      authorEmail: user?.email || '',
      faculty: user?.faculty || 'NMU',
      time: 'Just now',
      image,
      photoAnalysis: photoAnalysis || undefined,
      desk: fields.get('desk') || '',
      question,
      answer,
      whatsapp,
      vision: image ? { type: suggestedType, color: photoAnalysis?.dominantColor, tags: suggestedType ? guessedTags.tags : undefined } : undefined,
      matchItemId: page.dataset.mode === 'found' ? source?.id : undefined,
    };
    form.querySelector('[type=submit]').disabled = true;
    ctx.state.items.unshift(item);
    ctx.state.points += 50;
    ctx.state.prefillItemId = null;
    ctx.state.gearDraft = null;
    ctx.activity({ title: 'Report published · +50 Karma', description: item.title, icon: 'zap', tone: 'amber', screen: 'detail', itemId: item.id });
    ctx.save();
    ctx.go('success', { successType: 'posted', successItemId: item.id, successPreview: null });
    void ctx.refreshPhotoAnalysis();
    if (photoInsight && !item.photoAnalysis?.model) {
      void photoInsight.then(enhanced => {
        if (enhanced?.model) ctx.updatePhotoAnalysis(item, enhanced);
      });
    }
  });
}

function bindChat(ctx) {
  on(ctx, '#flow-chat-recovery', 'click', () => ctx.go('chat', { itemId: defaultItemId }));
  const item = chatItem(ctx);
  if (!item) return;
  const messages = node(ctx, '#flow-message-list');
  const input = node(ctx, '#flow-message');
  const sendButton = node(ctx, '#flow-compose button');

  function scrollEnd() {
    if (messages) messages.scrollTop = messages.scrollHeight;
  }

  function sendMessage(text) {
    const copy = text.trim();
    if (!copy || !messages || ctx.state.completed?.[item.id]) return;
    const time = new Intl.DateTimeFormat('en', { timeStyle: 'short' }).format(new Date());
    const histories = (ctx.state.messages ||= {});
    const history = (histories[item.id] ||= starterMessages(ctx, item));
    history.push({ text: copy, time, mine: true });
    ctx.save();
    messages.querySelector('.flow-subline')?.remove();
    const message = document.createElement('div');
    message.className = 'flow-message is-mine';
    const bubble = document.createElement('p');
    bubble.className = 'flow-bubble';
    bubble.textContent = copy;
    const sent = document.createElement('small');
    sent.textContent = `${time} · Sent`;
    message.append(bubble, sent);
    messages.append(message);
    input.value = '';
    sendButton.disabled = true;
    scrollEnd();
  }

  all(ctx, '[data-flow-chat-thread]', button => button.addEventListener('click', () => {
    if (button.dataset.flowChatThread !== item.id) ctx.go('chat', { itemId: button.dataset.flowChatThread });
  }));
  all(ctx, '[data-flow-reply]', button => button.addEventListener('click', () => {
    sendMessage(quickReplies[Number(button.dataset.flowReply)][1]);
  }));
  on(ctx, '#flow-message', 'input', () => { sendButton.disabled = !input.value.trim(); });
  on(ctx, '#flow-compose', 'submit', event => {
    event.preventDefault();
    sendMessage(input.value);
    input.focus();
  });
  on(ctx, '#flow-chat-detail', 'click', () => ctx.go('detail', { itemId: item.id }));
  on(ctx, '#flow-pin', 'input', event => {
    const field = event.target;
    field.value = field.value.replace(/\D/g, '').slice(0, 4);
    field.removeAttribute('aria-invalid');
    node(ctx, '#flow-pin-error').hidden = true;
  });
  on(ctx, '#flow-pin-form', 'submit', event => {
    event.preventDefault();
    if (ctx.state.completed?.[item.id]) return;
    const field = node(ctx, '#flow-pin');
    const error = node(ctx, '#flow-pin-error');
    if (!/^\d{4}$/.test(field.value) || field.value !== claimPin(ctx, item)) {
      field.setAttribute('aria-invalid', 'true');
      error.textContent = field.value.length === 4 ? pinMismatch : 'Enter the owner’s 4-digit PIN.';
      error.hidden = false;
      field.focus();
      return;
    }
    const claimant = ctx.state.user?.email?.toLowerCase();
    const related = ctx.state.acceptedMatches?.[claimant]?.[item.id] || item.matchItemId;
    (ctx.state.completed ||= {})[item.id] = true;
    if (related) ctx.state.completed[related] = true;
    ctx.state.points += 100;
    ctx.state.returned += 1;
    ctx.activity({ title: 'Return verified · +100 Karma', description: item.title, icon: 'shield-check', tone: 'mint', screen: 'detail', itemId: item.id });
    ctx.save();
    ctx.go('success', { successType: 'returned', successItemId: item.id, successPreview: null });
  });
  scrollEnd();
}

function bindSuccess(ctx) {
  const item = successItem(ctx);
  all(ctx, '[data-flow-success]', button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const type = button.dataset.flowSuccess;
    ctx.state.successPreview = type;
    ctx.render();
    node(ctx, `[data-flow-success="${type}"]`)?.focus({ preventScroll: true });
  }));
  on(ctx, '#flow-copy-pin', 'click', () => copy(ctx, item ? claimPin(ctx, item) : demoPin, 'Handover PIN copied.', 'handover PIN'));
  on(ctx, '#flow-success-home', 'click', () => ctx.go('home'));
  on(ctx, '#flow-success-rank', 'click', () => ctx.go('leaderboard'));
  on(ctx, '#flow-success-chat', 'click', () => item && ctx.go('chat', { itemId: item.id }));
}

export function bindFlows(ctx) {
  on(ctx, '[data-flow-back]', 'click', () => ctx.back());
  ({ detail: bindDetail, post: bindPost, chat: bindChat, success: bindSuccess })[ctx.state.screen]?.(ctx);
}

function categoryIcon(ctx, name) {
  return ctx.categories.find(entry => entry.name === name)?.icon || 'package';
}

function selectOptions(ctx, values, placeholder) {
  return `<option value="">${placeholder}</option>${values.map(value => `<option value="${escape(ctx, value)}">${escape(ctx, value)}</option>`).join('')}`;
}

function toggleRow(ctx, key, title, description, icon) {
  return `<div class="flow-switch-row"><div class="flow-switch-copy">${symbol(ctx, icon, 18)}<div><strong id="flow-toggle-label-${key}">${title}</strong><small>${description}</small></div></div>
    <button type="button" class="flow-switch" data-flow-switch="${key}" role="switch" aria-checked="false" aria-controls="flow-option-${key}" aria-labelledby="flow-toggle-label-${key}"></button></div>`;
}

function modeButtons(mode) {
  return ['lost', 'found'].map(option => `<button type="button" class="flow-tab" data-flow-mode="${option}" aria-pressed="${mode === option}"><span class="flow-mode-dot is-${option}"></span>I ${option === 'lost' ? 'Lost' : 'Found'} Something</button>`).join('');
}

function post(ctx) {
  const mode = ctx.state.postMode === 'found' ? 'found' : 'lost';
  const source = ctx.item(ctx.state.prefillItemId);
  const title = String(source?.title || ctx.state.gearDraft?.title || '').slice(0, 72);
  const tagCategory = ctx.state.gearDraft?.category;
  const category = source?.category || (ctx.categories.some(entry => entry.name === tagCategory) ? tagCategory : '');
  return `<section class="flow-page flow-post" data-mode="${mode}">
    <div class="flow-head"><div class="flow-head-main">${backButton(ctx)}<h1>Post an item</h1><p id="flow-mode-workflow">${modeWords[mode][0]}</p></div></div>
    <div class="flow-tabs" aria-label="Report type">${modeButtons(mode)}</div>
    <form id="flow-post-form" class="flow-post-grid">
      <div class="flow-post-side">
        <section class="flow-card flow-card-pad flow-upload-card">
          <div class="flow-upload-label"><h2>Item photo</h2><span>Optional</span></div>
          <label class="flow-uploader">
            <span class="flow-upload-empty" id="flow-upload-empty"><span class="flow-square">${symbol(ctx, 'camera', 22)}</span><strong>Tap to add an item photo</strong><span>Take a photo or choose from your gallery</span></span>
            <img id="flow-upload-preview" alt="Your uploaded item photo" hidden>
            <span class="flow-upload-change" id="flow-upload-change" hidden>${symbol(ctx, 'camera', 14)} Replace photo</span>
            <input class="flow-file" type="file" id="flow-upload" accept="image/*" aria-label="Add or replace item photo">
          </label>
          <button type="button" class="flow-btn is-secondary flow-ai-btn" id="flow-ai">${symbol(ctx, 'sparkles', 19)} AI Vision Auto-Fill</button>
          <p class="flow-subline" id="flow-upload-status" role="status"></p>
          <div class="flow-ai-results" id="flow-ai-results" hidden></div>
        </section>
        <div class="flow-card flow-card-pad flow-tip">${symbol(ctx, 'shield-check', 19)}<p id="flow-mode-tip">${modeWords[mode][1]}</p></div>
      </div>
      <div class="flow-stack">
        <section class="flow-card flow-card-pad flow-section">
          <h2 class="flow-section-title">${symbol(ctx, 'tag', 19)} Item details</h2>
          <label class="flow-field"><span>Item title</span><input class="flow-input" name="title" id="flow-item-title" maxlength="72" autocomplete="off" placeholder="e.g. Blue insulated water bottle" value="${escape(ctx, title)}" required></label>
          <label class="flow-field"><span>Detailed description</span><textarea class="flow-input" name="description" maxlength="360" id="flow-item-description" placeholder="Where, when, and what makes this item recognizable?" required></textarea></label>
          <div class="flow-field-group">
            <span id="flow-category-label">Category</span><input type="hidden" name="category" id="flow-category-value" value="${escape(ctx, category)}">
            <div class="flow-chip-row" role="group" aria-labelledby="flow-category-label">${ctx.categories.map(({ name, icon }) => `<button type="button" class="flow-chip" data-flow-category="${escape(ctx, name)}" aria-pressed="${category === name}">${symbol(ctx, icon, 15)} ${escape(ctx, name)}</button>`).join('')}</div>
            <p class="flow-error" id="flow-category-error" role="alert" hidden>Choose an item category.</p>
          </div>
          <hr class="flow-section-divider">
          <h2 class="flow-section-title">${symbol(ctx, 'map-pin', 19)} Campus location</h2>
          <div class="flow-field-grid">
            <label class="flow-field"><span>Building or zone</span><select class="flow-input" name="building" id="flow-building" required>${selectOptions(ctx, ctx.buildings, 'Choose a zone')}</select></label>
            <label class="flow-field"><span>Date and time</span><input class="flow-input" name="date" type="datetime-local" id="flow-post-date" required></label>
          </div>
          <label class="flow-field"><span>Specific spot <small>optional</small></span><input class="flow-input" name="location" maxlength="98" placeholder="e.g. Second floor, near the elevators"></label>
          <section class="flow-found-pref" id="flow-found-options" ${mode === 'found' ? '' : 'hidden'} aria-labelledby="flow-found-options-title">
            <h2 class="flow-section-title" id="flow-found-options-title">${symbol(ctx, 'shield-check', 19)} Pickup preferences</h2>
            <div class="flow-found-option">${toggleRow(ctx, 'desk', 'Safe security drop-off', 'I left it with Campus Security or Student Affairs.', 'shield')}
              <label class="flow-field" id="flow-option-desk" hidden><span>Campus pickup desk</span><select class="flow-input" name="desk">${selectOptions(ctx, desks, 'Choose a pickup desk')}</select></label>
            </div>
            <div class="flow-found-option">${toggleRow(ctx, 'check', 'Ownership question', 'Ask for a detail only the owner would know.', 'lock-keyhole')}
              <div class="flow-stack" id="flow-option-check" hidden><label class="flow-field"><span>Security question</span><input class="flow-input" name="question" maxlength="150" placeholder="What sticker is on the case?"></label><label class="flow-field"><span>Expected answer</span><input class="flow-input" name="answer" maxlength="150" placeholder="Describe the identifying detail"><small>Keep the expected answer private by sharing this report only in the prototype.</small></label></div>
            </div>
            <div class="flow-found-option">${toggleRow(ctx, 'whatsapp', 'Allow WhatsApp contact', 'Share your number with eligible claimants who choose WhatsApp.', 'message-circle')}
              <label class="flow-field" id="flow-option-whatsapp" hidden><span>WhatsApp number</span><input class="flow-input" name="whatsapp" type="tel" maxlength="25" autocomplete="off" placeholder="+20 10 1234 5678"><small>Use your full international number. For example, Egyptian numbers start with +20.</small></label>
            </div>
          </section>
        </section>
        <button type="submit" class="flow-btn is-primary flow-publish">${symbol(ctx, 'send', 17)} Publish to Campus Feed <span>+50 ⚡</span></button>
      </div>
    </form>
  </section>`;
}

function showFixtureError(fragment, fieldSelector, errorSelector, message, value = '') {
  const field = fragment.querySelector(fieldSelector);
  const error = fragment.querySelector(errorSelector);
  if (!field || !error) return;
  field.setAttribute('value', value);
  field.setAttribute('aria-invalid', 'true');
  field.dataset.fixtureFocus = '';
  error.hidden = false;
  error.textContent = message;
}

function openFixtureMenu(select, icon) {
  if (!select) return;
  select.dataset.fixtureFocus = '';
  const list = document.createElement('div');
  list.className = 'flow-fixture-menu';
  list.setAttribute('role', 'listbox');
  Array.from(select.options).filter(option => option.value).forEach(option => {
    const row = document.createElement('div');
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(option.selected));
    row.textContent = option.textContent;
    if (option.selected) row.insertAdjacentHTML('beforeend', icon);
    list.append(row);
  });
  select.after(list);
}

function fillPostFixture(ctx, fragment, variant) {
  const select = selector => fragment.querySelector(selector);
  select('#flow-post-date').setAttribute('value', '2026-11-24T09:30');
  if (!variant) return;
  const example = ctx.item('macbook');
  const category = example?.category || 'Electronics';
  const building = example?.building || 'Central Library';
  select('#flow-item-title').setAttribute('value', example?.title || 'Space Gray MacBook Pro');
  select('#flow-item-description').textContent = 'Found near the second-floor study tables, beside a notebook.';
  select('#flow-category-value').setAttribute('value', category);
  fragment.querySelectorAll('[data-flow-category]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.flowCategory === category)));
  [...select('#flow-building').options].find(option => option.value === building)?.setAttribute('selected', '');

  if (['post-expanded', 'post-desk-open', 'post-whatsapp-error'].includes(variant)) {
    for (const key of ['desk', 'check', 'whatsapp']) {
      select(`[data-flow-switch="${key}"]`).setAttribute('aria-checked', 'true');
      select(`#flow-option-${key}`).hidden = false;
    }
    select('[name=question]').setAttribute('value', 'What sticker is on the underside?');
    select('[name=answer]').setAttribute('value', 'A green planet');
    const desk = select('[name=desk]');
    [...desk.options].find(option => option.value === 'Gate 2 Security')?.setAttribute('selected', '');
    if (variant === 'post-desk-open') openFixtureMenu(desk, symbol(ctx, 'check', 15));
    if (variant === 'post-whatsapp-error') {
      const phone = select('[name=whatsapp]');
      phone.setAttribute('value', '010');
      phone.setAttribute('aria-invalid', 'true');
      phone.dataset.fixtureFocus = '';
      phone.insertAdjacentHTML('afterend', '<span class="flow-error">Enter a number starting with + and your country code.</span>');
    }
  }
  if (variant === 'post-location-open') openFixtureMenu(select('#flow-building'), symbol(ctx, 'check', 15));
  if (variant === 'post-ai-ready' && example?.image) {
    select('#flow-upload-empty').hidden = true;
    const preview = select('#flow-upload-preview');
    preview.src = example.image;
    preview.hidden = false;
    select('#flow-upload-change').hidden = false;
    select('#flow-upload-status').textContent = 'Review the suggested details before publishing.';
    const guesses = select('#flow-ai-results');
    guesses.hidden = false;
    guesses.innerHTML = [
      [categoryIcon(ctx, category), category], ['palette', 'Space Gray'], ['tag', 'Apple'],
    ].map(([icon, value]) => `<span class="flow-pill">${symbol(ctx, icon, 13)} ${escape(ctx, value)}</span>`).join('');
  }
}

export function renderFlowFixture(ctx, variant = '') {
  if (variant === 'chat-sent') {
    const item = chatItem(ctx);
    if (item) {
      const history = ctx.state.messages?.[item.id] || starterMessages(ctx, item);
      const sent = { text: quickReplies[0][1], time: 'Today · 11:07', mine: true };
      ctx = { ...ctx, state: { ...ctx.state, messages: { ...ctx.state.messages, [item.id]: [...history, sent] } } };
    }
  }
  const template = document.createElement('template');
  template.innerHTML = renderFlows(ctx);
  const fragment = template.content;
  if (ctx.state.screen === 'post') fillPostFixture(ctx, fragment, variant);
  if (variant === 'detail-photo') {
    const item = selectedItem(ctx);
    const photo = fragment.querySelector('#flow-hero-photo');
    if (item && photo) {
      if (item.photo2) photo.src = item.photo2;
      else photo.classList.add('is-close');
      photo.alt = `${item.title} detail`;
      fragment.querySelector('#flow-photo-count').textContent = '2 / 2';
      fragment.querySelectorAll('[data-flow-photo]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.flowPhoto === '1')));
    }
  }
  if (variant === 'detail-error') showFixtureError(fragment, '#flow-answer', '#flow-answer-error', ownershipMismatch, 'Black');
  if (variant === 'chat-pin-error') showFixtureError(fragment, '#flow-pin', '#flow-pin-error', pinMismatch, '1234');
  if (variant === 'chat-draft') {
    const composer = fragment.querySelector('#flow-compose');
    if (composer) {
      const message = composer.querySelector('input');
      message.setAttribute('value', 'Can we meet at the library entrance?');
      message.dataset.fixtureFocus = '';
      composer.querySelector('button').disabled = false;
    }
  }
  if (variant === 'detail-copy' || variant === 'success-copy-dialog') {
    const isLink = variant === 'detail-copy';
    const item = isLink ? selectedItem(ctx) : successItem(ctx);
    const value = isLink ? `${location.origin}/#detail/${item?.id || 'wallet'}` : item ? claimPin(ctx, item) : demoPin;
    fragment.querySelector('.flow-page')?.insertAdjacentHTML('beforeend', `<div class="flow-fixture-scrim">${manualCopy(ctx, value, isLink ? 'item link' : 'handover PIN', true)}</div>`);
  }
  if (variant === 'success-copied') {
    fragment.querySelector('.flow-page')?.insertAdjacentHTML('beforeend', `<div class="toast flow-fixture-toast">${symbol(ctx, 'circle-check', 20)}<span>Handover PIN copied.</span></div>`);
  }
  return template.innerHTML;
}
