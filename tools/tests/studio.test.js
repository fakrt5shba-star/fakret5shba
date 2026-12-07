const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.FK_CONFIG = require('../../assets/js/config.js');
const S = require('../../assets/js/studio.js');

test('price: 750 list, 150 off per piece, 600 each', () => {
  const p = S.price({ qty: 3, custom: false });
  assert.equal(p.list, 750); assert.equal(p.discount, 150); assert.equal(p.unit, 600);
  assert.equal(p.total, 1800); assert.equal(p.listTotal, 2250); assert.equal(p.customPending, false);
});
test('price: custom door is priced after the order', () => {
  assert.equal(S.price({ qty: 1, custom: true }).customPending, true);
});
test('price: bad quantity counts as 1', () => {
  assert.equal(S.price({ qty: 0, custom: false }).total, 600);
  assert.equal(S.price({ qty: 'x', custom: false }).total, 600);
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
