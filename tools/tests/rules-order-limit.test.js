// حد الطلبات: طلبين بالكتير في اليوم لنفس رقم الموبايل (orderQuota/<موبايل>/s1|s2)
const test = require('node:test');
const assert = require('node:assert/strict');
let targaryen; try { targaryen = require('targaryen'); } catch (e) { }
if (!targaryen) { test('order limit rules (run "npm install" in tools/tests first)', { skip: true }, () => { }); return; }
const rules = require(process.env.RULES || '../../database.rules.json');
globalThis.FK_CONFIG = require('../../assets/js/config.js');
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;

const PHONE = '01094324500';
const T0 = Date.UTC(2026, 11, 13, 19, 0, 0); // 9 بالليل بتوقيت القاهرة
const DAY = O.cairoDay(T0);
const TS = { '.sv': 'timestamp' };
const order = (phone, slot) => ({ orderRef: 'FK-ABC123', customerName: 'تجربة', customerPhone: phone, quotaSlot: slot, status: 'new' });
const place = (db, id, slot, { phone = PHONE, day = DAY, now = T0, quotaPhone = phone, orderId = id } = {}) => db.as(null).update('/', {
  ['orders/' + id]: order(phone, slot),
  [`orderQuota/${quotaPhone}/${slot}`]: { order: orderId, day, at: TS }
}, now);
const apply = (db, id, slot, opts = {}) => {
  const now = opts.now || T0, phone = opts.phone || PHONE;
  return db.with({ data: db.root.$merge('/', { ['orders/' + id]: order(phone, slot), [`orderQuota/${phone}/${slot}`]: { order: id, day: opts.day || DAY, at: now } }, now) });
};
const fresh = () => targaryen.database(rules, { admins: { OWNER: true } }, T0);
const ok = (r, m) => assert.equal(r.allowed, true, m + '\n' + (r.info || ''));
const no = (r, m) => assert.equal(r.allowed, false, m);

test('Cairo day helper', () => {
  assert.equal(O.cairoDay(Date.UTC(2026, 11, 13, 21, 59)), O.cairoDay(Date.UTC(2026, 11, 13, 0, 0)));
  assert.equal(O.cairoDay(Date.UTC(2026, 11, 13, 22, 0)), O.cairoDay(Date.UTC(2026, 11, 13, 0, 0)) + 1); // نص الليل في القاهرة
  const c = O.todayCounts([{ phone: '+201094324500', at: T0 - 3600e3 }, { phone: '01000000000', at: T0 }, { phone: PHONE, at: T0 - 2 * 86400e3 }], PHONE, T0);
  assert.deepEqual(c, { device: 2, phone: 1 });
});

test('first and second order of the day are accepted, the third is refused', () => {
  let db = fresh();
  ok(place(db, '-Ordo100000000000000', 's1'), 'order 1 in slot 1');
  db = apply(db, '-Ordo100000000000000', 's1');
  no(place(db, '-Ordo200000000000000', 's1'), 'slot 1 is taken today');
  ok(place(db, '-Ordo200000000000000', 's2'), 'order 2 in slot 2');
  db = apply(db, '-Ordo200000000000000', 's2');
  for (const s of ['s1', 's2']) no(place(db, '-Ordo300000000000000', s), 'third order in ' + s);
  no(place(db, '-Ordo300000000000000', 's3'), 'no third slot');
});

test('a new Cairo day frees the slots', () => {
  let db = apply(apply(fresh(), '-Ordo100000000000000', 's1'), '-Ordo200000000000000', 's2');
  const tomorrow = T0 + 3 * 3600e3; // 12 بالليل عدّت
  ok(place(db, '-Ordo300000000000000', 's1', { now: tomorrow, day: DAY + 1 }), 'next day slot 1');
  no(place(db, '-Ordo300000000000000', 's1', { now: tomorrow, day: DAY }), 'cannot claim with yesterday day');
  no(place(db, '-Ordo300000000000000', 's1', { day: DAY + 1 }), 'cannot claim tomorrow early');
});

test('another phone has its own two orders', () => {
  const db = apply(apply(fresh(), '-Ordo100000000000000', 's1'), '-Ordo200000000000000', 's2');
  ok(place(db, '-Ordo300000000000000', 's1', { phone: '01012345678' }), 'other phone');
});

test('orders without a slot, or with tricks, are refused', () => {
  const db = fresh();
  no(db.as(null).write('/orders/-Ordo100000000000000', order(PHONE, 's1')), 'order without the quota entry');
  no(db.as(null).write('/orders/-Ordo100000000000000', { customerName: 'x' }), 'old style order');
  no(place(db, '-Ordo100000000000000', 's1', { quotaPhone: '01012345678' }), 'quota under another phone');
  no(place(db, '-Ordo100000000000000', 's1', { phone: '+201094324500' }), 'phone not normalized');
  no(place(db, '-Ordo100000000000000', 's1', { orderId: '-Ordo900000000000000' }), 'quota for another order');
  no(db.as(null).write('/orderQuota/' + PHONE + '/s1', { order: '-Ordo100000000000000', day: DAY, at: TS }, T0), 'burning a slot without an order');
  no(db.as(null).update('/', { ['orders/o1']: order(PHONE, 's1'), [`orderQuota/${PHONE}/s1`]: { order: '-Ordo100000000000000', day: DAY, at: T0 - 5 } }, T0), 'client-made time');
});

test('an existing order cannot be overwritten through a free slot', () => {
  const db = apply(fresh(), '-Ordo100000000000000', 's1');
  no(place(db, '-Ordo100000000000000', 's2'), 'reuse order id');
});

test('only the owner reads or resets the counters', () => {
  const db = apply(fresh(), '-Ordo100000000000000', 's1');
  no(db.as(null).read('/orderQuota'), 'stranger read');
  ok(db.as({ uid: 'OWNER' }).read('/orderQuota'), 'owner read');
  ok(db.as({ uid: 'OWNER' }).write('/orderQuota/' + PHONE, null), 'owner reset');
  no(db.as(null).write('/orderQuota/' + PHONE, null), 'stranger reset');
  ok(db.as({ uid: 'OWNER' }).write('/orders/-Ordo500000000000000', { customerName: 'من الورشة', customerPhone: PHONE }), 'owner manual order needs no slot');
});
