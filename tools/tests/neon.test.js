const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../../assets/js/neon.js');

const shape = (w, h, f) => { const b = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) b[y * w + x] = 1; return b; };
const near = (got, want, pct) => assert.ok(Math.abs(got / want - 1) <= pct / 100, `${got.toFixed(1)} vs ${want.toFixed(1)} (±${pct}%)`);

test('tube length follows the centre of the stroke: bars, rings, slanted lines', () => {
  near(N.tubeLength(shape(140, 40, (x, y) => x >= 20 && x < 120 && y >= 15 && y < 24), 140, 40).len, 100, 3);
  for (const [R, t] of [[40, 8], [80, 14], [120, 10]]) {
    const w = 2 * R + 60;
    near(N.tubeLength(shape(w, w, (x, y) => { const r = Math.hypot(x - R - 30, y - R - 30); return r > R - t / 2 && r < R + t / 2; }), w, w).len, 2 * Math.PI * R, 3);
  }
  for (const a of [15, 30, 45, 60]) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    near(N.tubeLength(shape(400, 400, (x, y) => { const u = (x - 50) * c + (y - 50) * s, v = -(x - 50) * s + (y - 50) * c; return u > 0 && u < 300 && Math.abs(v) < 4; }), 400, 400).len, 300, 3);
  }
});

test('price = metres × rate of the backing, rounded to 10, times quantity', () => {
  assert.deepEqual(N.price({ meters: 2.37, backing: 'clear-shape' }), { unit: 1540, total: 1540, qty: 1, rate: 650, meters: 2.37 });
  assert.equal(N.price({ meters: 5, backing: 'black-shape' }).total, 2500);
  assert.equal(N.price({ meters: 5, backing: 'clear-rect' }).total, 3250);
  assert.equal(N.price({ meters: 2.37, backing: 'black-rect', qty: 2 }).total, 2380);
  assert.equal(N.price({ meters: 0, backing: 'clear-rect' }).total, 0);
  // ذهبي مراية وخشب: السعر لسه بيتأكد مع العميل
  assert.equal(N.price({ meters: 3, backing: 'gold-shape' }).quote, true);
  assert.equal(N.price({ meters: 3, backing: 'wood-rect' }).total, null);
  assert.equal(N.BACKINGS.length, 8);
  assert.equal(N.backingById('black-rect').label, 'أكريليك أسود 8 ملي مستطيل');
});

test('real size from the on-screen measure; small letters and tall signs are refused', () => {
  const m = { lenPx: 3000, inkW: 1000, inkH: 300, lineH: [300] };
  const d = N.dims(m, 60);
  assert.equal(d.W, 60); assert.equal(d.H, 18); assert.equal(d.meters, Math.round(3000 * 0.06 / 100 * N.LENGTH_FACTOR * 100) / 100);
  assert.equal(N.check(d).ok, true);
  const small = N.dims({ lenPx: 3000, inkW: 1000, inkH: 300, lineH: [60] }, 60);
  assert.equal(N.check(small).ok, false);
  assert.ok(N.minWidthFor({ lenPx: 3000, inkW: 1000, inkH: 300, lineH: [60] }, 60) >= 84);
  assert.equal(N.check(N.dims({ lenPx: 3000, inkW: 100, inkH: 300, lineH: [300] }, 60)).ok, false);
  assert.equal(N.clampWidth(5), N.SIZE.min); assert.equal(N.clampWidth(999), N.SIZE.max);
});

test('fonts are neon fonts only, each with an Arabic fallback; text keeps 3 lines max', () => {
  assert.ok(N.FONTS.length >= 16);
  N.FONTS.forEach(f => assert.match(f.css, /^'FKN [^']+', 'FKN Lemonada', sans-serif$/));
  assert.deepEqual(N.cleanLines('  Hello   world \n\n فكرة \n a \n b'), ['Hello world', 'فكرة', 'a']);
});

test('logo: neon on the outline of a solid shape, or on the centre of thin lines', () => {
  const w = 200, h = 200, sq = shape(w, h, (x, y) => x >= 50 && x < 150 && y >= 50 && y < 150);
  near(N.logoPath(sq, w, h, 'outline').len, 400, 4);
  assert.equal(N.suggestMode(sq, w, h), 'outline');
  const ring = shape(w, h, (x, y) => { const r = Math.hypot(x - 100, y - 100); return r > 58 && r < 62; });
  assert.equal(N.suggestMode(ring, w, h), 'center');
  near(N.logoPath(ring, w, h, 'center').len, 2 * Math.PI * 60, 4);
});
