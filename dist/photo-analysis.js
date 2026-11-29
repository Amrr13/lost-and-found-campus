const sampleSize = 32;
const layoutSize = 4;
const bandCount = 8;
const palette = ['Black', 'Gray', 'Silver', 'White', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Pink', 'Brown', 'Beige'];
const cosines = Array.from({ length: bandCount }, (_, band) =>
  Float32Array.from({ length: sampleSize }, (_, coordinate) => Math.cos(Math.PI * (coordinate + .5) * band / sampleSize))
);

const clamp = number => Math.max(0, Math.min(1, number));

async function decode(source) {
  const isBlob = source instanceof Blob;
  if (!isBlob && typeof source !== 'string') {
    if (source?.naturalWidth || source?.width) return source;
    throw new Error('Choose an item photo to analyze.');
  }
  const objectUrl = isBlob ? URL.createObjectURL(source) : '';
  const image = new Image();
  try {
    image.src = objectUrl || source;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('The photo has no readable pixels.');
    return image;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function pixelsFrom(image, fraction = 1) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const side = Math.min(width, height) * fraction;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Photo analysis is unavailable in this browser.');
  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, sampleSize, sampleSize);
  context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, sampleSize, sampleSize);
  return context.getImageData(0, 0, sampleSize, sampleSize).data;
}

function luma(red, green, blue) {
  return .2126 * red + .7152 * green + .0722 * blue;
}

function colorBin(red, green, blue) {
  const min = Math.min(red, green, blue);
  const max = Math.max(red, green, blue);
  const delta = max - min;
  const saturation = max ? delta / max : 0;
  if (max < 49 || max < 82 && saturation < .24) return 0;
  if (saturation < .155) {
    if (max < 140) return 1;
    return max < 223 ? 2 : 3;
  }
  let hue;
  if (max === red) hue = (green - blue) / delta;
  else if (max === green) hue = 2 + (blue - red) / delta;
  else hue = 4 + (red - green) / delta;
  const degrees = (hue * 60 + 360) % 360;
  if (degrees >= 16 && degrees <= 66) {
    if (max < 165) return 12;
    if (saturation < .34 || max > 227 && saturation < .45) return 13;
  }
  if (degrees < 16 || degrees >= 348) return 4;
  if (degrees < 45) return 5;
  if (degrees < 67) return 6;
  if (degrees < 157) return 7;
  if (degrees < 190) return 8;
  if (degrees < 260) return 9;
  return degrees < 303 ? 10 : 11;
}

function colorSummary(pixels) {
  const border = [0, 0, 0];
  let borderCount = 0;
  for (let y = 0; y < sampleSize; y++) {
    for (let x = 0; x < sampleSize; x++) {
      if (x > 1 && x < sampleSize - 2 && y > 1 && y < sampleSize - 2) continue;
      const offset = (y * sampleSize + x) * 4;
      for (let channel = 0; channel < border.length; channel++) border[channel] += pixels[offset + channel];
      borderCount++;
    }
  }
  const background = border.map(channel => channel / borderCount);
  const bins = palette.map(() => 0);
  const centerBins = palette.map(() => 0);
  let total = 0;
  for (let y = 0; y < sampleSize; y++) {
    for (let x = 0; x < sampleSize; x++) {
      const off = (y * sampleSize + x) * 4;
      const red = pixels[off];
      const green = pixels[off + 1];
      const blue = pixels[off + 2];
      const horizontal = (x + .5) / sampleSize - .5;
      const vertical = (y + .5) / sampleSize - .5;
      const radius = Math.hypot(horizontal, vertical);
      const distance = Math.hypot(red - background[0], green - background[1], blue - background[2]);
      const weight = (1.25 - radius) * (.35 + Math.min(1.65, distance / 72));
      const bin = colorBin(red, green, blue);
      bins[bin] += weight;
      centerBins[bin] += weight * Math.exp(-24 * horizontal ** 2 - 12 * vertical ** 2);
      total += weight;
    }
  }
  const primary = centerBins.indexOf(Math.max(...centerBins));
  return { dominantColor: palette[primary], colors: bins.map(value => Math.round(1000 * value / total)) };
}

function luminancePlane(pixels) {
  return Float32Array.from({ length: pixels.length / 4 }, (_, index) =>
    luma(pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2])
  );
}

function packBits(bits) {
  let code = '';
  for (let index = 0; index < bits.length; index += 4) {
    let digit = 0;
    for (const bit of bits.slice(index, index + 4)) digit = (digit << 1) | Number(bit);
    code += digit.toString(16);
  }
  return code;
}

function perceptualHash(plane) {
  const columns = cosines.map(cosine => Float32Array.from({ length: sampleSize }, (_, y) => {
    let total = 0;
    for (let x = 0; x < sampleSize; x++) total += cosine[x] * plane[y * sampleSize + x];
    return total;
  }));
  const coefficients = cosines.flatMap(cosine => columns.map(column =>
    column.reduce((sum, value, y) => sum + value * cosine[y], 0)
  ));
  const sorted = coefficients.slice(1).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return packBits(coefficients.map((value, index) => index > 0 && value > median));
}

function differenceHash(plane) {
  const bits = [];
  for (let y = 2; y < sampleSize; y += 4) {
    for (let x = 0; x < sampleSize; x += 4) {
      const index = y * sampleSize + x;
      bits.push(plane[index] > plane[index + 3]);
    }
  }
  return packBits(bits);
}

