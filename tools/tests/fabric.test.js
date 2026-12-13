const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../../assets/js/fabric.js');

test('stand prices from the owner: 150×70 = 8,000, foldable 200×85 = 15,000', () => {
  assert.equal(F.standPrice({ stand: 'stand-70x150', qty: 1 }).total, 8000);
  assert.equal(F.standPrice({ stand: 'stand-85x200', qty: 1 }).total, 15000);
  assert.equal(F.standById('stand-85x200').foldable, true);
  assert.equal(F.standById('stand-70x150').foldable, false);
  assert.equal(F.standPrice({ stand: 'stand-70x150', qty: 3 }).total, 24000);
});
test('stand: bad input falls back safely', () => {
  assert.equal(F.standPrice({ stand: 'nope', qty: 'x' }).total, 8000);
  assert.equal(F.standPrice({ stand: 'stand-70x150', qty: 0 }).qty, 1);
});
test('double-sided frame is 10 cm, wall frames 5 and 8 cm', () => {
  assert.equal(F.STAND_DEPTH_CM, 10);
  assert.deepEqual(F.FRAMES.map(f => f.id), [5, 8]);
  assert.equal(F.frameById('8').id, 8);
  assert.equal(F.frameById(99).id, 5);
});
test('textile: 6,000 per m² (50 × 50 cm = 1,500, 2 × 3 m = 36,000)', () => {
  assert.equal(F.wallPrice({ w: 50, h: 50, qty: 1 }).total, 1500);
  assert.equal(F.wallPrice({ w: 100, h: 100, qty: 1 }).total, 6000);
  assert.equal(F.wallPrice({ w: 200, h: 100, qty: 1 }).total, 12000);
  assert.equal(F.wallPrice({ w: 300, h: 200, qty: 1 }).total, 36000);
  assert.equal(F.wallPrice({ w: 600, h: 300, qty: 1 }).total, 108000);
  assert.equal(F.wallPrice({ w: 150, h: 100, qty: 2 }).total, 18000);
});
test('textile: size stays within 6 m × 3 m and steps of 10 cm', () => {
  assert.deepEqual(F.wallSize(900, 500), { w: 600, h: 300 });
  assert.deepEqual(F.wallSize(10, -5), { w: 50, h: 50 });
  assert.deepEqual(F.wallSize('254', '1,26'), { w: 250, h: 50 });
  assert.deepEqual(F.wallSize('abc', 200), { w: 50, h: 200 });
  const p = F.wallPrice({ w: 1000, h: 1000, qty: 1 });
  assert.equal(p.w, 600); assert.equal(p.h, 300); assert.equal(p.m2, 18);
});
test('fit uses the cropped part and flags trimming', () => {
  const f = F.fit(1400, 3000, 70, 150);
  assert.equal(f.cropW, 1400); assert.equal(f.cropH, 3000); assert.equal(f.trimmed, false);
  assert.equal(Math.round(f.pxPerCm), 20);
  const wide = F.fit(4000, 3000, 70, 150);
  assert.equal(wide.cropH, 3000); assert.equal(wide.cropW, 1400); assert.equal(wide.trimmed, true);
});
test('quality bars differ for the stand and the wall', () => {
  assert.equal(F.quality(45, 'stand'), 'excellent');
  assert.equal(F.quality(30, 'stand'), 'good');
  assert.equal(F.quality(20, 'stand'), 'weak');
  assert.equal(F.quality(20, 'wall'), 'excellent');
  assert.equal(F.quality(12, 'wall'), 'good');
  assert.equal(F.quality(6, 'wall'), 'weak');
  assert.deepEqual(F.needPx(70, 150, 'stand'), { w: 2100, h: 4500 });
});
test('print file is never upscaled and stays phone-sized', () => {
  // small image: kept as is (cropped to the ratio)
  assert.deepEqual(F.printSize(1400, 3000, 70, 150), { w: 1400, h: 3000 });
  // huge image on the big stand: capped at 12 MP
  const big = F.printSize(20000, 40000, 85, 200);
  assert.ok(big.w * big.h <= F.MAX_PRINT_PX);
  assert.ok(Math.max(big.w, big.h) <= F.MAX_PRINT_SIDE);
  // 6 m × 1 m wall: the long side is capped at 8000
  const wall = F.printSize(30000, 5000, 600, 100, 40);
  assert.equal(wall.w, 8000); assert.equal(wall.h, 1333);
});
test('AI prompt carries the exact size and ratio', () => {
  const t = F.aiPrompt({ w: 300, h: 200, what: 'محل عطور', kind: 'wall' });
  assert.match(t, /300 سم عرض × 200 سم ارتفاع/);
  assert.match(t, /3:2/);
  assert.match(t, /محل عطور/);
  assert.match(F.aiPrompt({ w: 70, h: 150, kind: 'stand' }), /7:15/);
});
test('chunks split and join back', () => {
  const s = 'y'.repeat(2100);
  assert.equal(F.chunk(s, 1000).join(''), s);
  assert.equal(F.chunk(s, 1000).length, 3);
});
