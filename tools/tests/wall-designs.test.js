// تصميمات الحوائط الجاهزة (/wall → تصميمات جاهزة): البيانات سليمة ومن غير تكرار
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const list = JSON.parse(fs.readFileSync(path.join(root, 'assets/img/wall-designs/designs.json'), 'utf8'));
const CATS = ['success', 'team', 'time', 'creative', 'quality', 'welcome', 'coffee', 'learn', 'faith'];

test('designs.json: 64 wall-art designs, unique ids', () => {
    const art = list.filter(d => d.id.startsWith('wallart-'));
    assert.strictEqual(art.length, 64);
    assert.strictEqual(new Set(list.map(d => d.id)).size, list.length);
});
test('every design has its images and stays price-hidden', () => {
    for (const d of list.filter(d => d.id.startsWith('wallart-'))) {
        for (const k of ['src', 'thumb']) {
            assert.match(d[k], /^\/assets\/img\/wall-designs\//, d.id);
            assert.ok(fs.existsSync(path.join(root, d[k])), `${d.id} ${k} missing`);
        }
        assert.strictEqual(d.hidePrice, true, d.id);
        assert.ok(CATS.includes(d.cat), d.id);
        assert.ok(['ar', 'en', ''].includes(d.lang), d.id);
        assert.ok(d.label && !/\bundefined\b/.test(d.label), d.id);
    }
});
test('admin sources file stays out of the public deploy', () => {
    assert.ok(fs.existsSync(path.join(root, 'assets/img/wall-designs/SOURCES.md')));
    assert.match(fs.readFileSync(path.join(root, '.vercelignore'), 'utf8'), /^\*\.md$/m);
});
