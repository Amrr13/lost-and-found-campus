import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreReportPair, smartMatches } from '../dist/report-matching.js';
import { starterItems } from '../dist/data.js';

const user = { name: 'Amr Mohamed Taher', email: 'amr223101258@nmu.edu.eg', id: '223101258' };
const otherEmail = 'finder123456789@nmu.edu.eg';
const date = '2026-11-24T09:20:00+02:00';
const foundDate = '2026-11-24T11:25:00+02:00';

function report(status, fields = {}) {
  return {
    id: status + '-test',
    authorEmail: status === 'lost' ? user.email : otherEmail,
    status,
    ...fields,
  };
}

function pair(missing, finding, options) {
  return scoreReportPair(report('lost', missing), report('found', finding), options);
}

test('ranks new reports even when the item is outside the built-in vocabulary', () => {
  const match = pair({
    title: 'Missing graphite Kindle Paperwhite',
    description: '11th-generation e-reader with a blue ocean sticker on the back.',
    building: 'Central Library',
    location: 'Silent reading room 4',
    category: 'Electronics',
    date,
  }, {
    title: 'Found Kindle',
    description: 'Graphite Paperwhite. Blue ocean sticker with a whale.',
    building: 'Library',
    location: 'Silent reading room 4',
    date: foundDate,
    category: 'Electronics',
  });
  assert.ok(match.score >= 85);
  assert.ok(match.evidence.some(clue => clue.kind === 'details'));
  assert.ok(match.evidence.some(clue => clue.kind === 'spot'));
  assert.ok(match.evidence.some(clue => clue.kind === 'time'));
  assert.equal(match.usesVision, false);
});

test('does not match generic item type, color and building without corroboration', () => {
  assert.equal(pair({
    title: 'Black backpack',
    category: 'Bags',
    building: 'Main Gate',
  }, {
    title: 'Lost Black backpack',
    category: 'Bags',
    building: 'Main Gate',
  }), null);
});

test('generic title wording does not count as a distinctive item clue', () => {
  assert.equal(pair({
    title: 'Lost something black', category: 'Other', building: 'Central Library', date,
  }, {
    title: 'Found something black', category: 'Other', building: 'Central Library', date: foundDate,
  }), null);
});

test('recognizes an exact numbered campus spot as independent evidence', () => {
  const match = pair({
    title: 'Black backpack', category: 'Bags', building: 'Central Library', location: 'Table 7',
  }, {
    title: 'Black backpack', category: 'Bags', building: 'Central Library', location: 'Table 7',
  });
  assert.ok(match.evidence.some(clue => clue.kind === 'spot'));
});

test('matches Arabic terms, variant spellings and normalized Arabic colors', () => {
  const match = pair({
    title: 'الشنطة السوداء',
    description: 'فيها باتش قمر فضي',
    building: 'المكتبة المركزية',
    location: 'ترابيزة ٧',
    category: 'حقائب',
    date,
  }, {
    title: 'حقيبة ظهر سَوْداء',
    description: 'عليها ملصق قمر فضي',
    building: 'Central Library',
    location: 'ترابيزة 7',
    category: 'Bags',
    date: foundDate,
  });
  assert.ok(match.score >= 80);
  assert.ok(match.evidence.some(clue => clue.kind === 'color'));
  assert.ok(match.evidence.some(clue => clue.kind === 'details'));
});

test('matches across Arabic and English on type, color, campus zone and time', () => {
  const match = pair({
    title: 'المحفظة السوداء', building: 'المكتبة المركزية', date,
  }, {
    title: 'Black wallet', building: 'Central Library', date: foundDate,
  });
  assert.ok(match.score >= 72);
  assert.ok(match.evidence.some(clue => clue.kind === 'color'));
  assert.ok(match.evidence.some(clue => clue.kind === 'type'));
});

test('distinguishes conflicting Arabic model numbers', () => {
  assert.equal(pair({
    title: 'ايفون ١٣ اسود', building: 'Central Library', date,
  }, {
    title: 'ايفون ١٤ اسود', building: 'Central Library', date: foundDate,
  }), null);
});

test('rejects named product line differences and conflicting explicit model fields', () => {
  const location = { building: 'Central Library', category: 'Electronics', color: 'Gray' };
  assert.equal(pair(
    { ...location, title: 'Gray MacBook Air', date },
    { ...location, title: 'Gray MacBook Pro', date: foundDate },
  ), null);
  assert.equal(pair(
    { ...location, title: 'Gray MacBook laptop', model: 'MacBook Air M1', date },
    { ...location, title: 'Gray MacBook laptop', model: 'MacBook Air M2', date: foundDate },
  ), null);
});

test('rejects contradictory color, model, type, date and reporter', () => {
  const base = {
    title: 'red iPhone 13 Pro', category: 'Electronics', color: 'red', location: 'Table 7', building: 'Central Library', date,
    photoAnalysis: { tag: 'left' },
  };
  const same = { ...base, date: foundDate, photoAnalysis: { tag: 'right' } };
  assert.ok(pair(base, same));
  const noisy = [
    { ...same, title: 'blue iPhone 13 Pro', color: 'Blue' },
    { ...same, title: 'red iPhone 15 Pro' },
    { ...same, title: 'red Lenovo laptop' },
    { ...same, date: '2026-11-23T08:15:00+02:00' },
    { ...same, date: '2025-11-24T10:15:00+02:00' },
    { ...same, authorEmail: user.email.toUpperCase() },
  ];
  for (const outlier of noisy) {
    assert.equal(pair(base, outlier, { comparePhotos: () => .99 }), null, JSON.stringify(outlier));
  }
});

