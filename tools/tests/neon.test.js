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

test('price = cost × 1.5 (neon to the next full metre, wiring + transformer, backing piece rounded to 25 cm per side), up to the next 50', () => {
  // 60×12.4 سم، 1.7 متر → 2 متر نيون 300 + سلك وترانس 900 + قطعة 75×25 أكريليك 8 ملي (6000 × 0.1875/2.6 = 433) = 1633 → ×1.5 = 2450
  const p = N.price({ meters: 1.7, backing: 'clear-shape', W: 60, H: 12.4 });
  assert.equal(p.unit, 2450);
  assert.deepEqual([p.cost.neonM, p.cost.piece, p.cost.neon, p.cost.wiring, p.cost.backing, p.cost.cost], [2, '75×25', 300, 900, 433, 1633]);
  assert.equal(N.price({ meters: 1.7, backing: 'black-rect', W: 60, H: 12.4 }).unit, 2450);
  assert.equal(N.price({ meters: 1.7, backing: 'gold-shape', W: 60, H: 12.4 }).unit, 2650);
  assert.equal(N.price({ meters: 1.7, backing: 'woodacr-shape', W: 60, H: 12.4 }).unit, 2200);
  assert.equal(N.price({ meters: 1.7, backing: 'wood-rect', W: 60, H: 12.4 }).unit, 1900);
  // 2.01 متر بيتقفل 3 متر
  assert.equal(N.cost({ meters: 2.01, backing: 'clear-shape', W: 60, H: 12 }).neonM, 3);
  assert.equal(N.cost({ meters: 3, backing: 'clear-shape', W: 60, H: 12 }).neonM, 3);
  // قطعة الخلفية: كل ضلع + 6 سم هامش لأقرب 25 لفوق
  assert.deepEqual(N.pieceCm(60, 12.4), { w: 75, h: 25 });
  assert.deepEqual(N.pieceCm(60, 24.2), { w: 75, h: 50 });
  assert.deepEqual(N.pieceCm(200, 60), { w: 225, h: 75 });
  // لما تكلفة المتر الشاملة أكبر من الخامات بتتحسب هي (خشب 350 × 12 متر = 4200 > خامات)
  const big = N.cost({ meters: 11.5, backing: 'wood-shape', W: 100, H: 30 });
  assert.equal(big.perMeter, 4200); assert.equal(big.cost, Math.max(big.materials, 4200));
  assert.equal(N.price({ meters: 1.7, backing: 'clear-shape', W: 60, H: 12.4, qty: 2 }).total, 4900);
  assert.equal(N.price({ meters: 0, backing: 'clear-rect', W: 60, H: 12 }).total, 0);
  // كل الخامات ليها سعر دلوقتي
  assert.ok(N.MATERIALS.every(m => m.rate != null && m.sheets.length));
  assert.equal(N.BACKINGS.length, 10);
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
