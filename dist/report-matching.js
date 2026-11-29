const minimumScore = 72;
const day = 24 * 60 * 60 * 1000;

const typeAliases = {
  wallet: 'wallet|billfold|purse|card holder|cardholder|محفظة|حافظة نقود',
  laptop: 'laptop|notebook computer|macbook|thinkpad|chromebook|لاب توب|لابتوب|حاسوب محمول|كمبيوتر محمول',
  tablet: 'tablet|ipad|تابلت|ايباد|جهاز لوحي',
  phone: 'mobile phone|smartphone|cell phone|iphone|galaxy phone|phone|هاتف|موبايل|ايفون|تليفون',
  earbuds: 'ear buds|earbud|earbuds|air pod|air pods|airpod|airpods|galaxy bud|buds|ايربودز|اير بودز|سماعة لاسلكية',
  headphones: 'headphones|headset|over ear|سماعات رأس|سماعة راس|هيدفون',
  keys: 'keyring|key ring|keychain|key chain|key fob|keys|key|مفاتيح|مفتاح|ميدالية مفاتيح',
  backpack: 'backpack|rucksack|school bag|حقيبة ظهر|شنطة ظهر|شنطة مدرسة',
  bag: 'bag|tote|handbag|satchel|شنطة|حقيبة',
  calculator: 'calculator|casio fx|آلة حاسبة|اله حاسبه|حاسبة',
  'id card': 'student id|identity card|student card|id card|campus id|university id|كارنيه الجامعة|كارنيه|بطاقة طالب|هوية طالب',
  charger: 'charger|charging brick|power adapter|شاحن|ادابتور',
  'power bank': 'power bank|portable battery|باور بانك|بطارية متنقلة',
  'water bottle': 'hydration bottle|water bottle|flask|thermos|bottle|زجاجة مياه|زجاجه مايه|ازازه مياه|زجاجة|ترمس',
  glasses: 'glasses|eyeglasses|spectacles|sunglasses|نظارة|نظاره شمسية',
  umbrella: 'umbrella|parasol|مظلة|شمسية',
  watch: 'watch|smartwatch|ساعة يد|ساعة ذكية|ساعة',
  ring: 'ring|خاتم|دبلة',
  bracelet: 'bracelet|اسوارة|اسورة|سوار',
  necklace: 'necklace|pendant|قلادة|سلسلة',
  notebook: 'notebook|notepad|journal|كشكول|دفتر',
  book: 'textbook|book|كتاب',
  jacket: 'jacket|hoodie|coat|cardigan|جاكيت|جاكت|سويت شيرت|هودي|معطف',
  pen: 'pen|stylus|apple pencil|digital pencil|قلم|قلم رقمي',
  'usb drive': 'usb drive|usb stick|flash drive|thumb drive|فلاشة|فلاش ميموري',
};

const colors = {
  black: 'black|jet black|اسود|سوداء',
  white: 'white|off white|ابيض|بيضاء|ivory',
  gray: 'gray|grey|space gray|charcoal|slate|رمادي|رصاصي|جراي',
  silver: 'silver|فضي|فضية',
  blue: 'blue|navy|sky blue|light blue|dark blue|ازرق|زرقاء|كحلي|لبني',
  red: 'red|burgundy|maroon|crimson|احمر|حمراء|نبيتي',
  green: 'green|olive|mint green|اخضر|خضراء|زيتي',
  pink: 'pink|rose pink|وردي|بينك|زهري',
  purple: 'purple|violet|lavender|بنفسجي|موف',
  brown: 'brown|tan|camel|بني|بنية',
  beige: 'beige|cream|بيج',
  orange: 'orange|برتقالي',
  yellow: 'yellow|اصفر|صفراء',
  gold: 'gold|golden|ذهبي',
  teal: 'teal|turquoise|فيروزي|تركواز',
};

