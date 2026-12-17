const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../assets/js/photo-fix.js');

test('صورة صغيرة بتتكبر لحد 4 مرات بس', () => {
  assert.equal(P.scaleFor(500, 750, { minLong: 3000 }), 4);
  assert.equal(P.scaleFor(1000, 1500, { minLong: 3000 }), 2);
  assert.equal(P.scaleFor(4000, 3000, { minLong: 3000 }), 1);
});
test('صورة كبيرة أوي بتتصغر لحد الكانفاس', () => {
  const k = P.scaleFor(9000, 12000, {});
  assert.ok(9000 * 12000 * k * k <= P.MAX_AREA + 1);
  assert.ok(12000 * k <= P.MAX_LONG);
});
test('أقل ضلع مطلوب', () => {
  assert.equal(P.scaleFor(300, 900, { minShort: 600 }), 2);
});
test('صورة مظبوطة الإضاءة متتلمسش', () => {
  const h = new Uint32Array(256); for (let i = 0; i < 256; i++) h[i] = 10;
  assert.equal(P.toneLut(h), null);
});
test('صورة غامقة بتنور', () => {
  const h = new Uint32Array(256); for (let i = 5; i < 90; i++) h[i] = 10; h[200] = 2;
  const t = P.toneLut(h);
  assert.ok(t && t.dark);
  assert.ok(t.lut[40] > 60);
});
test('صورة باهتة الألوان بتتمد', () => {
  const h = new Uint32Array(256); for (let i = 90; i < 170; i++) h[i] = 10;
  const t = P.toneLut(h);
  assert.ok(t && t.flat);
  assert.ok(t.lut[100] < 100 && t.lut[165] > 165);
});
test('التحديد مابيلمسش الشفافية', () => {
  const w = 4, h = 4, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = (i / 4) % 2 ? 200 : 50; d[i + 3] = 77; }
  P.sharpen(d, w, h, 0.7, 3);
  for (let i = 3; i < d.length; i += 4) assert.equal(d[i], 77);
});
test('الموبايل بيشتغل بمقاس أصغر عشان الصورة تفتح', () => {
  const ph = P.limits(true), pc = P.limits(false);
  assert.ok(ph.maxArea < pc.maxArea && ph.sharpenMaxArea < pc.sharpenMaxArea);
  assert.ok(ph.maxArea <= 9000000);
  // صورة موبايل 1080×1350 على الموبايل بتتكبر بس من غير ما تعدي الحد
  const k = P.scaleFor(1080, 1350, { minLong: 3200, maxArea: ph.maxArea });
  assert.ok(1080 * 1350 * k * k <= ph.maxArea + 1);
  assert.ok(P.SAFE_AREA < ph.maxArea);
});
test('الدالة الأساسية مابترميش غلط على ملف مش صورة', async () => {
  const r = await P.improve({ name: 'a.txt', type: 'text/plain', size: 10 }, {});
  assert.ok(r.error);
});
