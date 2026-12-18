// استوديو ستاندات الـQR وصفحة اللينكات: الأسعار وفحص اللينكات وقواعد قاعدة البيانات
const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../../assets/js/qr.js');
const QR = require('../../assets/js/vendor/qrcode.js');

test('prices come from the owner: 10x15 = 500, 15x20 = 600', () => {
  assert.deepEqual(Q.price({ size: '10x15', qty: 1 }), { unit: 500, qty: 1, total: 500 });
  assert.deepEqual(Q.price({ size: '15x20', qty: 3 }), { unit: 600, qty: 3, total: 1800 });
  assert.equal(Q.price({ size: 'nope', qty: 'x' }).total, 500);
});

test('only safe web links are accepted', () => {
  assert.equal(Q.normalizeUrl('instagram.com/fekra'), 'https://instagram.com/fekra');
  assert.equal(Q.normalizeUrl(' https://www.facebook.com/x?a=1 '), 'https://www.facebook.com/x?a=1');
  assert.equal(Q.normalizeUrl('wa.me/201094324500'), 'https://wa.me/201094324500');
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<b>', 'file:///etc/passwd', 'https://user:pw@evil.com', 'http://127.0.0.1/x', 'https://localhost/', 'https://a.com/"><script>', 'vbscript:x', '', 'hello world'])
    assert.equal(Q.normalizeUrl(bad), '', bad);
  assert.equal(Q.whatsappUrl('٠١٠٩٤٣٢٤٥٠٠'), 'https://wa.me/201094324500');
  assert.equal(Q.whatsappUrl('+20 109 432 4500'), 'https://wa.me/201094324500');
  assert.equal(Q.whatsappUrl('123'), '');
});

test('page names: format and reserved words', () => {
  assert.equal(Q.slugError('cafe-nour'), '');
  assert.notEqual(Q.slugError('ab'), '');
  assert.notEqual(Q.slugError('Cafe'), '');
  assert.notEqual(Q.slugError('-cafe'), '');
  assert.notEqual(Q.slugError('fekra-admin'), '');
  assert.notEqual(Q.slugError('instapay-pay'), '');
  assert.equal(Q.suggestSlug('Cafe Nour 2'), 'cafe-nour-2');
  assert.equal(Q.suggestSlug('كافيه نور'), '');
  assert.match(Q.makeKey(), Q.KEY_RE);
});

test('page payload is cleaned (no tags, max links, bad links dropped)', () => {
  const links = [{ t: '<b>انستا</b>', u: 'instagram.com/x' }, { t: 'x', u: 'javascript:alert(1)' }];
  for (let i = 0; i < 20; i++) links.push({ t: '', u: 'https://example.com/' + i });
  const p = Q.buildPage({ title: '  كافيه <نور>  ', bio: 'a'.repeat(300), links, logo: 'data:image/png;base64,xx', theme: 'evil' });
  assert.equal(p.title, 'كافيه نور');
  assert.equal(p.bio.length, 160);
  assert.equal(p.theme, 'dark');
  assert.equal(p.logo, undefined);
  const list = Q.linkList(p.links);
  assert.equal(list.length, Q.MAX_LINKS - 1);

  assert.ok(!/[<>]/.test(list[0].t));
  assert.ok(list.every(l => l.u.startsWith('https://')));
  assert.deepEqual(Q.pageProblems({ title: '', links: {} }).length, 2);
});

test('QR library encodes the page link', () => {
  const qr = QR(0, 'M'); qr.addData('https://fakret5shba.com/l/cafe-nour'); qr.make();
  assert.ok(qr.getModuleCount() >= 21);
});

// ---------- قواعد قاعدة البيانات ----------
let targaryen; try { targaryen = require('targaryen'); } catch (e) { }
if (!targaryen) { test('links page rules (run "npm install" in tools/tests first)', { skip: true }, () => { }); return; }
const rules = require(process.env.RULES || '../../database.rules.json');
const T0 = Date.UTC(2026, 11, 18, 10, 0, 0);
const KEY = 'AbCdEfGhJkLmNpQrStUvWxYz';
const page = (o = {}) => Object.assign({ title: 'كافيه نور', status: 'pending', order: '-Ordo100000000000000', createdAt: T0, updatedAt: T0, theme: 'dark', links: { l00: { t: 'انستجرام', u: 'https://instagram.com/x' } } }, o);
globalThis.FK_CONFIG = require('../../assets/js/config.js');
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;
const order = { orderRef: 'FK-ABC123', customerName: 'تجربة', customerPhone: '01094324500', status: 'new', quotaSlot: 's1' };
const TS = { '.sv': 'timestamp' };
const quota = id => ({ ['orderQuota/01094324500/s1']: { order: id, day: O.cairoDay(T0), at: TS } });
const fresh = () => targaryen.database(rules, { admins: { OWNER: true } }, T0);
const create = (db, o = {}, extra = {}) => db.as(null).update('/', Object.assign({
  'orders/-Ordo100000000000000': order, 'lp/cafe-nour': page(o), 'lpKey/cafe-nour': KEY
}, quota('-Ordo100000000000000'), extra), T0);
const ok = (r, m) => assert.equal(r.allowed, true, m + '\n' + (r.info || ''));
const no = (r, m) => assert.equal(r.allowed, false, m + '\n' + (r.info || ''));
const created = () => fresh().with({ data: { admins: { OWNER: true }, orders: { '-Ordo100000000000000': order }, lp: { 'cafe-nour': page() }, lpKey: { 'cafe-nour': KEY } } });
const edit = (db, o, key = KEY, at = T0 + 5000) => db.as(null).update('/', { 'lp/cafe-nour': page(Object.assign({ updatedAt: at }, o)), 'lpProof/cafe-nour': { k: key, at } }, at);

