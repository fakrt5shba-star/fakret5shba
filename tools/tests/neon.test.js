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

test('price: base + neon length share + board area share, calibrated to the owner reference (1 m × 50 cm, 5 m neon)', () => {
  const at = (mat, m, W, H) => N.price({ meters: m, backing: `${mat}-rect`, W, H }).unit;
  // الأرقام المرجعية بالظبط
  assert.deepEqual(['clear', 'black', 'clear10', 'black10', 'woodacr', 'wood'].map(k => at(k, 5, 100, 50)), [6000, 6000, 7500, 7500, 2500, 1700]);
  // الشكل (مقصوص أو مستطيل) نفس السعر
  assert.equal(N.price({ meters: 5, backing: 'clear-shape', W: 100, H: 50 }).unit, 6000);
  // المقاس الأكبر بيغلى، بس أقل من نسبة الكبر (أساس ثابت) — زي Custom Neon
  const big = at('clear', 10, 200, 100);
  assert.ok(big > 12000 && big < 24000, String(big));
  // نيون أكتر على نفس المقاس = أغلى
  assert.ok(at('clear', 10, 100, 50) > at('clear', 5, 100, 50));
  // الترتيب: خشب < خشب + أكريليك < 8 ملي < 10 ملي
  const order = ['wood', 'woodacr', 'clear', 'clear10'].map(k => at(k, 3, 70, 30));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  // أقل سعر، والتقفيل لأقرب 50
  assert.equal(at('wood', 0.4, 20, 6), N.PRICING.minPrice);
  assert.equal(at('clear', 2.3, 57, 19) % 50, 0);
  // factor = 2 لو الأرقام تكلفة
  N.PRICING.factor = 2; assert.equal(at('clear', 5, 100, 50), 12000); N.PRICING.factor = 1;
  assert.equal(N.price({ meters: 5, backing: 'clear-shape', W: 100, H: 50, qty: 2 }).total, 12000);
  assert.equal(N.price({ meters: 0, backing: 'clear-rect', W: 60, H: 12 }).total, 0);
  assert.ok(N.MATERIALS.every(m => m.ref > 0));
  assert.equal(N.BACKINGS.length, 12);
  assert.equal(N.backingById('black-rect').label, 'أكريليك أسود 8 ملي مستطيل');
  assert.equal(N.backingById('clear10-shape').label, 'أكريليك شفاف 10 ملي مقصوص على شكل الكلام');
  // التطعيم الدهبي: على الأسود والخشب بس، ومش بيغيّر السعر
  assert.equal(at('wood-rect-gold'.split('-')[0], 5, 100, 50), 1700);
  assert.equal(N.price({ meters: 5, backing: 'wood-rect-gold', W: 100, H: 50 }).unit, 1700);
  assert.equal(N.price({ meters: 5, backing: 'black-shape-gold', W: 100, H: 50 }).unit, 6000);
  assert.equal(N.backingById('black-rect-gold').label, 'أكريليك أسود 8 ملي مستطيل + تطعيم ذهبي مراية');
  assert.equal(N.backingById('black-rect-gold').mat.edge, N.GOLD.edge);
  assert.equal(N.backingById('clear-rect-gold').id, 'clear-rect');
  assert.equal(N.backingById('woodacr-shape-gold').gold, false);
  assert.equal(N.materialById('black').edge, '#262626');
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
  near(N.logoPath(ring, w, h, 'center').len, 2 * Math.PI * 60, 4);
  // نص عادي (خط تخين حوالي 2% من المقاس) بياخد أوت لاين؛ رسم بقلم رفيع جدًا بس اللي على نص الخط
  assert.equal(N.suggestMode(ring, w, h), 'outline');
  const W = 900, hair = shape(W, W, (x, y) => { const r = Math.hypot(x - 450, y - 450); return r > 298.6 && r < 301.4; });
  assert.equal(N.suggestMode(hair, W, W), 'center');
});

// صورة RGBA من دالة لون لكل نقطة
const rgba = (w, h, f) => { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4); return d; };
const count = (bin, f, w) => { let n = 0; for (let i = 0; i < bin.length; i++) if (bin[i] && (!f || f(i % w, (i - i % w) / w))) n++; return n; };

test('logo ink: the drawing on a textured background, not the texture', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const w = 300, h = 200, ring = (x, y) => x >= 50 && x < 250 && y >= 50 && y < 150 && !(x >= 60 && x < 240 && y >= 60 && y < 140);
  const r = N.logoInk(rgba(w, h, (x, y) => { if (ring(x, y)) return [212, 170, 80, 255]; const n = Math.round(rnd() * 50 - 25); return [40 + n, 34 + n, 28 + n, 255]; }), w, h);
  assert.equal(r.mode, 'drawing');
  const inRing = count(r.bin, ring, w), all = count(r.bin);
  assert.ok(inRing > 0.95 * (200 * 100 - 180 * 80), `ring kept: ${inRing}`);
  assert.ok(all - inRing < 50, `texture dropped, stray ${all - inRing}`);
});

