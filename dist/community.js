const heroes = [
  { name: 'Nour Hassan', faculty: 'Engineering', returned: 14, points: 860, color: 'rose' },
  { name: 'Omar Khaled', faculty: 'CS & AI', returned: 11, points: 725, color: 'teal' },
  { name: 'Salma Adel', faculty: 'Business', returned: 9, points: 610, color: 'sky' },
  { name: 'Mariam Youssef', faculty: 'Engineering', returned: 5, points: 390, color: 'sand' },
  { name: 'Youssef Ali', faculty: 'CS & AI', returned: 4, points: 330, color: 'sky' },
  { name: 'Habiba Mostafa', faculty: 'Business', returned: 3, points: 275, color: 'teal' },
];

const rewards = [
  { id: 'coffee', name: 'Free Campus Cafe Coffee Voucher', description: 'One regular coffee at the campus café.', cost: 300, icon: 'coffee', tone: 'amber' },
  { id: 'printing', name: '50 Free Library Printing Pages', description: 'Print course notes at the Central Library.', cost: 500, icon: 'printer', tone: 'mint' },
  { id: 'certificate', name: "Official Dean’s Certificate of Integrity", description: 'Recognition for helping students recover their belongings.', cost: 1000, icon: 'award', tone: 'rose' },
];

const initialActivity = [
  { title: 'Ownership reply from Laila', description: 'Laila replied to a verification request for the leather wallet.', time: '12 minutes ago', icon: 'message-circle', tone: '', screen: 'detail', itemId: 'wallet' },
  { title: 'Campus Security received an item', description: 'The AirPods Pro are at Gate 2 Security for pickup.', time: '40 minutes ago', icon: 'shield-check', tone: 'mint', screen: 'detail', itemId: 'airpods' },
  { title: 'You earned a Karma milestone', description: 'Your sixth verified return brought you to 450 Karma points.', time: 'Yesterday', icon: 'zap', tone: 'amber', screen: 'leaderboard' },
];

const number = new Intl.NumberFormat('en');

function avatar(ctx, person, large = false) {
  const initials = person.name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('');
  const color = person.color ? ` community-avatar--${person.color}` : '';
  const size = large ? ' community-avatar--large' : '';
  return `<span class="community-avatar${color}${size}" aria-hidden="true">${ctx.esc(initials)}</span>`;
}

function earnedPoints(state) {
  return state.points + state.redeemed.reduce((sum, redemption) => sum + (redemption.cost || 0), 0);
}

function karma(ctx, points, label = 'Pts') {
  return `<span class="community-chip community-chip--karma">${ctx.icon('zap', 14)} ${number.format(points)} ${label}</span>`;
}

function head(ctx, title, subtitle, options = {}) {
  return `
    <div class="community-head">
      <div>
        ${options.back ? `<button class="community-btn community-btn--quiet community-back" type="button" data-community-back>${ctx.icon('arrow-left', 17)} Back</button>` : ''}
        <h1 class="community-title">${title}</h1>
        <p class="community-subtitle">${subtitle}</p>
      </div>
      ${options.balance ? karma(ctx, ctx.state.points) : ''}
    </div>`;
}

function switcher(ctx, group, current, tabs, label) {
  return `<div class="community-tabbar" role="group" aria-label="${label}">
    ${tabs.map(tab => `<button class="community-tab" type="button" data-community-tab="${group}" data-tab-value="${tab.value}" aria-pressed="${current === tab.value}">
      ${ctx.icon(tab.icon, 17)} <span>${tab.label}</span>
    </button>`).join('')}
  </div>`;
}

function symbol(ctx, icon, tone = '', size = 21) {
  return `<span class="community-symbol${tone ? ` community-symbol--${tone}` : ''}" aria-hidden="true">${ctx.icon(icon, size)}</span>`;
}