const zones = {
  'computer science building': 'cs ai building|cs and ai building|cs building|computer science and ai building|computer science|cs lab|cs labs|faculty of computer science and ai|مبنى الحاسبات|مبني حاسبات|كلية حاسبات|حاسبات وذكاء اصطناعي|معامل حاسبات',
  'central library': 'central library|main library|library|المكتبة المركزية|مكتبة',
  'main cafeteria': 'main cafeteria|cafeteria|food court|cafeteria plaza|كافتيريا|كافيتريا|مطعم الجامعة',
  'engineering labs': 'engineering labs|engineering building|engineering lab|كلية الهندسة|معامل هندسة|مبنى هندسة',
  'student center': 'student center|student centre|مركز الطلاب|مركز الطلبه',
  'main gate': 'main gate|front gate|البوابة الرئيسية|بوابة رئيسية',
  'gate 2': 'gate 2|gate two|بوابة 2|بوابة تانية|البوابة الثانية',
  'sports complex': 'sports complex|outdoor courts|مجمع رياضي|ملاعب الجامعة',
};

const brandAliases = {
  apple: 'apple|macbook|iphone|ipad|airpods|ابل|آبل|ايفون|ايباد|ايربودز',
  samsung: 'samsung|galaxy|سامسونج|جالاكسي',
  lenovo: 'lenovo|thinkpad|لينوفو',
  casio: 'casio|كاسيو',
  sony: 'sony|سوني',
  jbl: 'jbl',
  anker: 'anker|انكر',
  dell: 'dell|ديل',
  hp: 'hp|hewlett packard',
  asus: 'asus|اسوس',
  huawei: 'huawei|هواوي',
  xiaomi: 'xiaomi|شاومي',
  microsoft: 'microsoft|surface pro|مايكروسوفت',
  logitech: 'logitech|لوجيتك',
};

const exclusions = 'lost found missing item report thing belongings please help if you your yours our mine theirs this that where when some very from with what a an the and or by at in on to for of is it was are have had has my we i near behind next after before around between yesterday today monday campus university floor building gate room area lab labs library cafeteria college faculty table bench entrance student students security desk picked left saw seen got went there here morning afternoon evening small large new good black white blue red gray grey green dark light color leather plastic kept safe inside outside note can any ملكي تم موجود مفقود ضاع ضاعت لقيت وجدت فقدت لسه حاجة شيء البحث قرب جنب عند مكان حرم جامعة كلية مبنى قاعة معمل دور ترابيزة طاولة باب مكتب امن اليوم امس الصبح بعد قبل بجوار داخل خارج معي انا في من علي الي هو هي ده دي ثم او و ب يا'.split(' ');
const genericClues = 'something anything nothing object stuff generic contact message detail details identify identifying description posted notice return returned dropped drop different same somewhere everywhere anywhere still both just maybe likely possibly kind sort look looks anyone someone everyone اغراض شغله عثرت حاجتي ساقط ممكن ياريت'.split(' ');

function normalize(value) {
  return String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) % 16))
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه').replace(/ـ/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().split(/\s+/)
    .map(word => /^[\u0600-\u06ff]+$/.test(word) ? word.replace(/^(?:وال|ال)(?=.{3,})/, '') : word)
    .join(' ');
}

function compileAliases(table) {
  return Object.entries(table).map(([key, values]) => [key, [...new Set(values.split('|').map(normalize))]]);
}

function mentions(value, alias) {
  return value && ` ${value} `.includes(` ${alias} `);
}

function findAliases(value, table) {
  return table.filter(([, aliases]) => aliases.some(alias => mentions(value, alias))).map(([key]) => key);
}

const typeLexicon = compileAliases(typeAliases);
const colorLexicon = compileAliases(colors);
const zoneLexicon = compileAliases(zones);
const brandLexicon = compileAliases(brandAliases);
const stopWords = new Set([...exclusions.map(normalize), ...genericClues.map(normalize), ...typeLexicon.flatMap(([, aliases]) => aliases.flatMap(alias => alias.split(' '))),
  ...colorLexicon.flatMap(([, aliases]) => aliases.flatMap(alias => alias.split(' ')))]);