function spatialFeatures(plane) {
  const rows = { layout: new Array(layoutSize ** 2).fill(0), edges: new Array(layoutSize ** 2).fill(0) };
  const block = sampleSize / layoutSize;
  for (let y = 0; y < sampleSize; y++) {
    for (let x = 0; x < sampleSize; x++) {
      const region = Math.floor(y / block) * layoutSize + Math.floor(x / block);
      const index = y * sampleSize + x;
      rows.layout[region] += plane[index];
      if (x === sampleSize - 1 || y === sampleSize - 1) continue;
      rows.edges[region] += Math.hypot(plane[index] - plane[index + 1], plane[index] - plane[index + sampleSize]);
    }
  }
  return {
    layout: rows.layout.map(value => Math.round(value / block ** 2)),
    edges: rows.edges.map(value => Math.round(value / block ** 2))
  };
}

async function learnedFeatures(image, deadlineMs) {
  let timeout;
  try {
    return await Promise.race([
      import('./photo-model.js').then(model => model.learnPhotoFeatures(image)),
      new Promise(resolve => { timeout = setTimeout(() => resolve(null), deadlineMs); })
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzePhoto(source, { useModel = true, deadlineMs = 6500 } = {}) {
  const image = await decode(source);
  const pixels = pixelsFrom(image);
  const plane = luminancePlane(pixels);
  const inner = luminancePlane(pixelsFrom(image, .82));
  const model = useModel ? await learnedFeatures(image, deadlineMs) : null;
  return {
    version: 1,
    ...colorSummary(pixels),
    hashes: [perceptualHash(plane), differenceHash(plane), perceptualHash(inner), differenceHash(inner)],
    ...spatialFeatures(plane),
    ...(model ? { model } : {})
  };
}

const bitCounts = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
function hashSimilarity(first, second) {
  let different = 0;
  for (let digit = 0; digit < first.length; digit++) different += bitCounts[parseInt(first[digit], 16) ^ parseInt(second[digit], 16)];
  return 1 - different / (first.length * 4);
}

function correlation(first, second) {
  const firstMean = first.reduce((sum, value) => sum + value, 0) / first.length;
  const secondMean = second.reduce((sum, value) => sum + value, 0) / second.length;
  const left = first.map(value => value - firstMean);
  const right = second.map(value => value - secondMean);
  const span = Math.hypot(...left) * Math.hypot(...right);
  if (!span) return 0;
  return clamp(left.reduce((sum, value, index) => sum + value * right[index], 0) / span);
}

function vectorCosine(first, second) {
  if (!first?.length || first.length !== second?.length) return null;
  const span = Math.hypot(...first) * Math.hypot(...second);
  return span ? first.reduce((sum, value, index) => sum + value * second[index], 0) / span : null;
}

function isDescriptor(value) {
  return value?.version === 1
    && value.hashes?.length === 4 && value.hashes.every(hash => /^[0-9a-f]{16}$/.test(hash))
    && value.layout?.length === layoutSize ** 2 && value.edges?.length === layoutSize ** 2
    && value.colors?.length === palette.length;
}

export function comparePhotoAnalyses(first, second) {
  if (!isDescriptor(first) || !isDescriptor(second)) return null;
  const hashes = [];
  for (const a of [0, 2]) {
    for (const b of [0, 2]) {
      hashes.push(.62 * hashSimilarity(first.hashes[a], second.hashes[b]) + .38 * hashSimilarity(first.hashes[a + 1], second.hashes[b + 1]));
    }
  }
  const structure = Math.max(...hashes);
  const tonal = correlation(first.layout, second.layout);
  const detail = correlation(first.edges, second.edges);
  const color = Math.min(1, first.colors.reduce((sum, value, index) => sum + Math.sqrt(value * second.colors[index]), 0) / 1000);
  const visual = .57 * structure + .19 * tonal + .11 * detail + .13 * color;
  const sameModel = first.model?.id && first.model.id === second.model?.id;
  const cosine = sameModel ? vectorCosine(first.model.embedding, second.model.embedding) : null;
  if (cosine === null) return clamp(visual);
  const semantic = clamp((cosine - .42) / .58);
  const combined = .68 * visual + .32 * semantic;
  return clamp(Math.max(visual, combined));
}

const knownClasses = [
  [/backpack|purse|handbag|suitcase|mailbag|rucksack/, 'Bags'],
  [/laptop|notebook computer|desktop computer|keyboard|cellular telephone|cell phone|tablet computer|mouse, computer|ipod|monitor|remote control|hand-held computer/, 'Electronics'],
  [/headphone|earphone|loudspeaker|speaker box|microphone/, 'Audio'],
  [/keyring|key chain|keychain/, 'Keys'],
  [/calculator|abacus/, 'Calculators'],
  [/identity card|identification card|student id/, 'Student IDs'],
];

export async function suggestPhotoDetails(source) {
  const analysis = isDescriptor(source) ? source : await analyzePhoto(source);
  const candidate = analysis.model?.labels.find(label => label.probability >= .36);
  const color = analysis.dominantColor;
  if (!candidate) return { type: null, title: null, category: null, color, tags: color ? [color] : [] };
  const label = candidate.name.split(',')[0];
  const type = label[0].toUpperCase() + label.slice(1);
  const category = knownClasses.find(([pattern]) => pattern.test(candidate.name.toLowerCase()))?.[1] || 'Other';
  return { type, title: [color, label.toLowerCase()].filter(Boolean).join(' '), category, color, tags: [type, color].filter(Boolean) };
}
