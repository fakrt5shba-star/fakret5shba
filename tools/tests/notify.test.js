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