const genericCategories = new Set(['other', 'miscellaneous', 'general', 'unknown', 'uncategorized', 'اخرى', 'اخري', 'غير مصنف'].map(normalize));
const categoryAliases = new Map([
  ['headphones', 'audio'], ['audio equipment', 'audio'], ['صوتيات', 'audio'],
  ['electronic', 'electronics'], ['devices', 'electronics'], ['الكترونيات', 'electronics'], ['اجهزه الكترونيه', 'electronics'],
  ['bags and backpacks', 'bags'], ['backpacks', 'bags'], ['حقائب', 'bags'], ['شنط', 'bags'],
  ['key', 'keys'], ['مفاتيح', 'keys'],
  ['student id', 'student ids'], ['id cards', 'student ids'], ['بطاقات طلاب', 'student ids'],
  ['calculator', 'calculators'], ['الات حاسبه', 'calculators'],
].map(([name, group]) => [normalize(name), group]));
const compatibleCategories = new Set(['audio|electronics']);
const compatibleTypes = new Set(['backpack|bag', 'earbuds|headphones']);
const nearbyColors = new Set(['black|gray', 'gray|silver', 'blue|teal', 'beige|brown', 'beige|white', 'gold|yellow', 'pink|purple']);
const productSpecifiers = [
  /\bmacbook (?:air|pro)(?: m\d{1,2})?\b/,
  /\biphone (?:se|\d{1,2})(?: pro max| pro| plus| mini)?\b/,
  /\bairpods (?:pro|max|\d{1,2})(?: \d(?:st|nd|rd|th)? gen)?\b/,
  /\bgalaxy [asz] ?\d{1,3}(?: ultra| plus| fe)?\b/,
  /\bthinkpad [a-z]\d{2,4}(?: gen \d{1,2})?\b/,
  /\bcasi?o? fx ?\d{2,4}[a-z]*\b/,
  /\bipad (?:mini|air|pro)(?: \d{1,2})?\b/,
  /\bwh ?1000xm\d\b/,
  /(?:^| )(?:ايفون|ايربودز) (?:اس اي|\d{1,2}|برو|ماكس)(?: برو ماكس| برو| بلس| ميني)?(?= |$)/u,
];

