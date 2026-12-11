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
  assert.deepEqual(JSON.parse(JSON.stringify(sent[1])), ['track', 'Lead', { content_ids: ['signs'], content_type: 'product', value: 1500, currency: 'EGP' }]);
  // زرار واتساب → Contact
  const click = listeners.click.find(Boolean);
  click({ target: { closest: () => ({ href: 'https://wa.me/201094324500' }) } });
  assert.equal(q().at(-1)[1], 'Contact');
});

test('pixel: the ID in config.js is a valid numeric Meta Pixel ID or empty', () => {
  const id = require('../../assets/js/config.js').metaPixelId;
  assert.match(String(id), /^(\d{8,20})?$/);
});

test('pixel: a bad ID is ignored', () => {
  const { win } = loadStore({ pixelId: 'abc' });
  assert.equal(win.fbq, undefined);
});
