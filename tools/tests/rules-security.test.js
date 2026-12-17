// هجمات معروفة على قاعدة البيانات: رقم طلب فيه كود، بيانات ضخمة، ملفات طباعة بمفاتيح غريبة
const test = require('node:test');
const assert = require('node:assert/strict');
let targaryen; try { targaryen = require('targaryen'); } catch (e) { }
if (!targaryen) { test('security rules (run "npm install" in tools/tests first)', { skip: true }, () => { }); return; }
const rules = require(process.env.RULES || '../../database.rules.json');

const PHONE = '01094324500';
const T0 = Date.UTC(2026, 11, 17, 10, 0, 0);
const DAY = Math.floor((T0 + 7200000) / 86400000);
const GOOD = '-SecTestOrderKey0001';
const fresh = () => targaryen.database(rules, { admins: { OWNER: true } }).with({ debug: false });
const order = (extra) => Object.assign({ orderRef: 'FK-ABC123', customerName: 'تجربة', customerPhone: PHONE, quotaSlot: 's1', status: 'new' }, extra || {});
const place = (db, id, extra, now = T0) => db.as(null).update('/', {
  ['orders/' + id]: order(extra),
  [`orderQuota/${PHONE}/s1`]: { order: id, day: DAY, at: now }
}, now);

test('a normal order with a normal key still goes in', () => {
  assert.equal(place(fresh(), GOOD).allowed, true);
});
test('Open/Closed studio order (key is a 13-digit time number) still goes in', () => {
  assert.equal(place(fresh(), '1797490000000').allowed, true);
  assert.equal(place(fresh(), '17974900000001').allowed, false);
});
test('an order key with code in it is refused (it would run in the owner page)', () => {
  for (const bad of ["x');alert(1);//00000", '<img src=x onerror=1>', 'short', "-AAAAAAAAAAAAAAAAAA'"]) {
    assert.equal(place(fresh(), bad).allowed, false, bad);
  }
});
test('huge text in an order is refused', () => {
  assert.equal(place(fresh(), GOOD, { customerName: 'x'.repeat(201) }).allowed, false, 'name');
  assert.equal(place(fresh(), GOOD, { address: 'x'.repeat(1001) }).allowed, false, 'address');
  assert.equal(place(fresh(), GOOD, { note: 'x'.repeat(4001) }).allowed, false, 'note');
  assert.equal(place(fresh(), GOOD, { customerName: { nested: 'x' } }).allowed, false, 'name must be text');
});
test('the owner can still write any order (manual orders, old orders)', () => {
  assert.equal(fresh().as({ uid: 'OWNER' }).write('/orders/old-key', { customerName: 'x'.repeat(500) }).allowed, true);
});
test('tracking record: fields have sane sizes', () => {
  const t = { status: 'new', createdAt: 1, phoneHash: 'h', items: [{ name: 'لوحة', qty: 1 }], governorate: 'الجيزة' };
  const db = fresh();
  assert.equal(db.as(null).write('/tracking/FK-ABC123', t).allowed, true, 'normal');
  assert.equal(db.as(null).write('/tracking/FK-ABC123', Object.assign({}, t, { phoneHash: 'x'.repeat(500) })).allowed, false, 'hash');
  assert.equal(db.as(null).write('/tracking/FK-ABC123', Object.assign({}, t, { items: [{ name: 'x'.repeat(121), qty: 1 }] })).allowed, false, 'item name');
  assert.equal(db.as(null).write('/tracking/FK-ABC123', Object.assign({}, t, { governorate: 'x'.repeat(101) })).allowed, false, 'governorate');
});
test('print files: only order-style keys and real order numbers', () => {
  const meta = { orderRef: 'FK-ABC123', chunks: 1, mime: 'image/jpeg', w: 10, h: 10, at: 1 };
  const db = fresh();
  assert.equal(db.as(null).write('/printFiles/' + GOOD + '/meta', meta).allowed, true, 'normal key');
  assert.equal(db.as(null).write('/printFiles/' + GOOD + '-front/meta', meta).allowed, true, 'fabric front');
  assert.equal(db.as(null).write('/printFiles/' + GOOD + '-logo/meta', meta).allowed, true, 'textile logo');
  assert.equal(db.as(null).write('/printFiles/anything/meta', meta).allowed, false, 'random key');
  assert.equal(db.as(null).write('/printFiles/' + GOOD + '/meta', Object.assign({}, meta, { orderRef: 'hello' })).allowed, false, 'bad order number');
});
test('strangers still cannot read orders, payment screenshots, print files or quotas', () => {
  const db = fresh();
  for (const p of ['/orders', '/printFiles', '/orderQuota', '/tracking', '/team', '/admins', '/activity', '/teamRequests']) {
    assert.equal(db.as(null).read(p).allowed, false, p);
  }
});
