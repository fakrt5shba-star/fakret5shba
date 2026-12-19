// عداد الزيارات وآراء جوجل (assets/js/proof.js + api/reviews.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../assets/js/proof.js');
const reviewsApi = require('../../api/reviews.js');

const NOW = Date.parse('2026-12-13T19:00:00Z');

test('only the live site counts, and never bots or automated browsers', () => {
  const ua = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
  assert.equal(P.shouldCount({ host: 'www.fakret5shba.com', ua }), true);
  assert.equal(P.shouldCount({ host: 'fakret5shba.com', ua }), true);
  assert.equal(P.shouldCount({ host: 'fakret5shba-git-x.vercel.app', ua }), false);
  assert.equal(P.shouldCount({ host: 'localhost', ua }), false);
  assert.equal(P.shouldCount({ host: 'www.fakret5shba.com', ua, webdriver: true }), false);
  for (const bot of ['Googlebot/2.1', 'facebookexternalhit/1.1', 'WhatsApp/2.23', 'Mozilla/5.0 HeadlessChrome/120', 'Chrome-Lighthouse', '']) assert.equal(P.shouldCount({ host: 'www.fakret5shba.com', ua: bot }), false, bot);
});

test('Arabic wording for the visit count', () => {
  assert.equal(P.visitsLabel(1), 'زيارة واحدة');
  assert.equal(P.visitsLabel(2), 'زيارتين');
  assert.equal(P.visitsLabel(7), '7 زيارات');
  assert.equal(P.visitsLabel(11), '11 زيارة');
  assert.equal(P.visitsLabel(12345), '12,345 زيارة');
  assert.equal(P.ratingsLabel(28), '28 تقييم');
});

test('relative time of a review', () => {
  assert.equal(P.ago('2026-12-13', NOW), 'النهارده');
  assert.equal(P.ago('2026-12-07', NOW), 'من 6 أيام');
  assert.equal(P.ago('2026-12-06', NOW), 'من أسبوع');
  assert.equal(P.ago('2026-11-13', NOW), 'من شهر');
  assert.equal(P.ago('2026-06-01', NOW), 'من 6 شهور');
  assert.equal(P.ago('2024-11-01', NOW), 'من سنتين');
  assert.equal(P.ago('', NOW), '');
});

test('saved reviews match the Google listing (4.7 from 28) and all show', () => {
  assert.equal(P.REVIEWS.rating, 4.7);
  assert.equal(P.REVIEWS.count, 28);
  assert.match(P.REVIEWS.url, /^https:\/\/www\.google\.com\/maps\?cid=\d+$/);
  const shown = P.pick(P.REVIEWS);
  assert.equal(shown.length, 5);
  assert.equal(shown[0].name, 'Bahaa Sherif'); // الأحدث الأول
  assert.equal(shown[4].name, 'Ramy Attia');
});

test('Google Places reply: original Arabic text, low stars hidden, merged with saved ones without duplicates', () => {
  const place = {
    rating: 4.6, userRatingCount: 31, googleMapsUri: 'https://maps.google.com/?cid=1',
    googleMapsLinks: { reviewsUri: 'https://www.google.com/maps/place//data=reviews', writeAReviewUri: 'https://www.google.com/maps/place//data=write' },
    reviews: [
      { rating: 5, publishTime: '2026-12-12T10:00:00Z', text: { text: 'Great', languageCode: 'en' }, originalText: { text: 'شغل جامد', languageCode: 'ar' }, authorAttribution: { displayName: 'عميل جديد' } },
      { rating: 2, publishTime: '2026-12-11T10:00:00Z', text: { text: 'سيء' }, authorAttribution: { displayName: 'حد' } },
      { rating: 5, publishTime: '2026-12-07T10:00:00Z', text: { text: 'ناس محترمه' }, authorAttribution: { displayName: 'Bahaa Sherif' } },
      { rating: 5, text: { text: 'بدون اسم' }, authorAttribution: {} }
    ]
  };
  const d = P.fromPlaces(place);
  assert.equal(d.source, 'google');
  assert.equal(d.rating, 4.6);
  assert.equal(d.count, 31);
  assert.equal(d.url, 'https://www.google.com/maps/place//data=reviews');
  assert.equal(d.items[0].text, 'شغل جامد');
  assert.equal(d.items.length, 3); // اللي من غير اسم اتشال
  const m = P.merge(d);
  assert.equal(m.items.filter(r => r.name === 'Bahaa Sherif').length, 1);
  const shown = P.pick(m);
  assert.equal(shown[0].name, 'عميل جديد');
  assert.ok(!shown.some(r => r.rating < 4));
  assert.equal(P.merge(null), P.REVIEWS);
});

function fakeRes() {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
  return res;
}

test('/api/reviews without a Google key returns the saved reviews', async () => {
  delete process.env.GOOGLE_PLACES_API_KEY;
  const res = fakeRes();
  await reviewsApi.handler({ method: 'GET' }, res, () => { throw new Error('should not call Google'); });
  const j = JSON.parse(res.body);
  assert.equal(res.statusCode, 200);
  assert.equal(j.source, 'snapshot');
  assert.equal(j.count, 28);
});

test('/api/reviews with a key asks Google once and caches for a day; falls back when Google fails', async () => {
  process.env.GOOGLE_PLACES_API_KEY = 'k';
  const calls = [];
  const ok = async (url, opts) => { calls.push({ url, opts }); return { ok: true, json: async () => ({ places: [{ displayName: { text: 'محل تاني' }, rating: 3 }, { displayName: { text: 'فكرة خشبه' }, rating: 4.8, userRatingCount: 30, reviews: [] }] }) }; };
  let res = fakeRes();
  await reviewsApi.handler({ method: 'GET' }, res, ok);
  let j = JSON.parse(res.body);
  assert.equal(j.source, 'google');
  assert.equal(j.rating, 4.8);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].opts.headers['X-Goog-Api-Key'], 'k');
  assert.match(res.headers['Cache-Control'], /s-maxage=86400/);
  res = fakeRes();
  await reviewsApi.handler({ method: 'GET' }, res, async () => ({ ok: false, status: 403 }));
  j = JSON.parse(res.body);
  assert.equal(j.source, 'snapshot');
  delete process.env.GOOGLE_PLACES_API_KEY;
});

test('after delivery the thank-you WhatsApp gently offers the Google review link, once', () => {
  globalThis.FK_CONFIG = globalThis.FK_CONFIG || require('../../assets/js/config.js');
  require('../../assets/js/orders.js');
  const O = globalThis.FK_ORDERS || globalThis.FKOrders || (globalThis.FK && globalThis.FK.orders);
  assert.ok(O, 'orders module');
  assert.equal(O.REVIEW_URL, P.REVIEWS.url);
  const t = O.TEMPLATES.find(x => x.id === 'thanks');
  const msg = t.build({ orderRef: 'FK-1', customer: { name: 'أحمد علي' } });
  assert.equal(msg.split(O.REVIEW_URL).length - 1, 1);
  assert.match(msg, /رأيك على جوجل/);
  assert.equal(P.REVIEWS.writeUrl, P.REVIEWS.url);
});

test('visit count stays hidden until it helps', () => {
  assert.equal(P.VISITS_MIN_SHOW, 1000);
  for (const n of [0, 82, 999, null, undefined]) assert.equal(P.shouldShowVisits(n), false);
  assert.equal(P.shouldShowVisits(1000), true);
});