function renderPodium(ctx, rankings) {
  const podium = [rankings[1], rankings[0], rankings[2]];
  return `<section class="community-podium" aria-labelledby="campus-podium-title">
    <div class="community-podium-title">
      <h2 id="campus-podium-title">Top Campus Heroes</h2>
      <p>Most Karma points earned this semester</p>
    </div>
    <div class="community-podium-steps">
      ${podium.map(person => `<article class="community-podium-person${person.rank === 1 ? ' community-podium-person--first' : ''}${person.rank === 3 ? ' community-podium-person--third' : ''}" aria-label="Rank ${person.rank}, ${ctx.esc(person.name)}">
        <span class="community-medal" aria-hidden="true">${ctx.icon('crown', 15)}</span>
        ${avatar(ctx, person, true)}
        <strong>${ctx.esc(person.name.split(' ').slice(0, 2).join(' '))}</strong>
        <small>${ctx.esc(person.faculty)}</small>
        <div class="community-podium-block">
          <b>#${person.rank} · ${number.format(person.points)} pts</b>
          <span>${person.returned} returned</span>
        </div>
      </article>`).join('')}
    </div>
  </section>`;
}

function renderHeroes(ctx) {
  const { state } = ctx;
  const self = { ...state.user, points: earnedPoints(state), returned: state.returned, self: true };
  const rankings = [...heroes, self]
    .sort((a, b) => b.points - a.points)
    .map((person, index) => ({ ...person, rank: index + 1 }));
  return `
    ${renderPodium(ctx, rankings)}
    <section class="community-surface community-ranking" aria-labelledby="campus-rank-title">
      <div class="community-surface-head">
        <h2 id="campus-rank-title">Campus rankings</h2>
        <span class="community-chip community-chip--indigo">Your rank #${rankings.find(person => person.self).rank}</span>
      </div>
      <ol class="community-rank-list">
        ${rankings.map(person => `<li class="community-rank-row${person.self ? ' community-rank-row--self' : ''}">
          <span class="community-rank-number">#${person.rank}</span>
          ${avatar(ctx, person)}
          <span class="community-rank-name">
            <b>${ctx.esc(person.name)}${person.self ? ' · You' : ''}</b>
            <small>${ctx.esc(person.faculty)} · ${person.returned} items returned</small>
          </span>
          <span class="community-rank-pts">${ctx.icon('zap', 14)} ${number.format(person.points)}</span>
        </li>`).join('')}
      </ol>
    </section>`;
}

function renderFaculty(ctx) {
  const earned = earnedPoints(ctx.state) - 450;
  const faculties = [
    { name: 'Faculty of Computer Science & AI', points: 4850, key: 'CS & AI' },
    { name: 'Faculty of Engineering', points: 4120, key: 'Engineering' },
    { name: 'Faculty of Business', points: 3400, key: 'Business' },
  ].map(faculty => ({
    ...faculty,
    points: faculty.points + (ctx.state.user.faculty === faculty.key ? earned : 0),
  })).sort((a, b) => b.points - a.points);
  const max = Math.max(5000, faculties[0].points);
  return `<section class="community-surface community-faculty" aria-labelledby="community-faculty-title">
    <div class="community-surface-head">
      <div><h2 id="community-faculty-title">Faculty Cup standings</h2><p>Karma earned this semester</p></div>
      ${symbol(ctx, 'trophy', 'amber')}
    </div>
    <ol class="community-faculty-list">
      ${faculties.map((faculty, index) => `<li>
        <div class="community-faculty-row">
          <span class="community-faculty-medal" aria-label="Rank ${index + 1}">${index + 1}</span>
          <b>${faculty.name}</b><strong>${number.format(faculty.points)} Pts</strong>
        </div>
        <div class="community-progress" role="progressbar" aria-label="${faculty.name} Karma" aria-valuenow="${faculty.points}" aria-valuemin="0" aria-valuemax="${max}">
          <span style="width:${(faculty.points / max) * 100}%"></span>
        </div>
      </li>`).join('')}
    </ol>
  </section>`;
}

