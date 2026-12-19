// يافطة البيت (/villa-sign): الطلب بيتسجل بكل تفاصيله، والسعر المخفي مش بيوصل للعميل ولا للورشة
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const V = require('../../assets/js/villa.js');
globalThis.FK_CONFIG = require('../../assets/js/config.js');
require('../../assets/js/orders.js');
const O = globalThis.FK_ORDERS;
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const layer = (key, text, extra) => Object.assign({ key, text, font: 'Cairo', css: 'Cairo', weight: 800, size: 13, x: 50, y: 54 }, extra);
const acrylic = over => Object.assign({ mode: 'acrylic', shape: 'house', size: 25, power: '220', name: 'بيت العيلة', num: '263', extra: '', screwCount: '2', screwColor: 'gold', layers: [layer('name', 'بيت العيلة'), layer('num', '263', { y: 77.4 })] }, over);
const steel = over => Object.assign({ mode: 'steel', shape: 'stainless', size: 50, power: '220', name: '', num: '27', extra: '', screwCount: '2', screwColor: 'silver', layers: [layer('num', '27')] }, over);

test('prices: same numbers the page had before', () => {
  assert.equal(V.price(acrylic()), 2000);
  assert.equal(V.price(acrylic({ power: '12' })), 2200);
  assert.equal(V.price(acrylic({ size: 40 })), null);
  assert.equal(V.price(steel()), 2500);
  assert.equal(V.price(steel({ power: '12' })), 2700);
  assert.equal(V.price(steel({ num: '263' })), null);
  assert.equal(V.price(steel({ size: 30 })), null);
});

test('order item keeps every line with its font, size and place', () => {
  const item = V.item(acrylic(), { image: 'data:image/jpeg;base64,x' });
  const specs = Object.fromEntries(item.specs.map(s => [s.k, s.v]));
  assert.match(specs['الاسم'], /«بيت العيلة» — خط Cairo — حجم 13 — مكان 50%، 54%/);
  assert.match(specs['الرقم'], /«263».*77%/);
  assert.equal(specs['مسامير البصمة'], '2 — ذهبي');
  assert.match(specs['الإضاءة'], /220 فولت/);
  assert.ok(item.name && item.name.length <= 120);
  assert.ok(item.specs.length <= 16, 'the order sheet shows 16 lines at most');
  assert.ok(!V.item(steel()).specs.some(s => s.k === 'مسامير البصمة'));
});

test('hidden price: the owner sees it, the customer and the workshop do not', () => {
  assert.equal(V.product.hidePrice, true);
  const item = V.item(acrylic());
  assert.equal(item.finalPrice, 0);
  assert.equal(item.priceText, '');
  assert.match(item.specs.at(-1).v, /ما شافش السعر.*2,000/);
  assert.doesNotMatch(V.waText(acrylic(), 'FK-ABC123'), /2,?000|السعر/);
  assert.doesNotMatch(JSON.stringify(V.designSpecs(acrylic())), /2,?000|السعر/);
  const order = { orderRef: 'FK-ABC123', customerName: 'تجربة', customerPhone: '01094324500', cartItems: [item], timestamp: 1, totalPrice: 0 };
  assert.match(JSON.stringify(O.orderSheet(order)), /2,000/);
  assert.doesNotMatch(JSON.stringify(O.workEntry(order)), /2,?000|السعر/);
});

test('missing text is refused with a clear message', () => {
  assert.equal(V.error(acrylic()), '');
  assert.match(V.error(acrylic({ name: '', num: '', extra: '' })), /اكتب الاسم/);
  assert.equal(V.error(steel({ num: '٢٧' })), '');
  assert.match(V.error(steel({ num: '27A' })), /رقم الفيلا/);
  assert.match(V.error(steel({ num: '' })), /رقم الفيلا/);
});

test('long lines wrap like the preview', () => {
  assert.deepEqual(V.wrap('aa bb cc', 5, t => t.length), ['aa bb', 'cc']);
  assert.deepEqual(V.wrap('  one  ', 2, t => t.length), ['one']);
});

test('the page saves the order in the system and is linked across the site', () => {
  const page = read('villa-sign.html');
  assert.match(page, /FK\.submitOrder\(/);
  assert.match(page, /isOrderLimit/);
  assert.match(page, /css\/theme\.css/, 'without the site theme the order form is unreadable');
  assert.doesNotMatch(page, /window\.location\.href=url/);
  for (const f of ['index.html', 'links.html', 'sitemap.xml', 'signs.html', 'assets/js/helper.js', 'assets/js/store.js']) assert.ok(read(f).includes('/villa-sign'), f);
});

test('every page that submits orders shows the real reason when the daily limit is reached', () => {
  const files = fs.readdirSync(root).filter(f => f.endsWith('.html')).concat(fs.readdirSync(path.join(root, 'assets/js')).filter(f => f.endsWith('.js')).map(f => 'assets/js/' + f));
  const callers = files.filter(f => /FK\.submitOrder\(\{/.test(read(f)));
  assert.ok(callers.length >= 11, callers.join());
  for (const f of callers) assert.match(read(f), /isOrderLimit/, f);
});
