// بيتأكد إن قواعد قاعدة البيانات بتحمي الأسعار والبيانات (targaryen = محاكي لقواعد Firebase Realtime Database)
const test = require('node:test');
const assert = require('node:assert/strict');
let targaryen; try { targaryen = require('targaryen'); } catch (e) { }
if (!targaryen) { test('database rules (run "npm install" in tools/tests first)', { skip: true }, () => { }); return; }
const rules = require(process.env.RULES || '../../database.rules.json');
const data = {
  admins: { OWNER: true },
  team: { T1: { name: 'محمود', active: true }, T2: { name: 'قديم', active: false } },
  orders: { o1: { orderRef: 'FK-AAAAAA', price: 1000, paid: 700, customerPhone: '010', status: 'deposit_paid' } },
  work: { o1: { ref: 'FK-AAAAAA', status: 'deposit_paid', name: 'أحمد', hasTracking: true } },
  tasks: { t1: { title: 'قص', assignee: 'T1', status: 'todo' }, t2: { title: 'لحام', assignee: 'OWNER', status: 'todo' } },
  tracking: { 'FK-AAAAAA': { status: 'deposit_paid', createdAt: 1, phoneHash: 'h' } },
  storeData: { products: [] }
};
const db = targaryen.database(rules, data);
const owner = db.as({ uid: 'OWNER' }), t1 = db.as({ uid: 'T1' }), t2 = db.as({ uid: 'T2' }), anon = db.as(null);
const ok = (r, msg) => assert.equal(r.allowed, true, msg + '\n' + (r.info || ''));
const no = (r, msg) => assert.equal(r.allowed, false, msg);