function renderRewards(ctx) {
  return `<section aria-label="Karma rewards shop">
    <div class="community-balance"><strong>Available Karma</strong>${karma(ctx, ctx.state.points)}</div>
    <div class="community-reward-grid">
      ${rewards.map(reward => {
        const owned = ctx.state.redeemed.find(entry => entry.id === reward.id);
        const enough = ctx.state.points >= reward.cost;
        const label = owned ? 'View voucher' : reward.id === 'certificate' && !enough ? 'Locked' : 'Redeem now';
        return `<article class="community-surface community-reward">
          ${symbol(ctx, reward.icon, reward.tone, 23)}
          <h3>${reward.name}</h3>
          <p>${reward.description}</p>
          ${karma(ctx, reward.cost)}
          <button class="community-btn ${owned || !enough ? 'community-btn--subtle' : ''}" type="button" data-reward="${reward.id}" ${!owned && !enough && reward.id === 'certificate' ? 'disabled' : ''}>
            ${reward.id === 'certificate' && !enough && !owned ? ctx.icon('lock', 16) : ''}${label}
          </button>
        </article>`;
      }).join('')}
    </div>
  </section>`;
}

function renderLeaderboard(ctx) {
  const tab = ctx.state.leaderboardTab || 'heroes';
  const views = { heroes: renderHeroes, faculty: renderFaculty, rewards: renderRewards };
  return `
    ${head(ctx, 'Leaderboard', 'See who is helping the campus and turn Karma into rewards.', { balance: true })}
    ${switcher(ctx, 'leaderboardTab', tab, [
      { value: 'heroes', label: 'Campus Heroes', icon: 'trophy' },
      { value: 'faculty', label: 'Faculty Cup', icon: 'medal' },
      { value: 'rewards', label: 'Rewards Shop', icon: 'gift' },
    ], 'Leaderboard views')}
    ${(views[tab] || renderHeroes)(ctx)}`;
}

function matchPhoto(ctx, item, title, status) {
  const image = item?.image;
  return `<figure class="community-match-photo">
    <div>${image ? `<img src="${ctx.esc(image)}" alt="${ctx.esc(title)}" loading="lazy">` : `<span class="community-match-no-photo">${ctx.icon('package', 26)} No photo</span>`}
      <span class="community-chip community-chip--${status}">${status === 'lost' ? 'Lost' : 'Found'}</span>
    </div>
    <figcaption>${ctx.esc(title)}</figcaption>
  </figure>`;
}

function renderMatches(ctx, active) {
  if (!active.length) {
    return `<section class="community-surface community-empty">
      ${symbol(ctx, 'sparkles')}
      <h2>You’re all caught up</h2>
      <p>When a found report shares details with one of your lost reports, we’ll suggest it here.</p>
    </section>`;
  }
  return `<section class="community-match-grid" aria-label="Suggested item matches">
    ${active.map(match => {
      const lost = ctx.item(match.lost);
      const found = ctx.item(match.found);
      return `<article class="community-surface community-match">
        <div class="community-match-photos">
          ${matchPhoto(ctx, lost, match.lostTitle, 'lost')}
          <span class="community-match-link" aria-hidden="true">${ctx.icon('link', 17)}</span>
          ${matchPhoto(ctx, found, match.foundTitle, 'found')}
        </div>
        <span class="community-chip community-chip--indigo community-match-score">${ctx.icon('sparkles', 15)} ${match.score}% match similarity${match.isExample ? ' · Example' : ''}</span>
        <p class="community-match-summary">${ctx.esc(match.summary)}</p>
        <div class="community-actions">
          <button class="community-btn" type="button" data-accept-match="${ctx.esc(match.found)}" data-lost-report="${ctx.esc(match.lost)}">Yes, that’s mine!</button>
          <button class="community-btn community-btn--quiet" type="button" data-dismiss-match="${ctx.esc(match.found)}" data-lost-report="${ctx.esc(match.lost)}">Dismiss</button>
        </div>
      </article>`;
    }).join('')}
  </section>`;
}

