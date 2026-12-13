const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../assets/js/print.js');

test('customer prices per square metre: fabric 650, backlight 450', () => {
  assert.equal(P.matById('fabric').perM2, 650);
  assert.equal(P.matById('backlight').perM2, 450);
  assert.equal(P.price({ material: 'fabric', w: 100, h: 100, qty: 1 }).total, 650);
  assert.equal(P.price({ material: 'backlight', w: 100, h: 100, qty: 1 }).total, 450);
  assert.equal(P.price({ material: 'fabric', w: 300, h: 200, qty: 1 }).total, 3900);
});
test('backlight frame sizes', () => {
  assert.equal(P.price({ material: 'backlight', w: 40, h: 60 }).total, 110);   // 0.24 m² × 450 = 108 → 110
  assert.equal(P.price({ material: 'backlight', w: 50, h: 70 }).total, 160);   // 157.5 → 160
  assert.equal(P.price({ material: 'backlight', w: 70, h: 100 }).total, 315);
});
test('quantity multiplies the unit price', () => {
  const p = P.price({ material: 'fabric', w: 85, h: 200, qty: 3 });
  assert.equal(p.m2, 1.7); assert.equal(p.unit, 1105); assert.equal(p.total, 3315);
});
test('size limits: at least 20 cm, longest side 6 m, shortest side 3 m', () => {
  assert.deepEqual(P.size(5, 5), { w: 20, h: 20 });
  assert.deepEqual(P.size(900, 100), { w: 600, h: 100 });
  assert.deepEqual(P.size(100, 900), { w: 100, h: 600 });
  assert.deepEqual(P.size(500, 400), { w: 500, h: 300 });
  assert.deepEqual(P.size('abc', ''), { w: 20, h: 20 });
});
test('unknown material falls back to fabric; bad qty to 1', () => {
  const p = P.price({ material: 'x', w: 100, h: 100, qty: 0 });
  assert.equal(p.material, 'fabric'); assert.equal(p.qty, 1);
});
test('height follows the image ratio', () => {
  assert.equal(P.heightForImage(100, 1080, 1350), 125);
  assert.equal(P.heightForImage(100, 0, 0), 100);
});
test('quality never blocks: it is only a label', () => {
  assert.equal(P.quality(5, 'backlight'), 'weak');
  assert.equal(P.quality(16, 'backlight'), 'good');
  assert.equal(P.quality(12, 'fabric'), 'good');
});
