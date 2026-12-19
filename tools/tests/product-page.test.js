// صفحة المنتج: زرار رئيسي واحد، وشريط الشراء ثابت تحت على الموبايل من غير أزرار عايمة فوقه
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8').replace(/\r\n/g, '\n');
const page = read('product-page.html');

test('product page: no big green button competing with the main one', () => {
  assert.doesNotMatch(page, /btn btn-wa btn-block/);
  assert.match(page, /ابعت صورة الحيطة أو المنيو على واتساب/);
});
test('product page: add to cart steps back only when the studio is the main way', () => {
  assert.match(page, /id="addBtn"/);
  assert.match(page, /btn \$\{isLightbox \? 'btn-outline' : 'btn-gold'\} btn-block" type="button" id="addBtn"/);
});
test('phones: the buy bar sticks to the bottom and floating buttons leave it alone', () => {
  const css = read('assets/css/storefront.css');
  assert.match(css, /\.sticky-buy \{[^}]*position: sticky;[^}]*env\(safe-area-inset-bottom\)/);
  assert.match(read('assets/js/helper.js'), /@media \(max-width:860px\)\{\.has-sticky-buy :is\(\.wa-float\.fkh-wa,\.fkh-help,\.fkh-bubble\)\{display:none!important\}\}/);
});