function renderActivity(ctx) {
  const rewardsRedeemed = ctx.state.redeemed.map(entry => ({
    title: 'Karma reward redeemed',
    description: rewards.find(reward => reward.id === entry.id)?.name || 'Campus reward',
    time: entry.date || 'Just now',
    timestamp: entry.timestamp || 1,
    icon: 'gift',
    tone: 'amber',
    screen: 'leaderboard',
    tab: 'rewards',
  }));
  const recent = [...ctx.state.activity, ...rewardsRedeemed].sort((first, second) => second.timestamp - first.timestamp);
  return `<ol class="community-surface community-activity" aria-label="Recent campus activity">
    ${[...recent, ...initialActivity].map(activity => `<li>
      ${symbol(ctx, activity.icon, activity.tone, 19)}
      <article><h3>${ctx.esc(activity.title)}</h3><p>${ctx.esc(activity.description)}</p><time>${ctx.esc(activity.time || new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(activity.timestamp))}</time></article>
      <button class="community-btn community-btn--quiet community-activity-action" type="button" data-activity-screen="${ctx.esc(activity.screen)}" data-activity-item="${ctx.esc(activity.itemId || '')}" data-activity-tab="${ctx.esc(activity.tab || '')}" aria-label="Open ${ctx.esc(activity.title)}">View</button>
    </li>`).join('')}
  </ol>`;
}

function renderAlerts(ctx) {
  const active = ctx.matches();
  const tab = ctx.state.alertsTab || 'matches';
  return `
    ${head(ctx, 'Matches & alerts', 'Review possible matches and updates to your reports.', { back: true })}
    ${switcher(ctx, 'alertsTab', tab, [
      { value: 'matches', label: `AI Smart Matches (${active.length})`, icon: 'sparkles' },
      { value: 'activity', label: 'Activity Alerts', icon: 'bell' },
    ], 'Notification views')}
    ${tab === 'activity' ? renderActivity(ctx) : renderMatches(ctx, active)}`;
}

function renderId(ctx) {
  const { user } = ctx.state;
  return `<article class="community-id" aria-label="Verified student ID">
    <div class="community-id-top">
      <span class="community-id-crest">${ctx.icon('graduation-cap', 19)}</span>
      ${ctx.esc(user.university || 'NMU')} Student ID
      <span class="community-chip">${ctx.icon('badge-check', 15)} Verified</span>
    </div>
    <div class="community-id-person">
      ${avatar(ctx, user, true)}
      <div><h2>${ctx.esc(user.name)}</h2><p class="community-id-email">${ctx.esc(user.email)}</p></div>
    </div>
    <dl class="community-id-info">
      <div><dt>Student number</dt><dd>${ctx.esc(user.id || 'Verified')}</dd></div>
      <div><dt>Faculty</dt><dd>${ctx.esc(user.faculty)}</dd></div>
    </dl>
  </article>`;
}

