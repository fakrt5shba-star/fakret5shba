// لينك الطلب (/order): شكل الطلب في ورقة الطلب ونسخة الورشة
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.FK_CONFIG = globalThis.FK_CONFIG || require('../../assets/js/config.js');
globalThis.crypto = globalThis.crypto || require('crypto').webcrypto;
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;

const order = {
  orderType: 'link', orderRef: 'FK-CCCCCC', linkId: 'AbCdEfGh23456789',
  productName: 'لوحة نيون باسم المحل', itemDetails: 'أحمر، 60×30', quantity: 2,
  customerName: 'أحمد', customerPhone: '01012345678', governorate: 'الجيزة', address: 'الجيزة — فيصل، شارع 10',
  note: 'رقم تاني للشحن: 01112345678', totalPrice: 1200, timestamp: 1
};
test('link order shows as "طلب من لينك" with the agreed item, details and quantity', () => {
  const sh = O.orderSheet(order);
  assert.equal(sh.type, 'link');
  assert.equal(sh.typeLabel, 'طلب من لينك');
  assert.deepEqual(sh.items, [{ name: 'لوحة نيون باسم المحل', qty: 2, details: ['أحمر، 60×30'] }]);
  assert.equal(sh.address, 'فيصل، شارع 10');
  assert.equal(sh.money.items, 1200);
  assert.ok(sh.deposit > 0);
});
test('workshop copy of a link order has no prices', () => {
  const w = O.workEntry(order);
  assert.ok(!JSON.stringify(w).includes('1200'));
  assert.equal(w.items[0].details[0], 'أحمر، 60×30');
});
test('link ids are 16 random letters and digits, and the link points to /order', () => {
  const a = O.makeLinkId(), b = O.makeLinkId();
  assert.ok(O.isLinkId(a) && O.isLinkId(b) && a !== b);
  assert.ok(!O.isLinkId('abc') && !O.isLinkId('../orders/x12345'));
  assert.equal(O.orderLinkUrl(a), 'https://fakret5shba.com/order?l=' + a);
  assert.equal(O.orderLinkUrl(''), 'https://fakret5shba.com/order');
});
test('owner WhatsApp alert text for a link order carries the item, address and Bosta block', () => {
  const t = O.orderText(order);
  assert.match(t, /طلب من لينك جديد FK-CCCCCC/);
  assert.match(t, /أحمر، 60×30/);
  assert.match(t, /فيصل، شارع 10/);
  assert.match(t, /📦 لبوسطة/);
});
