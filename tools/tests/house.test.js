const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../../assets/js/house.js');

test('more than 20 shapes, unique ids, known categories', () => {
  assert.ok(H.SHAPES.length > 20);
  assert.equal(new Set(H.SHAPES.map(s => s.id)).size, H.SHAPES.length);
  const cats = H.CATEGORIES.map(c => c.id).filter(id => id !== 'all');
  H.SHAPES.forEach(s => {
    assert.ok(cats.includes(s.cat), s.id);
    assert.match(s.path, /^M/, s.id);
    assert.ok(s.h > 20 && s.h <= 130, s.id);
  });
});
test('text box and nails stay inside each shape box', () => {
  H.SHAPES.forEach(s => {
    const [x, y, w, h] = s.box;
    assert.ok(x >= 0 && y >= 0 && x + w <= 100 && y + h <= s.h, s.id + ' box');
    [2, 4].forEach(n => {
      const [tx, ty, tw, th] = H.textBox(s.id, n);
      assert.ok(tx >= x && ty >= y && tx + tw <= x + w + 1e-9 && ty + th <= y + h + 1e-9, s.id + ' text ' + n);
      const spots = H.nailSpots(s.id, n);
      assert.equal(spots.length, n);
      spots.forEach(([nx, ny]) => {
        assert.ok(nx >= x && nx <= x + w && ny >= y && ny <= y + h, s.id + ' nail');
        assert.ok(nx < tx || nx > tx + tw, s.id + ' nail outside text');
      });
    });
  });
});
test('price follows the 20×30 reference (6 mm 1000, 8 mm 1250) by area', () => {
  assert.equal(H.platePrice(20, 30, 6), 1000);
  assert.equal(H.platePrice(20, 30, 8), 1250);
  // 40 cm classic: 40×36 cm
  const p6 = H.price({ shape: 'classic', w: 40, mm: 6, nails: 2, nail: 'silver' });
  const p8 = H.price({ shape: 'classic', w: 40, mm: 8, nails: 2, nail: 'silver' });
  assert.equal(p6.h, 36);
  assert.equal(p6.total, 2420);
  assert.equal(p8.total, 3020);
  assert.ok(p8.plate > p6.plate);
  assert.equal(p6.total % 5, 0);
});
test('nails, quantity and from price', () => {
  const base = H.price({ shape: 'modern', w: 40, mm: 8, nails: 2, nail: 'silver', qty: 1 });
  const gold4 = H.price({ shape: 'modern', w: 40, mm: 8, nails: 4, nail: 'gold', qty: 1 });
  assert.equal(gold4.total - base.total, 4 * 30 - 2 * 10);
  assert.equal(H.price({ shape: 'modern', w: 40, mm: 8, nails: 2, nail: 'silver', qty: 3 }).total, base.unit * 3);
  assert.equal(H.fromPrice(), 970);
});
test('width is clamped and height never passes the limit', () => {
  assert.equal(H.size('classic', 5).w, H.MIN_W);
  H.SHAPES.forEach(s => {
    const sz = H.size(s.id, 999);
    assert.ok(sz.w <= H.MAX_W && sz.h <= H.MAX_H, s.id);
  });
});
test('ink never matches the plate', () => {
  assert.ok(!H.PLATE_INKS.black.includes('black'));
  assert.ok(!H.PLATE_INKS.clear.includes('white'));
  assert.equal(H.resolveInk('black', 'black'), H.PLATE_INKS.black[0]);
  assert.equal(H.resolveInk('clear', 'gold-mirror'), 'gold-mirror');
});
test('bad input falls back safely', () => {
  const p = H.price({ shape: 'nope', w: 'x', mm: 99, nails: 7, nail: '??', qty: -2 });
  assert.ok(p.total > 0);
  assert.equal(p.qty, 1);
});