function renderVault(ctx) {
  const { gear } = ctx.state;
  return `<section class="community-surface community-vault" aria-labelledby="gear-vault-title">
    <div class="community-surface-head">
      <div><h2 id="gear-vault-title">My Gear QR Vault</h2><p>Print a tag for gear you bring to campus.</p></div>
      <button class="community-btn community-btn--subtle" type="button" data-gear-add aria-expanded="false" aria-controls="gear-create-form">${ctx.icon('plus', 16)} Add gear</button>
    </div>
    <form id="gear-create-form" class="community-gear-form" hidden>
      <label>Gear name<input name="name" placeholder="e.g. Graphing calculator" maxlength="48" required></label>
      <label>Category<select name="category" required>${ctx.categories.map(category => {
        const label = typeof category === 'string' ? category : category.label || category.name;
        return `<option value="${ctx.esc(label)}">${ctx.esc(label)}</option>`;
      }).join('')}</select></label>
      <div class="community-actions">
        <button class="community-btn" type="submit">Create QR tag</button>
        <button class="community-btn community-btn--quiet" type="button" data-gear-cancel>Cancel</button>
      </div>
    </form>
    ${gear.length ? `<ul>${gear.map(entry => `<li>
      ${symbol(ctx, 'qr-code', '', 21)}
      <div><b>${ctx.esc(entry.name)}</b><small>${ctx.esc(entry.category)}</small></div>
      <button class="community-btn community-btn--quiet" type="button" data-gear-view="${ctx.esc(entry.id)}" aria-label="View QR tag for ${ctx.esc(entry.name)}">View QR</button>
    </li>`).join('')}</ul>` : '<p class="community-vault-empty">Add an item such as a backpack or calculator to create its first tag.</p>'}
  </section>`;
}

function renderReports(ctx) {
  const { items, user } = ctx.state;
  const mine = items.filter(item => item.authorEmail?.toLowerCase() === user.email.toLowerCase() || item.own && user.id === '223101258');
  return `<section class="community-surface community-reports" aria-labelledby="my-reports-title">
    <div class="community-surface-head"><h2 id="my-reports-title">My reports</h2></div>
    ${mine.length ? `<ul>${mine.slice(0, 5).map(item => `<li>
      <div><b>${ctx.esc(item.title)}</b><small>${ctx.esc(item.building)}</small></div>
      ${ctx.badge(ctx.state.completed?.[item.id] ? 'returned' : item.status)}
      <button class="community-btn community-btn--quiet" type="button" data-profile-item="${ctx.esc(item.id)}" aria-label="Open ${ctx.esc(item.title)}">View</button>
    </li>`).join('')}</ul>` : '<p>Add a lost or found report and it will appear here.</p>'}
  </section>`;
}

function renderProfile(ctx) {
  const { returned, points } = ctx.state;
  return `
    ${head(ctx, 'Profile', 'Your student ID, reports and personal gear tags.')}
    <div class="community-profile-grid">
      <div class="community-profile-left">
        ${renderId(ctx)}
        <section class="community-surface community-account" aria-labelledby="community-account-title">
          <div class="community-surface-head"><h2 id="community-account-title">Campus activity</h2></div>
          <div class="community-account-stats">
            <div><strong>${number.format(points)}</strong><span>Available Karma</span></div>
            <div><strong>${number.format(returned)}</strong><span>Items returned</span></div>
          </div>
          <div class="community-actions">
            <button class="community-btn community-btn--subtle" type="button" data-profile-leaderboard>${ctx.icon('trophy', 16)} View leaderboard</button>
            <button class="community-btn community-btn--quiet" type="button" data-sign-out>${ctx.icon('log-out', 16)} Sign out</button>
          </div>
        </section>
      </div>
      <div class="community-profile-right">
        ${renderVault(ctx)}
        ${renderReports(ctx)}
      </div>
    </div>`;
}

function dialog(container, body, { trigger = document.activeElement, onClose } = {}) {
  container.querySelector('.community-dialog')?.remove();
  const element = document.createElement('dialog');
  element.className = 'community-dialog';
  element.setAttribute('aria-labelledby', 'community-dialog-title');
  element.innerHTML = body;
  const description = element.querySelector('p');
  if (description) {
    description.id = 'community-dialog-description';
    element.setAttribute('aria-describedby', description.id);
  }
  container.append(element);
  element.addEventListener('close', () => {
    element.remove();
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    onClose?.();
  });
  element.addEventListener('click', event => {
    if (event.target.closest('[data-dialog-close]')) {
      element.close();
    } else if (event.target === element) {
      const box = element.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) element.close();
    }
  });
  element.showModal();
  return element;
}

