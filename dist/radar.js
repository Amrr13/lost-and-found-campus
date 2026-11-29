const zones = {
  'CS & AI Building': { x: 23, y: 24, name: 'CS & AI Building', color: '#e6ddfc' },
  'Central Library': { x: 59, y: 22, name: 'Central Library', color: '#d9dbf7' },
  'Main Cafeteria': { x: 62, y: 65, name: 'Food Court', color: '#f9dfc7' },
  'Engineering Labs': { x: 24, y: 62, name: 'Engineering Labs', color: '#d3ddf4' },
  'Gate 2': { x: 88, y: 67, name: 'Gate 2', color: '#e3ddf1' },
  'Student Center': { x: 82, y: 43, name: 'Student Center', color: '#d4e7e2' },
  'Main Gate': { x: 46, y: 86, name: 'Main Gate', color: '#dfd9ef' },
  'Sports Complex': { x: 85, y: 15, name: 'Sports Complex', color: '#d7e9ce' }
};

const filters = ['all', 'lost', 'found'];
const labels = { all: 'All items', lost: 'Lost', found: 'Found' };
const mapDefault = { filter: 'all', heat: false, selected: null, source: 'pin', zoom: 1, x: 0, y: 0 };
const mapState = { ...mapDefault };
let mapObserver;

function activeItems(state) {
  return (state.items ?? []).filter(item => !state.completed?.[item.id] && (item.status === 'lost' || item.status === 'found'));
}

function visibleItems(state) {
  const items = activeItems(state);
  return mapState.filter === 'all' ? items : items.filter(item => item.status === mapState.filter);
}

function zoneFor(item) {
  if (item.desk && /gate\s*2/i.test(item.desk)) return 'Gate 2';
  if (item.desk && /main gate/i.test(item.desk)) return 'Main Gate';
  if (item.desk && /student affairs/i.test(item.desk)) return 'Student Center';
  return item.building;
}

function positionReports(items) {
  const zoneCounts = {};
  return items.map(item => {
    const area = zoneFor(item);
    const zone = zones[area] || zones['Main Gate'];
    const index = zoneCounts[area] ?? 0;
    const offsets = [[-6, -7], [5, -8], [-8, 1], [7, 2], [-11, -12], [10, -13], [0, 4], [0, -15]];
    const [x, y] = offsets[index % offsets.length];
    zoneCounts[area] = index + 1;
    return {
      item,
      x: Math.max(6, Math.min(94, zone.x + x)),
      y: Math.max(7, Math.min(90, zone.y + y))
    };
  });
}

function visiblePins(state) {
  const positions = positionReports(activeItems(state));
  return mapState.filter === 'all' ? positions : positions.filter(({ item }) => item.status === mapState.filter);
}

function photo(ctx, item, className = '') {
  const category = ctx.categories.find(category => category.name === item.category);
  const fallback = ctx.icon(category?.icon || 'package', 26);
  return item.image
    ? `<img class="${className}" src="${ctx.esc(item.image)}" alt="" decoding="async" loading="lazy">`
    : `<span class="${className} radar-photo-fallback" aria-hidden="true">${fallback}</span>`;
}

function mapPins(ctx, positioned) {
  return positioned.map(({ item, x, y }) => {
    const icon = ctx.categories.find(category => category.name === item.category)?.icon ?? 'package';
    const isSelected = mapState.selected === item.id;
    return `<button type="button" class="radar-pin is-${item.status}${isSelected ? ' is-selected' : ''}"
      data-radar-action="pin" data-id="${ctx.esc(item.id)}" aria-pressed="${isSelected}"
      aria-label="${ctx.esc(`${labels[item.status]} ${item.title}, ${zoneFor(item)}`)}"
      title="${ctx.esc(item.title)}" style="--pin-x:${x}%;--pin-y:${y}%">
      <span class="radar-pin-shape" aria-hidden="true">${ctx.icon(icon, 17)}</span>
    </button>`;
  }).join('');
}