test('logo ink: a round badge with art inside lights the art, not the whole disc', () => {
  const w = 300, h = 300, disc = (x, y) => Math.hypot(x - 150, y - 150) < 140, art = (x, y) => (x >= 110 && x < 190 && y >= 120 && y < 135) || Math.abs(Math.hypot(x - 150, y - 150) - 100) < 5;
  const r = N.logoInk(rgba(w, h, (x, y) => !disc(x, y) ? [0, 0, 0, 0] : art(x, y) ? [220, 180, 90, 255] : [25, 22, 20, 255]), w, h);
  assert.equal(r.mode, 'inner');
  assert.ok(count(r.bin) < 0.3 * Math.PI * 140 * 140, 'not the whole disc');
  let artN = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (art(x, y)) artN++;
  assert.ok(count(r.bin, art, w) > 0.9 * artN, 'art kept');
  const N2 = N.logoPath(r.bin, w, h, 'outline').len; assert.ok(N2 > 2 * Math.PI * 100, 'neon follows the inner ring and bar');
});

test('logo ink: a one-colour transparent icon keeps its whole silhouette; tiny specks on white are dropped', () => {
  const w = 200, h = 200, sq = (x, y) => x >= 40 && x < 160 && y >= 40 && y < 160;
  const r = N.logoInk(rgba(w, h, (x, y) => sq(x, y) ? [30, 120, 220, 255] : [0, 0, 0, 0]), w, h);
  assert.equal(r.mode, 'shape');
  near(count(r.bin), 120 * 120, 2);
  const speck = (x, y) => (x === 10 && y === 10) || (x === 190 && y === 15);
  const r2 = N.logoInk(rgba(w, h, (x, y) => sq(x, y) || speck(x, y) ? [20, 20, 20, 255] : [255, 255, 255, 255]), w, h);
  assert.equal(count(r2.bin, speck, w), 0);
  near(count(r2.bin), 120 * 120, 2);
});

test('components: separate pieces are counted, biggest first', () => {
  const w = 60, h = 30, m = new Uint8Array(w * h);
  for (let y = 2; y < 12; y++) for (let x = 2; x < 22; x++) m[y * w + x] = 1; // 200
  for (let y = 15; y < 20; y++) for (let x = 30; x < 35; x++) m[y * w + x] = 1; // 25
  m[25 * w + 50] = 1; m[26 * w + 51] = 1; // diagonal touch = one piece
  const c = N.components(m, w, h);
  assert.deepEqual(c.map(p => p.area), [200, 25, 2]);
});

test('logo ink: a busy drawing keeps its main frame, circle and title and drops the scattered bits', () => {
  const w = 400, h = 300; let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const frame = (x, y) => (x >= 8 && x < 392 && y >= 8 && y < 292) && !(x >= 16 && x < 384 && y >= 16 && y < 284);
  const ring = (x, y) => { const d = Math.hypot(x - 140, y - 150); return d > 70 && d < 80; };
  const title = (x, y) => x >= 250 && x < 360 && y >= 220 && y < 250;
  const bits = []; for (let i = 0; i < 150; i++) bits.push([30 + Math.floor(rnd() * 330), 30 + Math.floor(rnd() * 230)]);
  const bit = (x, y) => bits.some(([bx, by]) => x >= bx && x < bx + 7 && y >= by && y < by + 3);
  const r = N.logoInk(rgba(w, h, (x, y) => frame(x, y) || ring(x, y) || title(x, y) ? [90, 50, 30, 255] : bit(x, y) ? [40, 120, 40, 255] : [240, 230, 205, 255]), w, h);
  assert.ok(r.detailed && r.simplified, 'busy drawing is flagged');
  const lit = (f) => { let a = 0, b = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) { b++; a += r.bin[y * w + x]; } return a / b; };
  assert.ok(lit(frame) > 0.9 && lit(ring) > 0.85 && lit(title) > 0.9, 'main shapes stay');
  const strayBits = bits.filter(([bx, by]) => !ring(bx, by) && !title(bx, by) && !frame(bx, by) && !ring(bx + 6, by + 2) && !title(bx + 6, by + 2));
  const leftOn = strayBits.filter(([bx, by]) => r.bin[(by + 1) * w + bx + 1]).length;
  assert.ok(leftOn < strayBits.length * 0.15, `scattered bits dropped (${leftOn}/${strayBits.length} left)`);
});

test('logo ink: a clean logo is not flagged as too detailed', () => {
  const w = 200, h = 200, sq = (x, y) => x >= 40 && x < 160 && y >= 40 && y < 160;
  const r = N.logoInk(rgba(w, h, (x, y) => sq(x, y) ? [20, 20, 20, 255] : [255, 255, 255, 255]), w, h);
  assert.equal(r.detailed, false);
});

test('backing fill: holes inside a ring are filled, outside stays empty', () => {
  const w = 100, h = 100, ring = shape(w, h, (x, y) => { const r = Math.hypot(x - 50, y - 50); return r > 30 && r < 36; });
  const f = N.fillHoles(ring, w, h);
  assert.equal(f[50 * w + 50], 1); assert.equal(f[0], 0); assert.equal(f[50 * w + 5], 0);
});

test('pricing: lowest price per material (wood 900, acrylic 1500) and acrylic starts at 40 cm wide', () => {
  const tiny = k => N.price({ meters: 0.3, backing: k + '-rect', W: 15, H: 10 }).unit;
  assert.deepEqual(['wood', 'woodacr', 'clear', 'black', 'clear10', 'black10'].map(tiny), [900, 900, 1500, 1500, 1500, 1500]);
  assert.deepEqual(['wood', 'woodacr', 'clear', 'black10'].map(k => N.clampWidthFor(30, k)), [30, 30, 40, 40]);
  assert.equal(N.clampWidthFor(90, 'clear'), 90);
  assert.equal(N.price({ meters: 5, backing: 'clear-rect', W: 100, H: 50 }).unit, 6000);
});
