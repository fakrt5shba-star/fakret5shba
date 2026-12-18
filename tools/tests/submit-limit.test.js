// الطلب التالت في نفس اليوم: الموقع (FK.submitOrder) مع قاعدة بيانات وهمية بتطبق القواعد الجديدة أو القديمة
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let targaryen; try { targaryen = require('targaryen'); } catch (e) { }
if (!targaryen) { test('submit limit (run "npm install" in tools/tests first)', { skip: true }, () => { }); return; }

const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const NEW_RULES = require('../../database.rules.json');
const OLD_RULES = JSON.parse(JSON.stringify(NEW_RULES));
delete OLD_RULES.rules.orderQuota;
OLD_RULES.rules.orders.$orderId['.write'] = "(!data.exists() && newData.exists()) || (auth != null && root.child('admins').child(auth.uid).val() === true)";

function fakeFirebase(rules, state) {
  let n = 0;
  const denied = () => Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });
  const ref = p => ({
    push: () => ({ key: ('-K' + (++n) + Math.random().toString(36).slice(2, 8) + '0000000000000000').slice(0, 20) }),
    once: async () => ({ val: () => (p === '.info/serverTimeOffset' ? 0 : null) }),
    on() { }, off() { },
    update: async raw => {
      const patch = JSON.parse(JSON.stringify(raw)); // من بيئة المتصفح الوهمي لكائنات عادية
      const r = state.db.as(null).update('/', patch, Date.now());
      state.calls.push({ keys: Object.keys(patch), allowed: r.allowed });
      if (!r.allowed) throw denied();
      state.db = state.db.with({ data: state.db.root.$merge('/', patch, Date.now()) });
    }
  });
  state.db = targaryen.database(rules, { admins: { OWNER: true } });
  state.calls = [];
  return { apps: [1], initializeApp() { }, database: () => ({ ref }) };
}

function loadSite(rules, shared = {}) {
  const store = shared.storage || (shared.storage = {});
  const el = () => ({ style: {}, classList: { add() { }, remove() { }, toggle() { } }, setAttribute() { }, appendChild() { }, addEventListener() { }, querySelector: () => null, querySelectorAll: () => [] });
  const document = { readyState: 'loading', documentElement: el(), body: el(), head: el(), referrer: '', addEventListener() { }, removeEventListener() { }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => el(), getElementsByTagName: () => [{ parentNode: { insertBefore() { } } }] };
  const win = {
    document, location: { pathname: '/neon', search: '', hash: '', href: 'https://fakret5shba.com/neon', origin: 'https://fakret5shba.com' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } },
    navigator: { userAgent: 'test' }, addEventListener() { }, matchMedia: () => ({ matches: false, addEventListener() { } }),
    setTimeout, clearTimeout, console, URLSearchParams, Date, JSON, Math, encodeURIComponent, Promise, TextEncoder, Uint8Array, Array, Object, String, Number,
    crypto: require('crypto').webcrypto, fetch: async () => ({ ok: true })
  };
  win.window = win; win.globalThis = win; win.self = win;
  const state = shared.state || (shared.state = {});
  if (!state.db || shared.newDb) win.firebase = fakeFirebase(rules, state); else win.firebase = shared.firebase;
  shared.firebase = win.firebase; shared.newDb = false;
  const ctx = vm.createContext(win);
  vm.runInContext(read('assets/js/config.js'), ctx);
  vm.runInContext(read('assets/js/orders.js'), ctx);
  vm.runInContext(read('assets/js/store.js'), ctx);
  return { FK: win.FK, state };
}
const order = (phone, i) => ({ data: { orderRef: 'FK-TEST0' + i, customerName: 'تجربة', customerPhone: phone, cartItems: [], note: 'x', timestamp: Date.now() }, tracking: { type: 'cart', items: [], total: 0, estimate: true, governorate: 'القاهرة' } });

test('new rules: two orders go in, the third from the same phone on another device is refused by the database', async () => {
  const shared = { newDb: true };
  let { FK, state } = loadSite(NEW_RULES, shared);
  await FK.submitOrder(order('01094324500', 1));
  await FK.submitOrder(order('01094324500', 2));
  // جهاز تاني (تخزين فاضي) بنفس الرقم
  ({ FK } = loadSite(NEW_RULES, { state, firebase: shared.firebase, storage: {} }));
  await assert.rejects(FK.submitOrder(order('01094324500', 3)), e => FK.isOrderLimit(e));
  assert.equal(Object.keys(state.db.root.$value().orders || {}).length, 2);
  // رقم تاني من الجهاز التاني يتقبل
  await FK.submitOrder(order('01012345678', 4));
  assert.equal(Object.keys(state.db.root.$value().orders || {}).length, 3);
});

test('same device: third order is stopped before touching the database (any phone)', async () => {
  const shared = { newDb: true };
  const { FK, state } = loadSite(NEW_RULES, shared);
  await FK.submitOrder(order('01094324500', 1));
  await FK.submitOrder(order('01012345678', 2));
  const before = state.calls.length;
  await assert.rejects(FK.submitOrder(order('01112345678', 3)), e => FK.isOrderLimit(e));
  assert.equal(state.calls.length, before, 'no write tried');
  assert.match(FK.orderLimitHTML(), /واتساب/);
});

test('old rules still live: orders keep working (falls back to the old save)', async () => {
  const shared = { newDb: true };
  const { FK, state } = loadSite(OLD_RULES, shared);
  const r = await FK.submitOrder(order('01094324500', 1));
  assert.ok(r.key);
  assert.equal(Object.keys(state.db.root.$value().orders || {}).length, 1);
  assert.equal(state.calls.at(-1).allowed, true);
});

test('a connection error is not shown as the daily limit', async () => {
  const shared = { newDb: true };
  const { FK, state } = loadSite(NEW_RULES, shared);
  shared.firebase.database = () => ({ ref: () => ({ push: () => ({ key: 'kx' }), once: async () => ({ val: () => 0 }), on() { }, off() { }, update: async () => { throw new Error('network'); } }) });
  await assert.rejects(FK.submitOrder(order('01094324500', 1)), e => !FK.isOrderLimit(e));
});

// استوديو Open/Closed: المفتاح رقم وقت (13 رقم) والموبايل في phone مش customerPhone
const ocOrder = (phone, i) => ({ key: String(1797550000000 + i), data: { id: 1797550000000 + i, orderRef: 'FK-OCTST' + i, name: 'تجربة', phone, notes: 'x', timestamp: Date.now() }, tracking: { type: 'studio', items: [{ name: 'لوحة 3D مفتوح/مغلق', qty: 1 }], total: 1100, estimate: false, governorate: 'القاهرة' } });

test('Open/Closed studio orders (phone field, time-number id) go in under the live rules, third same phone refused', async () => {
  const shared = { newDb: true };
  let { FK, state } = loadSite(NEW_RULES, shared);
  await FK.submitOrder(ocOrder('01094324500', 1));
  const saved = state.db.root.$value().orders['1797550000001'];
  assert.equal(saved.customerPhone, '01094324500');
  ({ FK } = loadSite(NEW_RULES, { state, firebase: shared.firebase, storage: {} }));
  await FK.submitOrder(ocOrder('01094324500', 2));
  ({ FK } = loadSite(NEW_RULES, { state, firebase: shared.firebase, storage: {} }));
  await assert.rejects(FK.submitOrder(ocOrder('01094324500', 3)), e => FK.isOrderLimit(e));
  assert.equal(Object.keys(state.db.root.$value().orders || {}).length, 2);
});