function reportList(ctx, items) {
  if (!items.length) return `<div class="radar-empty">${ctx.icon('map-pin', 24)}<p>No ${mapState.filter === 'all' ? '' : `${mapState.filter} `}items on the map.</p></div>`;
  return items.map(item => `<button type="button" class="radar-report${mapState.selected === item.id ? ' is-selected' : ''}"
      data-radar-action="pin" data-id="${ctx.esc(item.id)}" aria-pressed="${mapState.selected === item.id}">
    ${photo(ctx, item, 'radar-report-photo')}
    <span class="radar-report-meta">
      <strong>${ctx.esc(item.title)}</strong>
      <span>${ctx.esc(zoneFor(item))}</span>
    </span>
    <span class="radar-list-status is-${item.status}">${labels[item.status]}</span>
  </button>`).join('');
}

function preview(ctx, item) {
  if (!item) return '';
  const location = item.desk || [item.building, item.location].filter(Boolean).join(' · ');
  return `<div class="radar-sheet">
    ${photo(ctx, item, 'radar-preview-photo')}
    <div class="radar-preview-copy">
      ${ctx.badge(item.status)}
      <strong>${ctx.esc(item.title)}</strong>
      <span>${ctx.icon('map-pin', 14)} ${ctx.esc(location)}</span>
    </div>
    <div class="radar-preview-actions">
      <button class="radar-icon" type="button" data-radar-action="close" aria-label="Close item preview">${ctx.icon('x', 18)}</button>
      <button class="btn btn-primary radar-detail-button" type="button" data-radar-action="detail" data-id="${ctx.esc(item.id)}">View full details</button>
    </div>
  </div>`;
}