test('team member cannot read orders, prices, payments or the tracking list', () => {
  for (const p of ['/orders', '/orders/o1', '/orders/o1/price', '/orders/o1/paid', '/tracking', '/team', '/team/T2', '/admins']) no(t1.read(p), 'T1 read ' + p);
});
test('team member reads the workshop, tasks and own record', () => {
  for (const p of ['/work', '/tasks', '/team/T1']) ok(t1.read(p), 'T1 read ' + p);
});
test('closed account and strangers see nothing', () => {
  for (const p of ['/work', '/tasks', '/orders']) { no(t2.read(p), 'T2 read ' + p); no(anon.read(p), 'anon read ' + p); }
});
test('team member moves an order to "ready" everywhere in one save', () => {
  ok(t1.update('/', {
    'work/o1/status': 'ready', 'work/o1/statusHistory/ready': 5, 'work/o1/updatedAt': 5, 'work/o1/updatedBy': 'محمود',
    'orders/o1/status': 'ready', 'orders/o1/statusHistory/ready': 5, 'orders/o1/statusFlags': { pen: true, camera: true, truck: false }, 'orders/o1/orderState': 'active',
    'tracking/FK-AAAAAA/status': 'ready', 'tracking/FK-AAAAAA/history/ready': 5, 'tracking/FK-AAAAAA/updatedAt': 5
  }), 'team status update');
});
test('team member cannot touch money, cancel, deliver, or edit order details', () => {
  no(t1.write('/orders/o1/price', 1), 'price');
  no(t1.write('/orders/o1/paid', 0), 'paid');
  no(t1.write('/orders/o1/status', 'delivered'), 'delivered');
  no(t1.write('/orders/o1/status', 'canceled'), 'canceled');
  no(t1.write('/work/o1/name', 'x'), 'work name');
  no(t1.write('/work/o2/status', 'ready'), 'status on missing work');
  // (إنشاء طلب جديد مسموح لأي حد من زمان — ده فورم الطلب نفسه — فمش بنختبره هنا)
  no(t1.write('/tracking/FK-AAAAAA/paid', 0), 'tracking paid');
});
test('team member ticks only their own tasks and cannot create or delete tasks', () => {
  ok(t1.update('/tasks/t1', { status: 'done', doneAt: 5, doneBy: 'محمود' }), 'own task');
  no(t1.update('/tasks/t2', { status: 'done' }), 'someone else task');
  no(t1.write('/tasks/t9', { title: 'x', assignee: 'T1', status: 'todo' }), 'create task');
  no(t1.write('/tasks/t1', null), 'delete task');
  no(t1.write('/tasks/t1/title', 'x'), 'rename task');
});
test('closed account cannot change anything', () => {
  no(t2.write('/work/o1/status', 'ready'), 'closed status');
  no(t2.update('/tasks/t1', { status: 'done' }), 'closed task');
});
test('team member cannot make themselves owner or re-open their account', () => {
  no(t1.write('/admins/T1', true), 'admin'); no(t2.write('/team/T2/active', true), 'reopen'); no(t1.write('/team/T1/active', true), 'self');
});
test('owner can do everything', () => {
  for (const p of ['/orders', '/work', '/tasks', '/team', '/tracking']) ok(owner.read(p), 'owner read ' + p);
  ok(owner.write('/team/T3', { name: 'جديد', active: true }), 'add member');
  ok(owner.write('/work/o2', { ref: 'FK-BBBBBB', status: 'deposit_paid' }), 'activate');
  ok(owner.write('/tasks/t3', { title: 'x', assignee: 'T1', status: 'todo' }), 'task');
  ok(owner.write('/orders/o1/price', 1200), 'price');
});
test('customers can still place orders and see their own tracking (site keeps working)', () => {
  ok(anon.update('/', {
    'orders/-New1000000000000000': { orderRef: 'FK-BBBBBB', name: 'x', customerPhone: '01012345678', quotaSlot: 's1', status: 'new' },
    'orderQuota/01012345678/s1': { order: '-New1000000000000000', day: Math.floor((Date.now() + 7200000) / 86400000), at: { '.sv': 'timestamp' } },
    'tracking/FK-BBBBBB': { status: 'new', createdAt: 1, phoneHash: 'h2', items: [] }
  }), 'new order');
  ok(anon.read('/tracking/FK-AAAAAA'), 'public tracking');
  ok(anon.read('/storeData'), 'catalog');
  no(anon.write('/orders/o1/status', 'ready'), 'anon status');
});
test('order links: only the owner makes them, anyone with the 16-letter id reads one, nobody lists them', () => {
  const link = { title: 'لوحة نيون 60×30', qty: 1, price: 1200, createdAt: 5 };
  ok(owner.write('/orderLinks/AbCdEfGh23456789', link), 'owner creates link');
  no(anon.write('/orderLinks/AbCdEfGh23456789', link), 'stranger creates link');
  no(t1.write('/orderLinks/AbCdEfGh23456789', link), 'team creates link');
  no(owner.write('/orderLinks/short', link), 'bad id');
  no(owner.write('/orderLinks/AbCdEfGh23456789', { qty: 1 }), 'link without title');
  const db2 = targaryen.database(rules, Object.assign({}, data, { orderLinks: { AbCdEfGh23456789: link } }));
  ok(db2.as(null).read('/orderLinks/AbCdEfGh23456789'), 'customer reads own link');
  no(db2.as(null).read('/orderLinks'), 'stranger lists links');
  no(db2.as({ uid: 'T1' }).read('/orderLinks'), 'team lists links');
  no(db2.as(null).write('/orderLinks/AbCdEfGh23456789/price', 1), 'customer edits price');
});
test('a customer can place an order from a link (same create rule as every order form: one of the two daily slots)', () => {
  ok(anon.update('/', {
    'orders/-New1000000000000000': { orderType: 'link', orderRef: 'FK-BBBBBB', productName: 'x', customerPhone: '01012345678', quotaSlot: 's1', status: 'new' },
    'orderQuota/01012345678/s1': { order: '-New1000000000000000', day: Math.floor((Date.now() + 7200000) / 86400000), at: { '.sv': 'timestamp' } }
  }), 'create order');
});

// عداد زيارات الموقع (assets/js/proof.js): أي حد يقرا الرقم، وأي حد يزوّده 1 بس — محدش يكتب رقم من عنده
test('visit counter: anyone reads it and can only add exactly one', () => {
  const db3 = targaryen.database(rules, Object.assign({}, data, { stats: { visits: 41 } }));
  const a = db3.as(null);
  ok(a.read('/stats/visits'), 'read count');
  ok(a.write('/stats/visits', 42), '+1');
  no(a.write('/stats/visits', 43), '+2');
  no(a.write('/stats/visits', 100000), 'big jump');
  no(a.write('/stats/visits', 40), 'down');
  no(a.write('/stats/visits', null), 'delete');
  no(a.write('/stats/visits', '42'), 'text');
  no(a.write('/stats/other', 1), 'other path');
  no(a.read('/stats'), 'read whole stats');
  ok(targaryen.database(rules, data).as(null).write('/stats/visits', 1), 'first visit starts at 1');
});