function singular(word) {
  if (/^[a-z]{4,}ies$/.test(word)) return word.slice(0, -3) + 'y';
  if (/^[a-z]{4,}s$/.test(word) && !/(?:ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function typeOf(value) {
  const recognized = findAliases(value, typeLexicon);
  const broader = { bag: 'backpack', phone: 'earbuds', notebook: 'laptop', ring: 'keys' };
  return recognized.filter(type => !recognized.includes(broader[type]));
}

function categoryOf(value) {
  const text = normalize(value);
  return text && !genericCategories.has(text) ? categoryAliases.get(text) || text : '';
}

function timeOf(report) {
  const raw = report.occurredAt ?? report.eventAt ?? report.dateTime ?? report.date
    ?? (report.status === 'lost' ? report.lastSeenAt ?? report.lostAt : report.foundAt);
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw < 1e11 ? raw * 1000 : raw;
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|[T ])/.test(raw)) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function wordsOf(text, locationWords = new Set()) {
  return new Set(text.split(' ').filter(word => word.length >= 3 && !stopWords.has(word) && !/^\d+$/.test(word))
    .map(singular).filter(word => !stopWords.has(word) && !locationWords.has(word)));
}

function intersection(left, right) {
  return [...left].filter(value => right.has(value));
}

function buildingOf(building) {
  return findAliases(building, zoneLexicon)[0] || building;
}

function safeAttrs(report) {
  return report.vision && typeof report.vision === 'object' ? report.vision : {};
}

function asText(values) {
  return normalize(values.flat(Infinity).filter(value => typeof value === 'string' || typeof value === 'number').join(' '));
}

function modelOf(text) {
  return productSpecifiers.map(pattern => text.match(pattern)?.[0].trim()).find(Boolean) || '';
}

function describe(report) {
  const attrs = safeAttrs(report);
  const title = normalize(report.title || report.name);
  const description = normalize(report.description);
  const building = normalize(report.building);
  const location = normalize(report.location);
  const all = `${title} ${description}`.trim();
  const typeHint = asText([report.type, report.itemType]);
  const suppliedTypes = typeOf(typeHint);
  const titleTypes = typeOf(title);
  const descriptionTypes = typeOf(description);
  const visionText = asText([attrs.type, attrs.tags, report.visionTags]);
  const visionTypes = typeOf(visionText);
  const types = suppliedTypes.length ? suppliedTypes : titleTypes.length ? titleTypes : descriptionTypes.length === 1 ? descriptionTypes : [];
  const enteredColorText = asText([report.color, report.colors]);
  const enteredColors = findAliases(enteredColorText, colorLexicon);
  const titleColors = findAliases(title, colorLexicon);
  const descriptionColors = findAliases(description, colorLexicon);
  const attributeColors = findAliases(asText([attrs.color, attrs.colors]), colorLexicon);
  const rawBrand = normalize(report.brand);
  const brands = findAliases(rawBrand || title || description, brandLexicon);
  if (rawBrand && !brands.length) brands.push(rawBrand);
  if (!brands.length) brands.push(...findAliases(description, brandLexicon));
  if (!brands.length) brands.push(...findAliases(normalize(attrs.brand), brandLexicon));
  const explicitModel = normalize(report.model);
  const namedModel = modelOf(asText([title, description, rawBrand]));
  const textModel = explicitModel || namedModel;
  const locationWords = new Set(`${building} ${location}`.split(' ').map(singular));
  return {
    title, building, location, types: new Set(types), visionTypes: new Set(visionTypes),
    buildingKey: buildingOf(building),
    mentionedZones: new Set(findAliases(`${location} ${description}`, zoneLexicon)),
    locationWords: wordsOf(location),
    titleWords: wordsOf(title, locationWords),
    detailWords: wordsOf(all, locationWords),
    category: categoryOf(report.category || attrs.category),
    colors: new Set(enteredColors.length ? enteredColors : titleColors.length ? titleColors : descriptionColors.length === 1 ? descriptionColors : attributeColors),
    strongColor: Boolean(enteredColors.length || titleColors.length === 1),
    brands: new Set(brands),
    brandExplicit: Boolean(rawBrand),
    model: textModel || normalize(attrs.model),
    modelTrusted: Boolean(textModel),
    modelKnown: Boolean(namedModel && (!explicitModel || explicitModel === namedModel)),
    modelExplicit: Boolean(explicitModel),
    time: timeOf(report),
  };
}

function categoryRelation(a, b) {
  if (!a || !b) return 'unknown';
  if (a === b) return 'same';
  return compatibleCategories.has([a, b].sort().join('|')) ? 'related' : 'different';
}

function colorRelation(left, right) {
  if (!left.colors.size || !right.colors.size) return 'unknown';
  if (intersection(left.colors, right.colors).length) return 'same';
  if ([...left.colors].some(a => [...right.colors].some(b => nearbyColors.has([a, b].sort().join('|'))))) return 'similar';
  return left.strongColor && right.strongColor ? 'different' : 'unknown';
}

function modelRelation(left, right) {
  if (!left.model || !right.model) return 'unknown';
  if (left.model === right.model) return 'same';
  if (left.modelExplicit && right.modelExplicit) return 'different';
  if (mentions(left.model, right.model) || mentions(right.model, left.model)) return 'similar';
  const leftFamily = left.model.split(' ')[0];
  const rightFamily = right.model.split(' ')[0];
  const sameFamily = leftFamily === rightFamily && (left.modelKnown && right.modelKnown || /\d/.test(left.model) || /\d/.test(right.model));
  return left.modelTrusted && right.modelTrusted && sameFamily ? 'different' : 'unknown';
}

function photoSimilarity(left, right, options) {
  if (!left.photoAnalysis || !right.photoAnalysis || typeof options.comparePhotos !== 'function') return null;
  try {
    const score = options.comparePhotos(left.photoAnalysis, right.photoAnalysis);
    return Number.isFinite(score) && score >= 0 && score <= 1 ? score : null;
  } catch {
    return null;
  }
}

function dateRelation(left, right) {
  if (left.time === null || right.time === null) return { points: 0 };
  const interval = (right.time - left.time) / day;
  if (interval < -0.75 || interval > 120) return { points: 0, incompatible: true };
  if (interval < -0.12) return { points: -6 };
  if (interval <= 1) return { points: 10, nearbyDate: true };
  if (interval <= 3) return { points: 7, nearbyDate: true };
  if (interval <= 10) return { points: 3 };
  if (interval > 45) return { points: -9 };
  return { points: 0 };
}

function locationRelation(left, right) {
  const sameBuilding = Boolean(left.buildingKey && left.buildingKey === right.buildingKey);
  const adjacent = Boolean(left.mentionedZones.has(right.buildingKey) || right.mentionedZones.has(left.buildingKey));
  const sharedLocations = intersection(left.locationWords, right.locationWords);
  const sameSpot = Boolean(left.location && left.location === right.location && (sharedLocations.length || /\d/.test(left.location)));
  const nearby = sameBuilding || adjacent || sharedLocations.length >= 2;
  return { sameBuilding, sameSpot, nearby, points: (sameBuilding ? 13 : adjacent ? 11 : 0) + (sameSpot ? 6 : sharedLocations.length > 0 ? Math.min(5, sharedLocations.length * 2) : 0) };
}

function identityOf(item) {
  const email = String(item.authorEmail || item.ownerEmail || item.reporterEmail || '').trim().toLowerCase();
  const id = String(item.authorId || item.ownerId || item.reporterId || '').trim();
  return { email, id };
}

function sameReporter(left, right) {
  const a = identityOf(left);
  const b = identityOf(right);
  if (a.email && b.email) return a.email === b.email;
  return Boolean(a.id && a.id === b.id);
}

function summarize(result) {
  if (result.evidence.some(entry => entry.kind === 'linked')) return 'A finder linked this report to your lost item.';
  const clues = result.evidence.filter(entry => ['photo', 'model', 'details', 'color', 'spot', 'location', 'time', 'brand', 'type'].includes(entry.kind)).slice(0, 3);
  return clues.map(entry => entry.label).join('. ') + '.';
}

function classifyPair(lost, found, left, right, options) {
  if (sameReporter(lost, found)) return null;
  const linked = Boolean(lost.id && String(found.matchItemId ?? '') === String(lost.id));
  const categories = categoryRelation(left.category, right.category);
  const colors = colorRelation(left, right);
  const models = modelRelation(left, right);
  const sharedTypes = intersection(left.types, right.types);
  const sharedBrands = intersection(left.brands, right.brands);
  const brandsConflict = left.brandExplicit && right.brandExplicit && !sharedBrands.length;
  const typesConflict = left.types.size && right.types.size && !sharedTypes.length;
  const typeFamily = [...left.types].some(type => [...right.types].some(other => (
    compatibleTypes.has([type, other].sort().join('|'))
  )));
  const dates = dateRelation(left, right);
  if (colors === 'different' || models === 'different' || brandsConflict || dates.incompatible || (typesConflict && !typeFamily)) return null;

  const place = locationRelation(left, right);
  const sharedTitle = intersection(left.titleWords, right.titleWords);
  const sharedDetail = intersection(left.detailWords, right.detailWords).filter(word => !sharedTitle.includes(word));
  const titleOrDetails = sharedTitle.length > 0 || sharedDetail.length > 0;
  const photo = photoSimilarity(lost, found, options);
  const photoSupport = photo !== null && photo >= .8;
  const strongPhoto = photo !== null && photo >= .9;
  const visualType = intersection(left.types, right.visionTypes).length
    || intersection(left.visionTypes, right.types).length
    || intersection(left.visionTypes, right.visionTypes).length;
  const profile = { linked, categories, colors, models, brands: sharedBrands, types: sharedTypes, typeFamily, typeContext: Boolean(visualType && photoSupport), dates, place, sharedTitle, sharedDetail, photo, strongPhoto };

  if (linked) return profile;
  if (categories === 'different' && !sharedTypes.length && !typeFamily && models !== 'same' && !strongPhoto) return null;
  if (sharedTypes.length || typeFamily) {
    const corroborated = titleOrDetails || models === 'same' || models === 'similar' || photoSupport
      || ((colors === 'same' || sharedBrands.length > 0) && (dates.nearbyDate || place.sameSpot));
    return corroborated ? profile : null;
  }
  if (strongPhoto && (place.nearby || dates.nearbyDate || categories === 'same' || colors === 'same' || visualType)) return profile;
  if (photoSupport && (visualType || titleOrDetails) && (categories === 'same' || place.nearby || dates.nearbyDate)) return profile;
  if (sharedTitle.length >= 2 || sharedDetail.length >= 3) return profile;
  if (sharedTitle.length === 1 && (place.nearby || dates.nearbyDate) && (colors === 'same' || categories === 'same' || sharedDetail.length > 0)) return profile;
  return null;
}

function evidenceFor(profile, lost, found) {
  const {
    linked, categories, colors, models, brands, types, typeFamily, typeContext, dates, place,
    sharedTitle, sharedDetail, photo,
  } = profile;
  const clues = [];
  function add(kind, label, points) {
    clues.push({ kind, label, points });
  }

  if (linked) add('linked', 'The finder selected your lost report', 0);
  if (photo >= .93) add('photo', 'Uploaded photos are highly similar', 35);
  else if (photo >= .8) add('photo', 'Uploaded photos share visual features', 24);
  if (models === 'same') add('model', 'The reported model matches', 13);
  else if (models === 'similar') add('model', 'The reports describe the same model family', 6);
  if (sharedTitle.length || sharedDetail.length) {
    add('details', 'The reports share identifying details', Math.min(16, sharedTitle.length * 6 + (sharedTitle.length ? 5 : 0)) + Math.min(13, sharedDetail.length * 4 + (sharedDetail.length ? 4 : 0)));
  }
  if (colors === 'same') add('color', 'The reported colors agree', 14);
  else if (colors === 'similar') add('color', 'The reported colors are similar', 6);
  if (place.nearby) {
    const location = [found.building, lost.building].find(value => typeof value === 'string' && value.trim());
    const summary = place.sameSpot ? 'The same campus spot was reported' : place.sameBuilding && location ? `Both reports name ${location}` : 'The reports mention nearby campus locations';
    add(place.sameSpot ? 'spot' : 'location', summary, place.points);
  }
  if (dates.nearbyDate) add('time', 'The reported times are close', dates.points);
  if (brands.length) add('brand', 'The reported brands agree', 8);
  if (categories === 'same') add('category', 'The reports use the same category', 8);
  else if (categories === 'related') add('category', 'The reports use related categories', 3);
  if (types.length) add('type', 'Both reports point to the same item type', 32);
  else if (typeFamily || typeContext) add('type', 'The item types are compatible', 23);
  return clues;
}

function ratePair(lost, found, left, right, options) {
  const profile = classifyPair(lost, found, left, right, options);
  if (!profile) return null;
  const evidence = evidenceFor(profile, lost, found);
  const matchPoints = evidence.reduce((total, clue) => total + clue.points, 0);
  const hasTypePoints = evidence.some(clue => clue.kind === 'type');
  const hasTimePoints = evidence.some(clue => clue.kind === 'time');
  const textAnchor = profile.sharedTitle.length === 1 ? 20 : 27;
  const identityPoints = hasTypePoints ? 0 : profile.strongPhoto ? 23 : textAnchor;
  const datePoints = hasTimePoints ? 0 : profile.dates.points;
  const total = 10 + identityPoints + matchPoints + datePoints;
  const adjusted = total > 88 ? 88 + 11 * (1 - Math.exp(-(total - 88) / 17)) : total;
  const score = profile.linked ? 97 + (profile.strongPhoto ? 2 : 0) : Math.max(0, Math.round(adjusted));
  const threshold = Number.isFinite(options.minimumScore) ? Math.max(60, Math.min(99, options.minimumScore)) : minimumScore;
  if (score < threshold) return null;
  const result = {
    score,
    linked: profile.linked,
    evidence: evidence.map(({ kind, label }) => ({ kind, label })),
    usesVision: evidence.some(clue => clue.kind === 'photo'),
  };
  return { ...result, summary: summarize(result) };
}

function statusOf(report) {
  return String(report?.status || '').toLowerCase();
}

/**
 * Compare a lost report to a found report using available evidence.
 * The returned score is a bounded similarity heuristic, not a probability.
 * A null result means the evidence was insufficient or contradictory.
 */
export function scoreReportPair(lost, found, options = {}) {
  if (statusOf(lost) !== 'lost' || statusOf(found) !== 'found' || (lost.id && lost.id === found.id)) return null;
  return ratePair(lost, found, describe(lost), describe(found), options);
}

function belongsTo(item, user) {
  const identity = identityOf(item);
  const email = String(user.email || '').trim().toLowerCase();
  const id = String(user.id || '').trim();
  if (identity.email && email) return identity.email === email;
  if (identity.id && id) return identity.id === id;
  return Boolean(item.own && user.name && normalize(user.name) === normalize(item.poster));
}

function isExampleReport(item) {
  const { email, id } = identityOf(item);
  return !email && !id;
}

function matchOrder(left, right) {
  return Number(left.isExample) - Number(right.isExample)
    || right.score - left.score
    || Number(right.linked) - Number(left.linked)
    || String(left.found).localeCompare(String(right.found))
    || String(left.lost).localeCompare(String(right.lost));
}

/**
 * Rank open matches for the current student's lost reports.
 * Each found report is represented once. A close tie can be withheld unless
 * the finder linked a report directly or stronger evidence resolves the tie.
 */
export function smartMatches(state, options = {}) {
  if (!state?.user || !Array.isArray(state.items)) return [];
  const dismissed = new Set(Array.isArray(state.dismissed) ? state.dismissed.map(String) : []);
  const open = state.items.filter(item => item?.id && !item.closed && !state.completed?.[item.id]);
  const lost = open.filter(item => statusOf(item) === 'lost' && belongsTo(item, state.user))
    .map(item => ({ item, details: describe(item) }));
  const found = open.filter(item => statusOf(item) === 'found' && !belongsTo(item, state.user) && !dismissed.has(String(item.id)));
  if (!lost.length || !found.length) return [];

  const suggestions = [];
  for (const finding of found) {
    const details = describe(finding);
    const matches = lost.flatMap(({ item, details: missing }) => {
      if (String(item.id) === String(finding.id) || dismissed.has(`${item.id}:${finding.id}`)) return [];
      const result = ratePair(item, finding, missing, details, options);
      if (!result) return [];
      return [{
        ...result,
        found: finding.id,
        lost: item.id,
        lostTitle: item.title || item.name || 'Lost item',
        foundTitle: finding.title || finding.name || 'Found item',
        isExample: isExampleReport(item) && isExampleReport(finding),
      }];
    }).sort(matchOrder);
    const [best, next] = matches;
    if (!best) continue;
    if (next && best.isExample === next.isExample && !best.linked && best.score - next.score < 4) continue;
    suggestions.push(best);
  }
  return suggestions.sort(matchOrder);
}