test('a links page is created only together with a new order, as pending', () => {
  ok(create(fresh()), 'page + key + order in one write');
  no(fresh().as(null).update('/', { 'lp/cafe-nour': page(), 'lpKey/cafe-nour': KEY }, T0), 'no order with it');
  no(create(fresh(), { status: 'active' }), 'customer cannot make it active');
  no(create(fresh(), {}, { 'lpKey/cafe-nour': 'short' }), 'weak key');
  no(create(fresh(), { links: { l00: { t: 'x', u: 'javascript:alert(1)' } } }), 'script link');
  no(create(fresh(), { links: { l00: { t: 'x', u: 'https://a.com/"><img src=x onerror=alert(1)>' } } }), 'html in link');
  no(create(fresh(), { evil: '<script>' }), 'unknown field');
  no(create(fresh(), { logo: 'data:image/svg+xml;base64,PHN2Zz4=' }), 'svg logo');
  no(fresh().as(null).update('/', Object.assign({ 'orders/-Ordo100000000000000': order, 'lp/Admin': page(), 'lpKey/Admin': KEY }, quota('-Ordo100000000000000')), T0), 'bad page name');
  no(fresh().as(null).update('/', Object.assign({ 'orders/-Ordo100000000000000': order, 'lp/cafe-nour': page() }, quota('-Ordo100000000000000')), T0), 'page without its key');
});

test('a taken name cannot be overwritten, keys cannot be read', () => {
  const db = created();
  no(db.as(null).update('/', Object.assign({ 'orders/-Ordo200000000000000': Object.assign({}, order, { quotaSlot: 's2' }), 'lp/cafe-nour': page({ order: '-Ordo200000000000000' }), 'lpKey/cafe-nour': 'ZZZZZZZZZZZZZZZZZZZZZZZZ', ['orderQuota/01094324500/s2']: { order: '-Ordo200000000000000', day: O.cairoDay(T0), at: TS } }), T0), 'name taken');
  no(db.as(null).read('/lpKey/cafe-nour'), 'key is secret');
  no(db.as(null).read('/lpKey'), 'keys list is secret');
  no(db.as(null).read('/lp'), 'pages list cannot be listed');
  ok(db.as(null).read('/lp/cafe-nour'), 'one page can be read by name');
});

test('only the key holder can edit, and cannot change status or order', () => {
  const db = created();
  ok(edit(db, { title: 'كافيه نور الجديد' }), 'edit with key');
  no(edit(db, { title: 'hacked' }, 'ZZZZZZZZZZZZZZZZZZZZZZZZ'), 'wrong key');
  no(db.as(null).update('/', { 'lp/cafe-nour/title': 'hacked', 'lp/cafe-nour/updatedAt': T0 + 1 }, T0 + 1), 'no proof');
  no(edit(db, { status: 'active' }), 'cannot activate itself');
  no(edit(db, { order: '-Other' }), 'cannot move to another order');
  no(db.as(null).write('/lp/cafe-nour', null, T0), 'cannot delete');
  // proof from an earlier edit doesn't work later
  const later = db.with({ data: db.root.$merge('/', { 'lpProof/cafe-nour': { k: KEY, at: T0 } }, T0) });
  no(later.as(null).update('/', { 'lp/cafe-nour/title': 'replay', 'lp/cafe-nour/updatedAt': T0 + 9000 }, T0 + 9000), 'old proof replay');
});

test('admin can activate, switch off and delete', () => {
  const db = created().as({ uid: 'OWNER' });
  ok(db.write('/lp/cafe-nour/status', 'active', T0), 'activate');
  ok(db.write('/lp/cafe-nour/status', 'off', T0), 'switch off');
  ok(db.write('/lp/cafe-nour', null, T0), 'delete');
});