test('visual comparison can support weak report titles, with independent context', () => {
  const missing = { title: 'Lost object', date, building: 'Main Cafeteria', photoAnalysis: { value: 1 } };
  const finding = { title: 'Picked this up', date: foundDate, building: 'Main Cafeteria', photoAnalysis: { value: 2 } };
  let calls = 0;
  const match = pair(missing, finding, { comparePhotos: (...args) => {
    calls += 1;
    assert.deepEqual(args, [missing.photoAnalysis, finding.photoAnalysis]);
    return .96;
  } });
  assert.equal(calls, 1);
  assert.ok(match.score >= 85);
  assert.equal(match.usesVision, true);
  assert.ok(match.evidence.some(clue => clue.kind === 'photo'));
  assert.equal(pair(missing, finding, { comparePhotos: () => .62 }), null);
  assert.equal(pair(missing, finding, { comparePhotos: () => Infinity }), null);
  assert.equal(pair(missing, finding, { comparePhotos: () => { throw new Error('Corrupt photo descriptor'); } }), null);
  const noIndependentEvidence = { title: 'Found object', photoAnalysis: { value: 3 } };
  assert.equal(pair({ title: 'Lost object', photoAnalysis: { value: 4 } }, noIndependentEvidence, { comparePhotos: () => .98 }), null);
});

test('optional vision metadata cannot override a conflicting reported model or color', () => {
  const missing = { title: 'Red AirPods Pro', building: 'Central Library', date, vision: { model: 'AirPods Pro', color: 'red' } };
  const finding = { title: 'Blue AirPods Pro', color: 'Blue', building: 'Central Library', date: foundDate, vision: { model: 'AirPods Pro', color: 'red' } };
  assert.equal(pair(missing, finding), null);
});

test('gives a direct finder link priority without ignoring real contradictions', () => {
  const left = { id: 'my-lost', title: 'Something I lost' };
  const result = pair(left, { matchItemId: 'my-lost', title: 'I picked this up' });
  assert.equal(result.score, 97);
  assert.equal(result.linked, true);
  assert.ok(result.evidence.some(clue => clue.kind === 'linked'));
  assert.equal(pair({ ...left, color: 'Red' }, { matchItemId: 'my-lost', color: 'Blue' }), null);
});

test('preserves both seed examples from actual evidence and places a recent user match first', () => {
  const seeded = smartMatches({ user, items: starterItems });
  assert.deepEqual(seeded.map(match => match.found).sort(), ['airpods', 'wallet']);
  assert.ok(seeded.every(match => match.isExample && !match.usesVision && match.evidence.length > 0));

  const missing = report('lost', { title: 'Gold umbrella', date, location: 'Table 7', building: 'Central Library' });
  const finding = report('found', { title: 'Gold umbrella', date: foundDate, location: 'Table 7', building: 'Central Library' });
  const next = smartMatches({ user, items: [...starterItems, missing, finding] });
  assert.equal(next[0].found, finding.id);
  assert.equal(next[0].isExample, false);
  assert.ok(next[0].score < seeded[0].score);
});

test('does not surface another student’s lost reports or completed cases', () => {
  const missing = report('lost', { title: 'Gold umbrella', date, building: 'Central Library', authorEmail: 'other@uni.edu.eg' });
  const finding = report('found', { title: 'Gold umbrella', date: foundDate, building: 'Central Library' });
  assert.deepEqual(smartMatches({ user, items: [missing, finding] }), []);
  const mine = { ...missing, authorEmail: user.email.toUpperCase() };
  assert.equal(smartMatches({ user, items: [mine, finding] }).length, 1);
  assert.deepEqual(smartMatches({ user, items: [mine, finding], completed: { [mine.id]: true } }), []);
  assert.deepEqual(smartMatches({ user, items: [mine, { ...finding, closed: true }] }), []);
  assert.equal(scoreReportPair(finding, mine), null);
  assert.deepEqual(smartMatches({ items: [mine, finding] }), []);
});

test('honors pair-specific dismissals and legacy found-only dismissals', () => {
  const missing = report('lost', { title: 'Golden umbrella', date, building: 'Central Library' });
  const alternative = { ...missing, id: 'earlier-lost', date: '2026-11-22T09:20:00+02:00' };
  const finding = report('found', { title: 'Golden umbrella', date: foundDate, building: 'Central Library' });
  const state = { user, items: [missing, alternative, finding] };
  assert.equal(smartMatches(state).length, 0, 'near-tied reports are ambiguous before either is dismissed');
  const a = smartMatches({ ...state, dismissed: [missing.id + ':' + finding.id] });
  assert.equal(a[0].lost, alternative.id);
  assert.deepEqual(smartMatches({ ...state, dismissed: [finding.id] }), []);
  assert.equal(smartMatches({ ...state, items: [missing, alternative, { ...finding, matchItemId: missing.id }] })[0].lost, missing.id);
});