function rewardDialogBody(ctx, reward, redeemed) {
  const icon = symbol(ctx, reward.icon, reward.tone);
  const title = `<h2 id="community-dialog-title">${reward.name}</h2>`;
  const close = '<button class="community-btn community-btn--quiet" type="button" data-dialog-close>Close</button>';
  if (redeemed) {
    return `${icon}${title}<p>Your demo voucher is ready.</p>
      <strong class="community-reward-code">${ctx.esc(redeemed.code)}</strong>
      <div class="community-actions">${close}</div>`;
  }

  const missing = reward.cost - ctx.state.points;
  if (missing > 0) {
    return `${icon}${title}<p>Earn ${number.format(missing)} more Karma points to redeem this reward.</p>
      <div class="community-actions">${close}</div>`;
  }

  return `${icon}${title}
    <p>Use ${number.format(reward.cost)} Karma points? Your remaining balance will be ${number.format(ctx.state.points - reward.cost)} points.</p>
    <div class="community-actions">
      <button class="community-btn" type="button" data-confirm-reward>Confirm redemption</button>
      <button class="community-btn community-btn--quiet" type="button" data-dialog-close autofocus>Cancel</button>
    </div>`;
}

function openReward(ctx, container, rewardId, trigger = document.activeElement) {
  const reward = rewards.find(entry => entry.id === rewardId);
  const redeemed = ctx.state.redeemed.find(entry => entry.id === rewardId);
  if (!reward) return;
  const element = dialog(container, rewardDialogBody(ctx, reward, redeemed), { trigger });
  element.querySelector('[data-confirm-reward]')?.addEventListener('click', () => {
    if (ctx.state.points < reward.cost || ctx.state.redeemed.some(entry => entry.id === rewardId)) return;
    ctx.state.points -= reward.cost;
    ctx.state.redeemed.push({
      id: reward.id,
      code: `NMU-${reward.id.toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      cost: reward.cost,
      timestamp: Date.now(),
      date: new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(new Date()),
    });
    ctx.state.alertsRead = false;
    persist(ctx);
    ctx.toast('Karma reward redeemed.');
    const nextTrigger = ctx.root.querySelector(`[data-reward="${rewardId}"]`);
    openReward(ctx, ctx.root.querySelector('.community'), rewardId, nextTrigger);
  });
}

function gearUrl(entry) {
  const address = new URL(window.location.href);
  address.pathname = address.pathname.replace(/\/figma-sheet\/?$/, '/');
  address.search = '';
  address.hash = '';
  address.searchParams.set('gear', entry.id);
  address.searchParams.set('item', entry.name);
  address.searchParams.set('category', entry.category);
  return address.href;
}

function gearDialogBody(ctx, entry, svg, isLocalFile) {
  return `
    <button class="community-btn community-btn--quiet community-dialog-dismiss" type="button" data-dialog-close aria-label="Close QR tag">${ctx.icon('x', 18)}</button>
    ${symbol(ctx, 'qr-code')}<h2 id="community-dialog-title">${ctx.esc(entry.name)}</h2>
    <p>${isLocalFile ? 'Scan to read this item’s NMU gear label.' : 'Scan this tag to open a found report for this item.'}</p>
    <div class="community-qr" role="img" aria-label="QR tag for ${ctx.esc(entry.name)}">${svg}</div>
    <div class="community-actions">
      <button class="community-btn" type="button" data-download-gear>${ctx.icon('download', 16)} Download QR</button>
      <button class="community-btn community-btn--subtle" type="button" data-share-gear>${ctx.icon('share-2', 16)} Share tag</button>
      <button class="community-btn community-btn--quiet" type="button" data-remove-gear>Remove tag</button>
    </div>
    <p class="community-dialog-status" role="status" data-gear-status></p>`;
}

function gearRemovalBody(ctx, entry) {
  return `<h2 id="community-dialog-title">Remove this gear tag?</h2>
    <p>${ctx.esc(entry.name)} will be removed from your vault.</p>
    <div class="community-actions">
      <button class="community-btn" type="button" data-confirm-remove>Remove tag</button>
      <button class="community-btn community-btn--quiet" type="button" data-dialog-close autofocus>Cancel</button>
    </div>`;
}

async function shareGear(element, entry, target, isLocalFile) {
  const status = element.querySelector('[data-gear-status]');
  if (navigator.share) {
    try {
      await navigator.share(isLocalFile ? { title: entry.name, text: target } : { title: entry.name, url: target });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(target);
    status.textContent = isLocalFile ? 'Gear label copied.' : 'Gear tag link copied.';
  } catch {
    const existing = element.querySelector('.community-share-value');
    if (existing) {
      existing.select();
      return;
    }
    const field = document.createElement('input');
    field.readOnly = true;
    field.value = target;
    field.className = 'community-share-value';
    field.setAttribute('aria-label', isLocalFile ? 'Gear label to copy' : 'Gear tag link to copy');
    status.textContent = 'Select and copy this tag to share it.';
    element.append(field);
    field.select();
  }
}

function gearTag(ctx, container, entry, trigger = document.activeElement) {
  const isLocalFile = location.protocol === 'file:';
  const target = isLocalFile ? `NMU gear tag ${entry.id}: ${entry.name}` : gearUrl(entry);
  const svg = ctx.qr(target);
  const element = dialog(container, gearDialogBody(ctx, entry, svg, isLocalFile), { trigger });
  element.querySelector('[data-download-gear]').addEventListener('click', () => {
    const file = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nmu-gear-${entry.id}.svg`;
    element.append(link);
    link.click();
    link.remove();
    element.querySelector('[data-gear-status]').textContent = 'QR download started.';
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  element.querySelector('[data-share-gear]').addEventListener('click', () => shareGear(element, entry, target, isLocalFile));
  element.querySelector('[data-remove-gear]').addEventListener('click', () => {
    const confirm = dialog(container, gearRemovalBody(ctx, entry), {
      trigger,
      onClose: () => gearTag(ctx, container, entry, trigger),
    });
    confirm.querySelector('[data-confirm-remove]').addEventListener('click', () => {
      ctx.state.gear = ctx.state.gear.filter(gear => gear.id !== entry.id);
      persist(ctx);
      ctx.toast('Gear tag removed from your vault.');
      ctx.root.querySelector('[data-gear-add]')?.focus({ preventScroll: true });
    });
  });
}

function persist(ctx) {
  ctx.save();
  ctx.render();
}

function showGearForm(container, visible) {
  const form = container.querySelector('#gear-create-form');
  const button = container.querySelector('[data-gear-add]');
  form.hidden = !visible;
  button.setAttribute('aria-expanded', String(visible));
  if (visible) form.elements.name.focus();
  else button.focus();
}

function bindProfile(ctx, container) {
  container.querySelector('[data-gear-add]').addEventListener('click', () => {
    const form = container.querySelector('#gear-create-form');
    showGearForm(container, form.hidden);
  });
  container.querySelector('[data-gear-cancel]').addEventListener('click', () => showGearForm(container, false));
  container.querySelector('#gear-create-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const name = form.elements.name.value.trim();
    if (!name) {
      form.elements.name.setCustomValidity('Enter a name for this gear tag.');
      form.elements.name.reportValidity();
      form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''), { once: true });
      return;
    }
    const entry = { id: crypto.randomUUID?.().slice(0, 8) || Date.now().toString(36), name, category: form.elements.category.value };
    ctx.state.gear.unshift(entry);
    persist(ctx);
    ctx.toast('Gear tag created.');
    const trigger = ctx.root.querySelector(`[data-gear-view="${entry.id}"]`);
    gearTag(ctx, ctx.root.querySelector('.community'), entry, trigger);
  });
  container.querySelectorAll('[data-gear-view]').forEach(button => button.addEventListener('click', () => {
    const entry = ctx.state.gear.find(gear => gear.id === button.dataset.gearView);
    if (entry) gearTag(ctx, container, entry, button);
  }));
  container.querySelectorAll('[data-profile-item]').forEach(button => button.addEventListener('click', () => {
    ctx.go('detail', { itemId: button.dataset.profileItem });
  }));
  container.querySelector('[data-profile-leaderboard]').addEventListener('click', () => ctx.go('leaderboard', { leaderboardTab: 'heroes' }));
  container.querySelector('[data-sign-out]').addEventListener('click', () => ctx.signOut());
}

export function renderCommunity(ctx) {
  const screens = { leaderboard: renderLeaderboard, alerts: renderAlerts, profile: renderProfile };
  return `<div class="community">${screens[ctx.state.screen](ctx)}</div>`;
}

export function renderCommunityFixture(ctx, name) {
  const gear = ctx.state.gear[0] || { id: 'bag-01', name: 'Everyday Backpack', category: 'Bags' };
  const fixtureBodies = {
    'reward-confirm': () => rewardDialogBody(ctx, rewards[0]),
    'reward-voucher': () => rewardDialogBody(ctx, rewards[0], { code: 'NMU-COFFEE-CAMP' }),
    'reward-insufficient': () => rewardDialogBody(ctx, rewards[1]),
    'gear-qr': () => gearDialogBody(ctx, gear, ctx.qr(gearUrl(gear)), false),
    'gear-remove': () => gearRemovalBody(ctx, gear),
  };
  if (!Object.hasOwn(fixtureBodies, name)) return '';
  const titleId = `community-dialog-title-${name}`;
  const body = fixtureBodies[name]().replace('id="community-dialog-title"', `id="${titleId}"`).replace(' autofocus', '');
  return `<section class="community community-fixture-overlay"><dialog class="community-dialog community-dialog--fixture" aria-labelledby="${titleId}" open>${body}</dialog></section>`;
}

export function bindCommunity(ctx) {
  const container = ctx.root.querySelector('.community');
  container.querySelector('[data-community-back]')?.addEventListener('click', () => ctx.back());
  container.querySelectorAll('[data-community-tab]').forEach(button => button.addEventListener('click', () => {
    const { communityTab, tabValue } = button.dataset;
    ctx.state[communityTab] = tabValue;
    ctx.render();
    ctx.root.querySelector(`[data-tab-value="${tabValue}"]`)?.focus({ preventScroll: true });
  }));
  container.querySelectorAll('[data-reward]').forEach(button => button.addEventListener('click', () => {
    openReward(ctx, container, button.dataset.reward, button);
  }));
  container.querySelectorAll('[data-accept-match]').forEach(button => button.addEventListener('click', () => {
    const { acceptMatch: itemId, lostReport } = button.dataset;
    const claimant = ctx.state.user?.email?.toLowerCase();
    if (claimant && lostReport) {
      (ctx.state.acceptedMatches[claimant] ||= {})[itemId] = lostReport;
      ctx.save();
    }
    ctx.go('detail', { itemId });
  }));
  container.querySelectorAll('[data-dismiss-match]').forEach(button => button.addEventListener('click', () => {
    const { lostReport, dismissMatch } = button.dataset;
    ctx.state.dismissed.push(`${lostReport}:${dismissMatch}`);
    persist(ctx);
    ctx.root.querySelector('[data-tab-value="matches"]')?.focus({ preventScroll: true });
    ctx.toast('Match dismissed.');
  }));
  container.querySelectorAll('[data-activity-screen]').forEach(button => button.addEventListener('click', () => {
    const { activityScreen, activityItem, activityTab } = button.dataset;
    const patch = {};
    if (activityItem) patch.itemId = activityItem;
    if (activityTab) patch.leaderboardTab = activityTab;
    ctx.go(activityScreen, patch);
  }));
  if (ctx.state.screen === 'profile') bindProfile(ctx, container);
}
