// لوحة Open/Closed: ورقة الطلب بتقول كلام الباب من برّه ومن جوّه
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.FK_CONFIG = globalThis.FK_CONFIG || require('../../assets/js/config.js');
globalThis.crypto = globalThis.crypto || require('crypto').webcrypto;
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;
const base = { baseDetails: 'مفتوح / OPEN', qty: '1', timestamp: 1, isLight: true, lightColor: 'وورم' };
const spec = extra => Object.assign({ front: { right: 'مفتوح', left: 'OPEN' }, back: { right: 'OPEN', left: 'مفتوح' }, baseColor: 'أبيض', baseText: 'أسود', doorKind: 'word', doorLines: ['PULL'], doorColor: 'أبيض', doorText: 'أسود' }, extra);
test('new order lists door front and back separately', () => {
  const d = O.orderSheet(Object.assign({}, base, { doorDetails: 'برّه: PULL — جوّه: PUSH', ocSpec: spec({ doorBackKind: 'word', doorBackLines: ['PUSH'], reviewedBothSides: true }) })).items[0].details;
  assert.ok(d.includes('كلام الباب من برّه (الوش): «PULL»'), d.join('\n'));
  assert.ok(d.includes('كلام الباب من جوّه (الظهر): «PUSH»'));
  assert.ok(d.includes('العميل راجع صورة الوش والظهر قبل ما يأكد الطلب'));
});
test('customer who wants ادفع on both sides: order says so', () => {
  const d = O.orderSheet(Object.assign({}, base, { ocSpec: spec({ doorLines: ['ادفع'], doorBackKind: 'word', doorBackLines: ['ادفع'] }) })).items[0].details;
  assert.ok(d.some(x => x.startsWith('كلام الباب من جوّه (الظهر): «ادفع» (نفس الكلام على الناحيتين')), d.join('\n'));
});
test('old orders without a back text keep the old line', () => {
  const d = O.orderSheet(Object.assign({}, base, { ocSpec: spec({}) })).items[0].details;
  assert.ok(d.includes('كلام الباب: «PULL» (نفس الكلام على الوش والظهر)'));
});
