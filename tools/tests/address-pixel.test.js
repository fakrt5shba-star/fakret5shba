const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// يشغّل config.js و store.js في متصفح وهمي بسيط ويرجع FK
function loadStore({ pixelId = '', pathname = '/' } = {}) {  // pixelId '' = مقفول
  const inserted = [], listeners = {};
  const el = () => ({ style: {}, classList: { add() { }, remove() { }, toggle() { } }, setAttribute() { }, appendChild() { }, addEventListener() { }, querySelector: () => null, querySelectorAll: () => [] });
  const document = {
    readyState: 'loading', documentElement: el(), body: el(), head: el(), referrer: '',
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    removeEventListener() { }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    createElement: () => el(),
    getElementsByTagName: () => [{ parentNode: { insertBefore(node) { inserted.push(node); } } }]
  };
  const store = {};
  const win = {
    document, location: { pathname, search: '', hash: '', href: 'https://fakret5shba.com' + pathname, origin: 'https://fakret5shba.com' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } },
    navigator: { userAgent: 'test' }, addEventListener() { }, matchMedia: () => ({ matches: false, addEventListener() { } }),
    setTimeout, clearTimeout, console, URLSearchParams, Date, JSON, Math, encodeURIComponent, Promise
  };
  win.window = win; win.globalThis = win; win.self = win;
  const ctx = vm.createContext(win);
  vm.runInContext(read('assets/js/config.js'), ctx);
  win.FK_CONFIG.metaPixelId = pixelId;
  vm.runInContext(read('assets/js/store.js'), ctx);
  return { FK: win.FK, win, inserted, listeners };
}

test('address: area, street name and building are all required', () => {
  const { FK } = loadStore();
  const vals = { xArea: 'مدينة نصر', xStreet: 'شارع مكرم عبيد', xBuilding: 'عمارة 12' };
  const ok = FK.addressChecks('x', id => vals[id]);
  assert.equal(JSON.stringify(ok.map(c => c[1])), '[true,true,true]');
  assert.equal(JSON.stringify(FK.addressChecks('x', () => '').map(c => c[1])), '[false,false,false]');
  // اسم الشارع لازم يبقى فيه حروف، مش أرقام بس أو رموز
  assert.equal(FK.addressPartOk('Street', '12'), false);
  assert.equal(FK.addressPartOk('Street', '...'), false);
  assert.equal(FK.addressPartOk('Street', 'شارع 9'), true);
  assert.equal(FK.addressPartOk('Area', 'ab'), false);
  assert.equal(FK.addressPartOk('Building', '5'), true);
  assert.equal(FK.addressText(FK.addressParts('x', id => vals[id])), 'مدينة نصر، شارع مكرم عبيد، عمارة 12');
});

test('every order form uses the three required address fields', () => {
  for (const f of ['index2.html', 'lightbox.html', 'signs.html', 'order.html']) {
    const s = read(f);
    const p = f === 'order.html' ? 'o' : 'customer';
    for (const k of ['Area', 'Street', 'Building']) assert.match(s, new RegExp(`id="${p}${k}"[^>]*required`), `${f} ${k}`);
    assert.match(s, new RegExp(`FK\\.addressChecks\\('${p}'`), f);
    assert.match(s, /addressParts:/, f);
    assert.doesNotMatch(s, /Address"/, f);
  }
  const store = read('assets/js/store.js');
  assert.match(store, /FK\.addressFieldsHTML\('c', customer\)/);
  assert.match(store, /FK\.addressChecks\('c'/);
});

test('pixel: nothing loads while the Pixel ID is empty', () => {
  const { win, inserted } = loadStore();
  assert.equal(win.fbq, undefined);
  assert.equal(inserted.length, 0);
});

test('pixel: with an ID it loads, sends PageView and studio ViewContent, and maps site events', () => {
  const { FK, win, inserted, listeners } = loadStore({ pixelId: '123456789012345', pathname: '/lightbox' });
  assert.equal(typeof win.fbq, 'function');
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].src, 'https://connect.facebook.net/en_US/fbevents.js');
  const q = () => win.fbq.queue.map(a => Array.from(a));
  assert.deepEqual(q()[0], ['init', '123456789012345']);
  assert.deepEqual(q()[1], ['track', 'PageView']);
  assert.equal(q()[2][1], 'ViewContent');
  FK.track('begin_checkout', { item_id: 'lightbox-easy', value: 900 });
  FK.track('purchase_request', { item_id: 'signs', value: 1500 });
  FK.track('lightbox_play');
  const sent = q().slice(3);
  assert.equal(sent.length, 2);
  assert.equal(sent[0][1], 'InitiateCheckout');
  // جوه استوديو اللايت بوكس: id الاستوديو ثابت والاختيار بيروح variant
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0][2])), { content_ids: ['lightbox'], content_name: 'استوديو اللايت بوكس', content_type: 'product', content_category: 'studio', variant: 'lightbox-easy', value: 900, currency: 'EGP' });
  assert.equal(sent[1][1], 'Lead');
});

