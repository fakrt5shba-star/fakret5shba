const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const P = require(path.join(root, 'assets/js/payproof.js'));

test('parseAmount reads Arabic and Latin digits', () => {
  assert.equal(P.parseAmount('١٬٢٥٠'), 1250);
  assert.equal(P.parseAmount('1,250 ج'), 1250);
  assert.equal(P.parseAmount(''), 0);
  assert.equal(P.parseAmount('abc'), 0);
});

test('fitSize keeps aspect and caps the long side', () => {
  assert.deepEqual(P.fitSize(3200, 1600, 1600), { w: 1600, h: 800 });
  assert.deepEqual(P.fitSize(500, 400, 1600), { w: 500, h: 400 });
});

test('buildProof keeps only safe fields', () => {
  const p = P.buildProof({ image: 'data:image/jpeg;base64,AAA', w: 10, h: 10, amount: '٧٠٠', method: 'InstaPay', from: '010' });
  assert.equal(p.amount, 700);
  assert.equal(p.method, 'InstaPay');
  assert.ok(typeof p.at === 'number');
});

test('orders.js: claimNote and inPayReview', () => {
  require(path.join(root, 'assets/js/orders.js'));
  const FKO = globalThis.FK_ORDERS;
  const note = FKO.claimNote({ amount: 700, method: 'InstaPay' });
  assert.match(note, /صورة تحويل/);
  assert.ok(note.length <= 300);
  assert.equal(FKO.inPayReview({ status: 'new', depositClaim: { at: 1 } }), true);
  assert.equal(FKO.inPayReview({ status: 'deposit_paid', depositClaim: { at: 1 } }), false);
  assert.equal(FKO.inPayReview({ status: 'canceled', depositClaim: { at: 1 } }), false);
  assert.equal(FKO.inPayReview({ status: 'new' }), false);
});
