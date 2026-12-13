const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../../assets/js/lightbox.js');

test('prices match the price board (printing included)', () => {
  assert.deepEqual(L.TYPES.map(t => t.id), ['easy', 'magnetic']);
  const p = (type, size) => L.price({ type, size, qty: 1, extra: false }).total;
  assert.equal(p('easy', '40x60'), 2000); assert.equal(p('easy', '50x70'), 3000); assert.equal(p('easy', '100x70'), 5500);
  assert.equal(p('magnetic', '40x60'), 2200); assert.equal(p('magnetic', '50x70'), 3300); assert.equal(p('magnetic', '100x70'), 6000);
});
test('extra backlight print is 450 per square metre', () => {
  assert.equal(L.extraPrintPrice('40x60'), 110);
  assert.equal(L.extraPrintPrice('50x70'), 160);
  assert.equal(L.extraPrintPrice('100x70'), 315);
  const p = L.price({ type: 'easy', size: '50x70', qty: 2, extra: true });
  assert.equal(p.unit, 3160); assert.equal(p.total, 6320);
});
test('bad quantity or unknown size falls back safely', () => {
  assert.equal(L.price({ type: 'easy', size: '40x60', qty: 0 }).total, 2000);
  assert.equal(L.price({ type: 'nope', size: 'nope', qty: 'x' }).total, 2000);
});
test('no image is refused for its size: phone photos and small images are accepted', () => {
  assert.equal(L.fit(1080, 1350, '100x70', 'portrait').ok, true);
  assert.equal(L.fit(400, 600, '40x60', 'portrait').ok, true);
  assert.equal(L.anySizeFits(1024, 1536), true);
  assert.equal(L.anySizeFits(300, 300), true);
});
test('quality is only a gentle label: 15 px/cm is good, 30 is excellent', () => {
  assert.equal(L.quality(L.fit(600, 900, '40x60', 'portrait').pxPerCm), 'good');
  assert.equal(L.quality(L.fit(1200, 1800, '40x60', 'portrait').pxPerCm), 'excellent');
  assert.equal(L.quality(L.fit(400, 600, '40x60', 'portrait').pxPerCm), 'weak');
});
test('cropping counts: a wide image in a tall frame only uses its height', () => {
  // 4000×1800 in 40×60 portrait: the crop is 1200×1800 → just enough
  const f = L.fit(4000, 1800, '40x60', 'portrait');
  assert.equal(f.ok, true); assert.equal(f.cropW, 1200); assert.equal(f.cropH, 1800);
});
test('print file is capped at 40 px/cm and never upscaled', () => {
  assert.deepEqual(L.printSize(8000, 12000, '40x60', 'portrait'), { w: 1600, h: 2400 });
  assert.deepEqual(L.printSize(1300, 1950, '40x60', 'portrait'), { w: 1300, h: 1950 });
  assert.deepEqual(L.printSize(6000, 4000, '100x70', 'landscape'), { w: 4000, h: 2800 });
});
test('orientation follows the image', () => {
  assert.equal(L.bestOrientation(3000, 2000), 'landscape');
  assert.equal(L.bestOrientation(2000, 3000), 'portrait');
  assert.equal(L.bestOrientation(2000, 2000), 'portrait');
});
test('quality labels', () => {
  assert.equal(L.quality(45), 'excellent'); assert.equal(L.quality(20), 'good'); assert.equal(L.quality(10), 'weak');
});
test('dims swap with orientation', () => {
  assert.deepEqual(L.dims('100x70', 'portrait'), { w: 70, h: 100 });
  assert.deepEqual(L.dims('100x70', 'landscape'), { w: 100, h: 70 });
  assert.deepEqual(L.dims('40x60', 'landscape'), { w: 60, h: 40 });
});
test('chunks split a long string and join back', () => {
  const s = 'x'.repeat(2500);
  const parts = L.chunk(s, 1000);
  assert.deepEqual(parts.map(p => p.length), [1000, 1000, 500]);
  assert.equal(parts.join(''), s);
});