function heatSpots(positioned) {
  const counts = new Map();
  for (const { item } of positioned) {
    if (item.status !== 'lost') continue;
    const area = zoneFor(item);
    counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  return [...counts].map(([area, count]) => {
    const zone = zones[area] || zones['Main Gate'];
    const diameter = 130 + Math.min(count, 5) * 24;
    return `<i style="--spot-x:${zone.x}%;--spot-y:${zone.y}%;--spot-size:${diameter}px;--spot-strength:${0.47 + Math.min(count, 5) * 0.085}"></i>`;
  }).join('');
}

function filterButtons(ctx) {
  const items = activeItems(ctx.state);
  return filters.map(filter => {
    const count = filter === 'all' ? items.length : items.filter(item => item.status === filter).length;
    return `<button type="button" class="radar-filter is-${filter}" data-radar-action="filter"
      data-filter="${filter}" aria-pressed="${filter === mapState.filter}">
      ${filter === 'all' ? ctx.icon('layers', 16) : '<i aria-hidden="true"></i>'}<span>${labels[filter]}</span><small>${count}</small>
    </button>`;
  }).join('');
}

export function renderRadar(ctx) {
  if (ctx.state.mapFixture) {
    const previous = { ...mapState };
    Object.assign(mapState, mapDefault, ctx.state.mapFixture);
    try { return radarScreen(ctx); }
    finally { Object.assign(mapState, previous); }
  }
  if (ctx.state.mapItemId) {
    const target = activeItems(ctx.state).find(item => item.id === ctx.state.mapItemId);
    if (target) {
      mapState.selected = target.id;
      mapState.source = 'pin';
      mapState.filter = 'all';
      Object.assign(mapState, { zoom: 1, x: 0, y: 0 });
    }
    ctx.state.mapItemId = undefined;
  }
  return radarScreen(ctx);
}

function radarScreen(ctx) {
  const items = visibleItems(ctx.state);
  const positioned = visiblePins(ctx.state);
  const item = items.find(item => item.id === mapState.selected);
  return `<section class="radar-screen">
    ${ctx.header('Campus radar', 'Find lost and found reports across NMU.')}
    <div class="radar-toolbar">
      <div class="radar-filters" role="group" aria-label="Filter map by report status">${filterButtons(ctx)}</div>
      <button type="button" class="radar-heat-toggle" role="switch" aria-checked="${mapState.heat}"
        data-radar-action="heat">${ctx.icon('flame', 17)}<span>Lost item heatmap</span><span class="radar-switch" aria-hidden="true"></span></button>
    </div>
    <div class="radar-grid">
      <div class="radar-map" data-radar-map tabindex="0" role="region" aria-label="Interactive NMU campus map"
        aria-describedby="radar-instructions">
        <span class="radar-sr-only" id="radar-instructions">Use arrow keys to pan, plus or minus to zoom, and Tab to select pins.</span>
        <div class="radar-scene" data-radar-scene>
          <canvas class="radar-canvas" data-radar-canvas aria-hidden="true"></canvas>
          <div class="radar-heat-layer${mapState.heat ? ' is-active' : ''}" data-radar-heat aria-hidden="true">${heatSpots(positionReports(activeItems(ctx.state)))}</div>
          <div class="radar-labels" aria-hidden="true">
            ${Object.values(zones).map(zone => `<span data-campus-zone="${zone.name}" style="--label-x:${zone.x}%;--label-y:${zone.y}%">${zone.name}</span>`).join('')}
            <span class="radar-quad-label" style="--label-x:45%;--label-y:46%">Central Quad</span>
          </div>
          <div class="radar-pins" data-radar-pins>${mapPins(ctx, positioned)}</div>
        </div>
        <span class="radar-live"><i aria-hidden="true"></i> NMU campus</span>
        <div class="radar-controls" aria-label="Map controls">
          <span class="radar-north" aria-label="North"><span aria-hidden="true">N</span>${ctx.icon('navigation', 16)}</span>
          <div class="radar-zoom">
            <button class="radar-icon" type="button" data-radar-action="zoom-in" aria-label="Zoom in">${ctx.icon('plus', 18)}</button>
            <button class="radar-icon" type="button" data-radar-action="zoom-out" aria-label="Zoom out">${ctx.icon('minus', 18)}</button>
          </div>
          <button class="radar-icon radar-reset" type="button" data-radar-action="reset" aria-label="Reset campus map view">${ctx.icon('locate', 18)}</button>
        </div>
        <div class="radar-map-foot">
          <span>Illustrative campus map</span>
          <span class="radar-heat-legend${mapState.heat ? ' is-active' : ''}" data-radar-heat-legend><i aria-hidden="true"></i> More lost reports</span>
        </div>
        <div class="radar-preview" data-radar-preview aria-live="polite">${preview(ctx, item)}</div>
      </div>
      <aside class="radar-nearby" aria-label="Reports on the map">
        <div class="radar-nearby-header">
          <span class="radar-nearby-icon" aria-hidden="true">${ctx.icon('map-pin', 18)}</span>
          <div><h2>On the map</h2><p data-radar-count>${items.length} ${items.length === 1 ? 'report' : 'reports'}</p></div>
        </div>
        <div class="radar-report-list" data-radar-report-list>${reportList(ctx, items)}</div>
      </aside>
    </div>
  </section>`;
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawCampus(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Number(canvas.closest('[data-radar-scene]').style.getPropertyValue('--map-zoom')) || 1;
  const w = Math.round(width / scale);
  const h = Math.round(height / scale);
  if (!w || !h) return;
  const pixels = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * pixels;
  canvas.height = h * pixels;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(pixels, pixels);
  const px = x => x * w / 100;
  const py = y => y * h / 100;
  const fit = Math.max(.64, Math.min(1, w / 740));
  const radius = Math.max(7, 12 * fit);

  ctx.fillStyle = '#edece5';
  ctx.fillRect(0, 0, w, h);

  const lawn = (x, y, a, b, color) => roundRect(ctx, px(x), py(y), px(a), py(b), radius, color, '#dce2d6');
  lawn(-3, 4, 37, 35, '#e2e9d9');
  lawn(43, 3, 29, 35, '#e4ebdc');
  lawn(72, -3, 31, 34, '#e4ecdb');
  lawn(11, 50, 25, 34, '#e5ebdc');
  lawn(42, 40, 26, 22, '#dee9d7');
  lawn(49, 59, 27, 23, '#e7ecdf');
  lawn(73, 36, 22, 28, '#e3e9de');
  lawn(1, 83, 36, 24, '#e0e8d9');
  lawn(64, 84, 39, 22, '#e1e8d7');

  const trail = (points, size, color, drawing) => {
    ctx.beginPath();
    ctx.moveTo(px(points[0][0]), py(points[0][1]));
    for (const [x, y] of points.slice(1)) ctx.lineTo(px(x), py(y));
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * fit;
    ctx.strokeStyle = color;
    ctx.setLineDash(drawing || []);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const roads = [
    [[-7, 42], [8, 42], [13, 44], [37, 44], [43, 37], [69, 37], [74, 39], [105, 39]],
    [[39, -5], [39, 74], [45, 82], [45, 105]],
    [[-8, 82], [10, 82], [15, 79], [34, 79], [42, 82], [77, 82], [86, 76], [86, 64], [89, 59], [105, 59]],
    [[70, -5], [70, 37], [72, 42], [72, 56], [68, 61], [68, 80]],
    [[92, 81], [92, 106]]
  ];
  for (const points of roads) trail(points, 29, '#dfe1db');
  for (const points of roads) trail(points, 25, '#fafaf7');
  for (const points of roads) trail(points, 1.5, '#e0ded4', [4 * fit, 6 * fit]);

  const walks = [
    [[6, 25], [39, 25]], [[5, 64], [39, 64]], [[39, 19], [70, 19]],
    [[39, 51], [72, 51]], [[39, 68], [68, 68]], [[72, 48], [94, 48]],
    [[46, 82], [46, 68]], [[72, 25], [94, 25]], [[97, 39], [97, 61]],
    [[7, 0], [7, 37], [11, 45], [11, 79]], [[17, 80], [17, 105]]
  ];
  for (const points of walks) trail(points, 7, '#f6f5ec');

  const quadWidth = px(19);
  const quadHeight = py(13);
  roundRect(ctx, px(45), py(43), quadWidth, quadHeight, 10, '#d0e1c5', '#c4d6bc');
  roundRect(ctx, px(47), py(45), px(15), py(9), 7, '#d9e9d0', '#ebf1e7');
  trail([[46, 44], [55, 49], [62, 53]], 2, '#eef4e9');
  trail([[62, 44], [55, 49], [47, 53]], 2, '#eef4e9');
  ctx.beginPath();
  ctx.ellipse(px(55), py(49), 9 * fit, 7 * fit, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#b6d4ca';
  ctx.fill();
  ctx.strokeStyle = '#edf4ed';
  ctx.lineWidth = 2;
  ctx.stroke();

  const fieldX = px(76);
  const fieldY = py(8);
  const fieldW = px(19);
  const fieldH = py(17);
  roundRect(ctx, fieldX, fieldY, fieldW, fieldH, 9 * fit, '#cadfbf', '#becfb6');
  roundRect(ctx, fieldX + 6 * fit, fieldY + 6 * fit, fieldW - 12 * fit, fieldH - 12 * fit, 5 * fit, '#d5e7c7', '#ebf4e4');
  trail([[85.5, 9.5], [85.5, 23.5]], 1.2, '#f3f8ed');
  ctx.beginPath();
  ctx.arc(px(85.5), py(16.6), Math.min(fieldW, fieldH) * .17, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#f3f8ed';
  ctx.stroke();

  const building = (centerX, centerY, bw, bh, color, side) => {
    const bwFit = Math.min(px(30), bw * fit);
    const bhFit = bh * fit;
    const x = px(centerX) - bwFit / 2;
    const y = py(centerY) - bhFit / 2;
    const depth = 8 * fit;
    roundRect(ctx, x + 5 * fit, y + depth + 3, bwFit + 5 * fit, bhFit + 6, 9 * fit, '#bac3bb53');
    roundRect(ctx, x, y + depth, bwFit, bhFit, 7 * fit, side, '#c9cad5');
    roundRect(ctx, x, y, bwFit, bhFit, 7 * fit, color, 'rgba(105,109,144,.15)');
    roundRect(ctx, x + 6 * fit, y + 6 * fit, bwFit - 12 * fit, bhFit - 12 * fit, 4 * fit, 'rgba(255,255,255,.22)', 'rgba(255,255,255,.75)');
    ctx.fillStyle = 'rgba(97,102,150,.22)';
    const windows = Math.max(3, Math.floor(bwFit / 20));
    for (let i = 0; i < windows; i++) ctx.fillRect(x + (i + 1) * bwFit / (windows + 1) - 3 * fit, y + bhFit + 2 * fit, 6 * fit, 2.5 * fit);
  };

  building(22, 23, 128, 74, zones['CS & AI Building'].color, '#bbace0');
  building(29, 29, 52, 46, '#eadffa', '#cdbbe8');
  building(59, 21, 131, 68, zones['Central Library'].color, '#adb1d8');
  building(55, 18, 59, 36, '#e1e2fa', '#c4c7e5');
  building(24, 60, 132, 79, zones['Engineering Labs'].color, '#a8bad5');
  building(17, 67, 61, 42, '#d8e3f2', '#b6c6e0');
  building(60, 64, 119, 63, zones['Main Cafeteria'].color, '#d9b99f');
  building(82, 44, 108, 56, zones['Student Center'].color, '#a8c5ba');
  building(88, 67, 69, 44, zones['Gate 2'].color, '#c5b9d9');
  building(46, 85, 74, 28, zones['Main Gate'].color, '#c5b9d1');

  const trees = [
    [5, 10], [10, 13], [15, 8], [27, 11], [31, 13], [31, 33], [17, 35], [4, 37], [45, 9], [49, 12], [65, 12],
    [47, 29], [62, 32], [66, 28], [75, 32], [91, 30], [96, 29], [99, 12], [76, 4],
    [4, 48], [5, 53], [9, 56], [6, 72], [18, 52], [31, 55], [34, 63], [30, 73], [20, 75],
    [45, 40], [60, 41], [66, 54], [50, 58], [55, 60], [51, 72], [63, 74], [76, 54], [81, 53], [94, 51],
    [77, 73], [81, 70], [95, 69], [93, 77], [2, 91], [10, 92], [23, 88], [28, 94], [33, 91],
    [59, 92], [62, 89], [73, 88], [75, 95], [81, 89], [85, 91], [95, 87], [99, 94]
  ];
  for (const [index, [x, y]] of trees.entries()) {
    const size = (5 + (index % 4)) * fit;
    ctx.beginPath();
    ctx.ellipse(px(x) + 2, py(y) + 3, size, size * .8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#bcc9b380';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px(x), py(y), size, 0, Math.PI * 2);
    ctx.fillStyle = ['#b4caab', '#a8c3a4', '#bfd0b5'][index % 3];
    ctx.fill();
    ctx.strokeStyle = '#e7eee0';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

export function paintRadarFixture(root) {
  const canvas = root.querySelector('[data-radar-canvas]');
  if (!canvas) return;
  drawCampus(canvas);
  const picture = new Image();
  picture.className = canvas.className;
  picture.setAttribute('aria-hidden', 'true');
  picture.alt = '';
  picture.src = canvas.toDataURL();
  canvas.replaceWith(picture);
  const zoomOut = root.querySelector('[data-radar-action="zoom-out"]');
  if (zoomOut) zoomOut.disabled = true;
}

export function bindRadar(ctx) {
  const screen = ctx.root.querySelector('.radar-screen');
  const map = screen?.querySelector('[data-radar-map]');
  if (!map) return;
  const scene = screen.querySelector('[data-radar-scene]');
  const pinLayer = screen.querySelector('[data-radar-pins]');
  const list = screen.querySelector('[data-radar-report-list]');
  const count = screen.querySelector('[data-radar-count]');
  const previewBox = screen.querySelector('[data-radar-preview]');
  const heatLayer = screen.querySelector('[data-radar-heat]');
  const heatLegend = screen.querySelector('[data-radar-heat-legend]');
  const heatToggle = screen.querySelector('[data-radar-action="heat"]');
  const zoomIn = screen.querySelector('[data-radar-action="zoom-in"]');
  const zoomOut = screen.querySelector('[data-radar-action="zoom-out"]');
  const canvas = screen.querySelector('[data-radar-canvas]');
  const filterGroup = screen.querySelector('.radar-filters');
  let drag;

  function updatePosition() {
    const insetX = (map.offsetWidth * (mapState.zoom - 1)) / 2;
    const insetY = (map.offsetHeight * (mapState.zoom - 1)) / 2;
    mapState.x = Math.max(-insetX, Math.min(insetX, mapState.x));
    mapState.y = Math.max(-insetY, Math.min(insetY, mapState.y));
    scene.style.setProperty('--map-zoom', mapState.zoom);
    scene.style.transform = `translate3d(${mapState.x}px, ${mapState.y}px, 0) scale(${mapState.zoom})`;
    map.classList.toggle('is-zoomed', mapState.zoom > 1);
    zoomIn.disabled = mapState.zoom >= 2.25;
    zoomOut.disabled = mapState.zoom <= 1;
  }

  function zoom(change) {
    mapState.zoom = Math.max(1, Math.min(2.25, mapState.zoom + change));
    updatePosition();
  }

  function updateReports() {
    const items = visibleItems(ctx.state);
    if (!items.some(item => item.id === mapState.selected)) mapState.selected = null;
    const selected = items.find(item => item.id === mapState.selected);
    filterGroup.querySelectorAll('[data-filter]').forEach(button => {
      button.setAttribute('aria-pressed', button.dataset.filter === mapState.filter);
    });
    pinLayer.innerHTML = mapPins(ctx, visiblePins(ctx.state));
    const scroll = list.scrollTop;
    list.innerHTML = reportList(ctx, items);
    list.scrollTop = scroll;
    count.textContent = `${items.length} ${items.length === 1 ? 'report' : 'reports'}`;
    previewBox.innerHTML = preview(ctx, selected);
  }

  function selectReport(id, fromList) {
    const position = visiblePins(ctx.state).find(pin => String(pin.item.id) === id);
    if (!position) return;
    if (position.item.id === mapState.selected) {
      closePreview(fromList ? 'list' : 'pin');
      return;
    }
    mapState.selected = position.item.id;
    mapState.source = fromList ? 'list' : 'pin';
    if (mapState.zoom > 1) {
      mapState.x = (0.5 - position.x / 100) * map.offsetWidth * mapState.zoom;
      mapState.y = (0.5 - position.y / 100) * map.offsetHeight * mapState.zoom;
      updatePosition();
    }
    updateReports();
    const selected = (fromList ? list : pinLayer).querySelector('.is-selected');
    selected?.focus({ preventScroll: true });
    if (!fromList) return;
    const mapRect = map.getBoundingClientRect();
    if (mapRect.bottom < 180 || mapRect.top > window.innerHeight - 250) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      map.scrollIntoView({ block: 'center', behavior });
    }
  }

  function closePreview(source = mapState.source) {
    const oldId = mapState.selected;
    mapState.selected = null;
    updateReports();
    const entries = source === 'list' ? list.children : pinLayer.children;
    const selected = [...entries].find(entry => entry.dataset.id === String(oldId));
    selected?.focus({ preventScroll: true });
  }

  screen.addEventListener('click', event => {
    const button = event.target.closest('[data-radar-action]');
    if (!button || button.disabled) return;
    switch (button.dataset.radarAction) {
      case 'filter':
        mapState.filter = button.dataset.filter;
        updateReports();
        break;
      case 'heat':
        mapState.heat = !mapState.heat;
        heatToggle.setAttribute('aria-checked', mapState.heat);
        heatLayer.classList.toggle('is-active', mapState.heat);
        heatLegend.classList.toggle('is-active', mapState.heat);
        break;
      case 'pin':
        selectReport(button.dataset.id, list.contains(button));
        break;
      case 'close':
        closePreview();
        break;
      case 'detail':
        ctx.go('detail', { itemId: mapState.selected });
        break;
      case 'zoom-in':
        zoom(.25);
        break;
      case 'zoom-out':
        zoom(-.25);
        break;
      case 'reset':
        mapState.zoom = 1;
        mapState.x = 0;
        mapState.y = 0;
        updatePosition();
        break;
    }
  });

  map.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mapState.selected !== null) {
      closePreview();
      return;
    }
    if (event.target !== map) return;
    const movement = {
      ArrowLeft: [44, 0],
      ArrowRight: [-44, 0],
      ArrowUp: [0, 44],
      ArrowDown: [0, -44]
    }[event.key];
    if (movement) {
      if (mapState.zoom === 1) return;
      event.preventDefault();
      mapState.x += movement[0];
      mapState.y += movement[1];
      updatePosition();
    } else if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === '-' ? -.25 : .25);
    }
  });

  map.addEventListener('pointerdown', event => {
    if (mapState.zoom === 1 || event.button !== 0 || event.target.closest('button')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    map.setPointerCapture(event.pointerId);
    map.classList.add('is-dragging');
  });
  map.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    mapState.x += event.clientX - drag.x;
    mapState.y += event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    updatePosition();
  });
  map.addEventListener('lostpointercapture', () => {
    drag = null;
    map.classList.remove('is-dragging');
  });

  mapObserver?.disconnect();
  mapObserver = new ResizeObserver(() => drawCampus(canvas));
  mapObserver.observe(canvas);
  updatePosition();
  drawCampus(canvas);
}
