// مساعد العميل (assets/js/helper.js): إمتى التذكير يظهر وبيقول إيه، ودليل الاستوديوهات
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../../assets/js/helper.js');

const NOW = Date.parse('2026-12-13T12:00:00Z');
const MIN = 60e3, HOUR = 3600e3;

test('first visit: reminder allowed on normal pages, never on quiet pages', () => {
  assert.equal(H.canRemind({}, NOW, 'home'), true);
  assert.equal(H.canRemind({}, NOW, 'neon'), true);
  for (const p of ['quote', 'order', 'track', 'privacy', 'contact', '404']) assert.equal(H.canRemind({}, NOW, p), false, p);
});

test('waits at least 4 minutes between reminders, even across pages', () => {
  const s = H.markShown({}, NOW);
  assert.equal(H.canRemind(s, NOW + 3 * MIN, 'products'), false);
  assert.equal(H.canRemind(s, NOW + 4 * MIN, 'products'), true);
});

test('at most 3 reminders a day, and the count starts again the next day', () => {
  let s = {};
  for (let i = 0; i < 3; i++) s = H.markShown(s, NOW + i * 10 * MIN);
  assert.equal(s.count, 3);
  assert.equal(H.canRemind(s, NOW + 2 * HOUR, 'home'), false);
  assert.equal(H.canRemind(s, NOW + 20 * HOUR, 'home'), true); // يوم جديد
  assert.equal(H.markShown(s, NOW + 20 * HOUR).count, 1);
});

test('closing the reminder (or opening WhatsApp) silences it for 24 hours', () => {
  const s = H.snoozed({}, NOW);
  assert.equal(H.canRemind(s, NOW + 23 * HOUR, 'home'), false);
  assert.equal(H.canRemind(s, NOW + 24 * HOUR, 'home'), true);
});

test('studios wait longer before the first reminder so it does not interrupt the design', () => {
  assert.ok(H.firstDelay('signs') > H.firstDelay('home'));
  assert.equal(H.firstDelay('home'), 30e3);
});

test('reminder text: cart first, then studio help, then the guide', () => {
  assert.equal(H.reminderFor('home', 2).kind, 'cart');
  assert.match(H.reminderFor('home', 2).text, /2 منتجات/);
  assert.deepEqual(H.reminderFor('products', 1).actions, ['cart', 'wa']);
  assert.equal(H.reminderFor('lightbox', 0).kind, 'studio');
  assert.equal(H.reminderFor('business', 0).kind, 'business');
  assert.deepEqual(H.reminderFor('home', 0).actions, ['guide', 'wa']);
});

test('WhatsApp message says where the customer is', () => {
  assert.match(H.waText('neon'), /استوديو النيون/);
  assert.match(H.waText('product', 'https://fakret5shba.com/product?id=7'), /product\?id=7$/);
  assert.equal(H.waText('home'), 'السلام عليكم، عندي استفسار عن منتجات فكرة خشبة');
});

test('guide lists every studio with a page link, and hides the page you are on', () => {
  const keys = H.GUIDE.map(g => g.key);
  const covered = keys.concat(...H.GUIDE.map(g => g.also || []));
  for (const k of H.STUDIOS) assert.ok(covered.includes(k), k);
  assert.ok(!H.guideFor('textile').some(g => g.key === 'fabric'));
  assert.ok(H.GUIDE.every(g => g.href.startsWith('/') && g.title && g.sub));
  assert.ok(!H.guideFor('signs').some(g => g.key === 'signs'));
  assert.equal(H.guideFor('home').length, H.GUIDE.length);
});