test('pixel: outside a studio, events keep the item id as before', () => {
  const { FK, win } = loadStore({ pixelId: '123456789012345', pathname: '/product' });
  const q = () => win.fbq.queue.map(a => Array.from(a));
  assert.equal(q().length, 2); // init + PageView, مفيش ViewContent استوديو
  FK.track('purchase_request', { item_id: 'signs', value: 1500 });
  assert.deepEqual(JSON.parse(JSON.stringify(q().at(-1))), ['track', 'Lead', { content_ids: ['signs'], content_type: 'product', value: 1500, currency: 'EGP' }]);
});

test('pixel: every studio page sends its own ViewContent name', () => {
  const want = { '/index2': 'open-closed-3d', '/index2.html': 'open-closed-3d', '/signs': 'signs', '/neon/': 'neon', '/lightbox': 'lightbox', '/fabric': 'fabric-stand', '/textile': 'textile-wall', '/wall': 'wall-letters', '/house': 'house-plate', '/print': 'print' };
  for (const [pathname, id] of Object.entries(want)) {
    const { win } = loadStore({ pixelId: '123456789012345', pathname });
    const vc = win.fbq.queue.map(a => Array.from(a)).find(a => a[1] === 'ViewContent');
    assert.ok(vc, pathname);
    assert.deepEqual(Array.from(vc[2].content_ids), [id], pathname);
    assert.equal(vc[2].content_category, 'studio');
    assert.ok(vc[2].content_name.startsWith('استوديو'), pathname);
  }
});

test('pixel: first design touch sends CustomizeProduct once; header, order window and links do not', () => {
  const { win, listeners } = loadStore({ pixelId: '123456789012345', pathname: '/signs' });
  const q = () => win.fbq.queue.map(a => Array.from(a));
  const node = (inside) => ({ closest: sel => (inside && sel.split(',').map(x => x.trim()).includes(inside) ? {} : null) });
  const fire = (type, target) => listeners[type].forEach(fn => fn({ type, target }));
  fire('click', node('header'));
  fire('input', node('.modal-box'));
  fire('click', node(null)); // ضغطة على حتة فاضية مش زرار
  assert.equal(q().filter(a => a[1] === 'CustomizeProduct').length, 0);
  fire('change', node(null)); // اختار حاجة في التصميم
  fire('input', node(null));
  const cp = q().filter(a => a[1] === 'CustomizeProduct');
  assert.equal(cp.length, 1);
  assert.deepEqual(Array.from(cp[0][2].content_ids), ['signs']);
});

test('pixel: studio WhatsApp click sends Contact with the shown price', async () => {
  const { win, listeners } = loadStore({ pixelId: '123456789012345', pathname: '/index2' });
  const q = () => win.fbq.queue.map(a => Array.from(a));
  const text = 'السلام عليكم، عندي سؤال عن لوحة Open / Closed\nالسعر المعروض: 1,250 ج.م للقطعة (من غير الشحن)';
  const a = { href: 'https://wa.me/201094324500?text=' + encodeURIComponent(text) };
  listeners.click.forEach(fn => fn({ type: 'click', target: { closest: sel => (sel.includes('wa.me') ? a : null) } }));
  await new Promise(r => setTimeout(r, 5));
  const c = q().filter(x => x[1] === 'Contact').at(-1);
  assert.ok(c);
  assert.equal(c[2].value, 1250);
  assert.equal(c[2].currency, 'EGP');
  assert.deepEqual(Array.from(c[2].content_ids), ['open-closed-3d']);
});

test('pixel: price is read from the WhatsApp text, Arabic digits too', () => {
  const { FK } = loadStore();
  const href = t => 'https://wa.me/1?text=' + encodeURIComponent(t);
  assert.equal(FK.priceFromWa(href('السعر المعروض: 2,600 ج.م (من غير الشحن)')), 2600);
  assert.equal(FK.priceFromWa(href('السعر المعروض: ٣٬٣٠٠ ج.م')), 3300);
  assert.equal(FK.priceFromWa(href('السلام عليكم')), 0);
  assert.equal(FK.priceFromWa('https://wa.me/1'), 0);
});

test('pixel: the ID in config.js is a valid numeric Meta Pixel ID or empty', () => {
  const id = require('../../assets/js/config.js').metaPixelId;
  assert.match(String(id), /^(\d{8,20})?$/);
});

test('pixel: a bad ID is ignored', () => {
  const { win } = loadStore({ pixelId: 'abc' });
  assert.equal(win.fbq, undefined);
});
