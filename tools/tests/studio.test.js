const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.FK_CONFIG = require('../../assets/js/config.js');
const S = require('../../assets/js/studio.js');

const DURING = Date.parse('2026-12-20T12:00:00+02:00');
const LAST_DAY = Date.parse('2027-01-10T23:59:00+02:00');
const AFTER = Date.parse('2027-01-11T00:00:00+02:00');
test('price: lit 1250, 150 off while the offer runs', () => {
  const p = S.price({ qty: 3, custom: false, lit: true, now: DURING });
  assert.equal(p.list, 1250); assert.equal(p.discount, 150); assert.equal(p.unit, 1100);
  assert.equal(p.total, 3300); assert.equal(p.listTotal, 3750); assert.equal(p.customPending, false); assert.equal(p.lit, true);
});
test('price: unlit 750, 150 off while the offer runs', () => {
  const p = S.price({ qty: 1, custom: false, lit: false, now: DURING });
  assert.equal(p.list, 750); assert.equal(p.unit, 600); assert.equal(p.lit, false);
});
test('price: discount still on the last day, gone after 10 January', () => {
  assert.equal(S.price({ qty: 1, lit: true, now: LAST_DAY }).discount, 150);
  const after = S.price({ qty: 1, lit: true, now: AFTER });
  assert.equal(after.discount, 0); assert.equal(after.unit, 1250);
  assert.equal(S.price({ qty: 1, lit: false, now: AFTER }).unit, 750);
});
test('price: lit by default', () => {
  assert.equal(S.price({ qty: 1, now: DURING }).list, 1250);
});
test('offer end label for the customer', () => {
  assert.equal(S.discountEndsLabel(), '10 يناير');
  assert.equal(S.discountActive(DURING), true); assert.equal(S.discountActive(AFTER), false);
});
test('price: custom door is priced after the order', () => {
  assert.equal(S.price({ qty: 1, custom: true, now: DURING }).customPending, true);
});
test('price: bad quantity counts as 1', () => {
  assert.equal(S.price({ qty: 0, custom: false, lit: false, now: DURING }).total, 600);
  assert.equal(S.price({ qty: 'x', custom: false, lit: false, now: DURING }).total, 600);
});
test('five colours: black, white, red, green, yellow', () => {
  assert.deepEqual(S.COLORS.map(c => c.label), ['أسود', 'أبيض', 'أحمر', 'أخضر', 'أصفر']);
});
test('three light colours, warm first', () => {
  assert.deepEqual(S.LIGHTS.map(l => l.id), ['warm', 'blue', 'green']);
});
test('text colour never equals its background', () => {
  assert.equal(S.resolveTextColor('white', 'white'), 'black');
  assert.equal(S.resolveTextColor('black', 'black'), 'white');
  assert.equal(S.resolveTextColor('red', 'red'), 'white');
  assert.equal(S.resolveTextColor('green', 'green'), 'white');
  assert.equal(S.resolveTextColor('red', 'black'), 'black');
  assert.equal(S.resolveTextColor('yellow', 'yellow'), 'black');
});
test('custom door lines: trimmed, max 20, empties dropped', () => {
  assert.deepEqual(S.customLines(' أحمد محمد ', '01012345678'), ['أحمد محمد', '01012345678']);
  assert.equal(S.customLines('x'.repeat(30), '')[0].length, 20);
  assert.deepEqual(S.customLines('', '  '), []);
  assert.deepEqual(S.customLines('', '0101'), ['0101']);
});
test('door words in Arabic, English, Russian, Italian', () => {
  const v = S.DOOR_WORDS.map(w => w.value);
  for (const w of ['PULL', 'PUSH', 'اسحب', 'ادفع', 'НА СЕБЯ', 'ОТ СЕБЯ', 'TIRARE', 'SPINGERE']) assert.ok(v.includes(w), w);
});
test('base words keep the old five and add Russian and Italian', () => {
  const v = S.BASE_WORDS.map(w => w.value);
  for (const w of ['مفتوح', 'مغلق', 'مغلق للصلاة', 'OPEN', 'CLOSED', 'ОТКРЫТО', 'ЗАКРЫТО', 'APERTO', 'CHIUSO']) assert.ok(v.includes(w), w);
  assert.deepEqual(v.slice(0, 5), ['مفتوح', 'مغلق', 'مغلق للصلاة', 'OPEN', 'CLOSED']);
});
test('door back face: opposite word by default, same text for custom, none stays none', () => {
  assert.equal(S.backDefault('PULL'), 'PUSH'); assert.equal(S.backDefault('PUSH'), 'PULL');
  assert.equal(S.backDefault('اسحب'), 'ادفع'); assert.equal(S.backDefault('ادفع'), 'اسحب');
  assert.equal(S.backDefault('НА СЕБЯ'), 'ОТ СЕБЯ'); assert.equal(S.backDefault('TIRARE'), 'SPINGERE');
  assert.equal(S.backDefault('CUSTOM'), S.DOOR_SAME); assert.equal(S.backDefault('NONE'), 'NONE');
  for (const w of S.DOOR_WORDS) assert.ok(S.DOOR_PAIRS[w.value], 'pair for ' + w.value);
});
test('door back lines: same as front, a word, or nothing', () => {
  assert.deepEqual(S.backLines('SAME', ['أحمد', '0101']), ['أحمد', '0101']);
  assert.deepEqual(S.backLines('ادفع', ['ادفع']), ['ادفع']);
  assert.deepEqual(S.backLines('NONE', ['PULL']), []);
});
