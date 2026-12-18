// قواعد printFiles: العميل يرفع ملف الطباعة مرة واحدة، وصاحب الشغل بس اللي يقراه
const test = require('node:test');
const assert = require('node:assert/strict');
const targaryen = require('targaryen');
const rules = require('../../database.rules.json');

const ADMIN = { uid: 'owner1' };
const meta = { orderRef: 'FK-ABC123', chunks: 2, mime: 'image/jpeg', w: 1600, h: 2400, at: 1 };
const base = (extra) => targaryen.database(rules, Object.assign({ admins: { owner1: true } }, extra || {})).with({ debug: false });

test('anyone can create the meta once', () => {
  const db = base();
  assert.equal(db.write('printFiles/-Print10000000000000/meta', meta).allowed, true);
  const after = base({ printFiles: { '-Print10000000000000': { meta } } });
  assert.equal(after.write('printFiles/-Print10000000000000/meta', meta).allowed, false);
});
test('meta must be a jpeg with 1 to 24 chunks', () => {
  const db = base();
  assert.equal(db.write('printFiles/-Print10000000000000/meta', Object.assign({}, meta, { mime: 'text/html' })).allowed, false);
  assert.equal(db.write('printFiles/-Print10000000000000/meta', Object.assign({}, meta, { chunks: 30 })).allowed, false);
  assert.equal(db.write('printFiles/-Print10000000000000/meta', { orderRef: 'x' }).allowed, false);
});
test('chunks need the meta first, are write-once and size-limited', () => {
  assert.equal(base().write('printFiles/-Print10000000000000/c/0', 'abc').allowed, false);
  const db = base({ printFiles: { '-Print10000000000000': { meta } } });
  assert.equal(db.write('printFiles/-Print10000000000000/c/0', 'abc').allowed, true);
  assert.equal(db.write('printFiles/-Print10000000000000/c/24', 'abc').allowed, false);
  assert.equal(db.write('printFiles/-Print10000000000000/c/0', 123).allowed, false);
  assert.equal(db.write('printFiles/-Print10000000000000/c/0', 'x'.repeat(1000001)).allowed, false);
  const filled = base({ printFiles: { '-Print10000000000000': { meta, c: { 0: 'abc' } } } });
  assert.equal(filled.write('printFiles/-Print10000000000000/c/0', 'zzz').allowed, false);
});
test('only the owner reads or deletes print files', () => {
  const db = base({ printFiles: { '-Print10000000000000': { meta, c: { 0: 'abc' } } } });
  assert.equal(db.read('printFiles/-Print10000000000000').allowed, false);
  assert.equal(db.as(ADMIN).read('printFiles/-Print10000000000000').allowed, true);
  assert.equal(db.write('printFiles/-Print10000000000000', null).allowed, false);
  assert.equal(db.as(ADMIN).write('printFiles/-Print10000000000000', null).allowed, true);
});
test('orders and tracking rules still work as before', () => {
  const db = base();
  assert.equal(db.write('orders/o1', { a: 1 }).allowed, false); // من غير خانة الحد اليومي (rules-order-limit.test.js)
  assert.equal(db.read('orders').allowed, false);
  assert.equal(db.as(ADMIN).read('orders').allowed, true);
});
