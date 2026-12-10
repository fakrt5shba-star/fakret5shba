const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../../api/notify-order.js');

function fakeRes() {
  return { statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b || ''; } };
}
function withFetch(trackingRecord, fn) {
  const calls = [];
  const orig = global.fetch;
  global.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('/tracking/')) return { ok: true, json: async () => trackingRecord };
    return { ok: true, text: async () => 'Message queued', json: async () => ({ ok: true }) };
  };
  return fn(calls).finally(() => { global.fetch = orig; });
}
const fresh = () => ({ type: 'studio', createdAt: Date.now(), items: [{ name: 'لوحة 3D مفتوح/مغلق (مضيئة — وورم)', qty: 2 }], total: 1200, governorate: 'القاهرة' });

test('new order goes to the owner on WhatsApp (CallMeBot) when configured', async () => {
  process.env.CALLMEBOT_PHONE = '+201000000000'; process.env.CALLMEBOT_APIKEY = '123456';
  delete process.env.TELEGRAM_BOT_TOKEN; delete process.env.TELEGRAM_CHAT_ID;
  await withFetch(fresh(), async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA1' } }, res);
    const wa = calls.find(c => c.url.startsWith('https://api.callmebot.com/whatsapp.php'));
    assert.ok(wa, 'callmebot called');
    const u = new URL(wa.url);
    assert.equal(u.searchParams.get('phone'), '+201000000000');
    assert.equal(u.searchParams.get('apikey'), '123456');
    assert.match(u.searchParams.get('text'), /FK-AAAAA1/);
    assert.match(u.searchParams.get('text'), /1,200/);
    assert.ok(!calls.some(c => c.url.includes('api.telegram.org')), 'telegram not called without its settings');
    assert.equal(JSON.parse(res.body).sent.whatsapp, true);
  });
});
test('both WhatsApp and Telegram when both are configured', async () => {
  process.env.CALLMEBOT_PHONE = '+201000000000'; process.env.CALLMEBOT_APIKEY = '123456';
  process.env.TELEGRAM_BOT_TOKEN = 't'; process.env.TELEGRAM_CHAT_ID = 'c';
  await withFetch(fresh(), async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA2' } }, res);
    assert.ok(calls.some(c => c.url.startsWith('https://api.callmebot.com/')));
    assert.ok(calls.some(c => c.url.includes('api.telegram.org')));
  });
});
test('nothing configured → nothing sent', async () => {
  for (const k of ['CALLMEBOT_PHONE', 'CALLMEBOT_APIKEY', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID']) delete process.env[k];
  await withFetch(fresh(), async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA3' } }, res);
    assert.equal(calls.length, 0);
    assert.equal(JSON.parse(res.body).sent, false);
  });
});
test('old or unknown order is not announced', async () => {
  process.env.CALLMEBOT_PHONE = '+201000000000'; process.env.CALLMEBOT_APIKEY = '123456';
  await withFetch({ ...fresh(), createdAt: Date.now() - 60 * 60 * 1000 }, async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA4' } }, res);
    assert.ok(!calls.some(c => c.url.startsWith('https://api.callmebot.com/')));
  });
});

// ---------- التفاصيل كاملة (اسم، موبايل، عنوان، بوسطة) لما الموبايل يطابق الطلب الحقيقي ----------
globalThis.FK_CONFIG = require('../../assets/js/config.js');
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;
const studioOrder = () => ({
  orderRef: 'FK-AAAAA5', timestamp: Date.now(), name: 'أحمد محمد', phone: '01012345678', governorate: 'الجيزة',
  address: 'الجيزة — الهرم، 5 شارع فيصل', qty: '1', notes: 'قبل العيد', baseDetails: 'مفتوح / OPEN', doorDetails: 'PULL',
  colorNames: { base: 'أبيض', baseText: 'أسود', door: 'أبيض', doorText: 'أسود' }, lightColor: null, isLight: false, price: 600,
  cartItems: undefined, image: 'data:image/png;base64,' + 'A'.repeat(5000)
});
test('full order details reach WhatsApp when the phone matches the real order', async () => {
  process.env.CALLMEBOT_PHONE = '+201000000000'; process.env.CALLMEBOT_APIKEY = '123456';
  delete process.env.TELEGRAM_BOT_TOKEN; delete process.env.TELEGRAM_CHAT_ID;
  const rec = { ...fresh(), phoneHash: await O.phoneHash('01012345678', 'FK-AAAAA5') };
  await withFetch(rec, async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA5', key: '1765000000000', order: studioOrder() } }, res);
    const text = new URL(calls.find(c => c.url.startsWith('https://api.callmebot.com/')).url).searchParams.get('text');
    for (const want of ['أحمد محمد', '01012345678', 'الهرم، 5 شارع فيصل', 'من غير إضاءة', 'لبوسطة', 'التحصيل: 0', '/m?o=1765000000000', 'قبل العيد']) assert.ok(text.includes(want), want);
    assert.ok(!text.includes('base64'), 'no images in the message');
    assert.ok(text.length < 1500, 'short enough for WhatsApp: ' + text.length);
  });
});
test('phone that does not match the order → short message without personal details', async () => {
  process.env.CALLMEBOT_PHONE = '+201000000000'; process.env.CALLMEBOT_APIKEY = '123456';
  const rec = { ...fresh(), phoneHash: await O.phoneHash('01099999999', 'FK-AAAAA6') };
  await withFetch(rec, async (calls) => {
    const res = fakeRes();
    await handler({ method: 'POST', body: { ref: 'FK-AAAAA6', key: 'k', order: { ...studioOrder(), orderRef: 'FK-AAAAA6' } } }, res);
    const text = new URL(calls.find(c => c.url.startsWith('https://api.callmebot.com/')).url).searchParams.get('text');
    assert.match(text, /FK-AAAAA6/);
    assert.ok(!text.includes('أحمد محمد') && !text.includes('01012345678'), 'no personal details');
  });
});

test('workshop copy of an order has no prices or money at all', () => {
  const o = { orderRef: 'FK-AAAAA7', customerName: 'منى', customerPhone: '01123456789', governorate: 'القاهرة', address: 'القاهرة — المعادي',
    cartItems: [{ name: 'لايت بوكس', qty: 1, priceText: '1500', finalPrice: 1500, note: 'المقاس 50 × 70 سم' }], totalPrice: 1500, paid: 1000, depositAmount: 1050,
    note: 'لون أبيض · المصدر: facebook', promoCode: 'X10', promoDiscount: 150 };
  const w = O.workEntry(o, 1);
  const json = JSON.stringify(w);
  for (const bad of ['1500', '1,500', '1050', '1000', 'السعر', 'money', 'paid', 'deposit', 'X10', 'facebook']) assert.ok(!json.includes(bad), bad);
  assert.equal(w.name, 'منى'); assert.equal(w.address, 'المعادي'); assert.equal(w.items[0].details[0], 'المقاس 50 × 70 سم');
});
