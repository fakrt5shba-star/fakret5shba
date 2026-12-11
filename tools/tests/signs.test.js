const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../../assets/js/signs.js');

const line = (o = {}) => Object.assign({ tpl: 'wc', size: '20x10', plate: 'acrylic-black', ink: 'gold-mirror', mount: 'tape', nail: 'silver', qty: 1 }, o);

test('size prices match the agreed table', () => {
  const p = id => G.lineTotal(line({ size: id })).total;
  assert.equal(p('20x10'), 300); assert.equal(p('30x20'), 550); assert.equal(p('30x40'), 900);
  assert.equal(p('50x60'), 1800); assert.equal(p('100x70'), 3500);
});
test('nails add 4 x the nail price; colour of plate/ink never changes the price', () => {
  const p = nail => G.lineTotal(line({ mount: 'nails', nail })).total;
  assert.equal(p('silver'), 340); assert.equal(p('silver-tall'), 380); assert.equal(p('gold'), 420); assert.equal(p('black'), 460);
  assert.equal(G.lineTotal(line({ plate: 'acrylic-blue', ink: 'acrylic-white' })).total, 300);
});
test('ink is never the same as the plate', () => {
  for (const m of G.MATERIALS) assert.notEqual(G.resolveInk(m.id, m.id), m.id);
  assert.equal(G.resolveInk('acrylic-black', 'acrylic-black'), 'gold-mirror');
  assert.equal(G.resolveInk('acrylic-white', 'gold-mirror'), 'gold-mirror');
});
test('6 small signs for the price of 5, across mixed designs; other sizes do not count', () => {
  const c = (...ls) => G.cartTotal(ls);
  assert.equal(c(line({ qty: 5 })).discount, 0);
  const six = c(line({ qty: 4 }), line({ tpl: 'toilet', qty: 2 }));
  assert.equal(six.freeCount, 1); assert.equal(six.discount, 300); assert.equal(six.total, 1500);
  assert.equal(c(line({ qty: 12 })).discount, 600);
  assert.equal(c(line({ size: '30x20', qty: 6 })).discount, 0);
});
test('templates all have a mask file and a category', () => {
  const fs = require('node:fs'), path = require('node:path');
  assert.ok(G.TEMPLATES.length >= 40);
  for (const t of G.TEMPLATES) {
    assert.ok(G.CATEGORIES.includes(t.cat), t.id);
    assert.ok(fs.existsSync(path.join(__dirname, '../../assets/img/signs', t.id + '.webp')), t.id);
  }
});
test('upload minimum side and chunking', () => {
  assert.equal(G.uploadOk(500, 2000), false); assert.equal(G.uploadOk(1200, 800), true);
  assert.deepEqual(G.chunk('abcdef', 4), ['abcd', 'ef']);
});
