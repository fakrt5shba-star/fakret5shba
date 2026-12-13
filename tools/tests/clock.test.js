// اختبارات استوديو الساعات: الاختيارات بتتصلح، الآيات مظبوطة، والأسعار مش بتظهر لحد ما تتأكد
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../../assets/js/clock.js');

test('كل نوع ليه اختيارات افتراضية سليمة', () => {
    for (const s of C.STYLES) {
        const d = C.normalize({ style: s.id });
        assert.equal(d.style, s.id);
        assert.ok(s.sizes.includes(d.size));
        assert.ok(s.numbers.includes(d.numbers));
        assert.ok(s.lights.includes(d.light));
        if (s.base) assert.ok(d.base); else assert.equal(d.base, null);
        assert.notEqual(d.base, d.accent);
    }
});

test('الاختيار الغلط بيرجع للافتراضي', () => {
    const d = C.normalize({ style: 'standoff', size: 40, light: 'neon', numbers: 'dots', base: 'wood', verse: 'asr' });
    assert.equal(d.size, 100);
    assert.equal(d.light, 'none');
    assert.equal(d.numbers, 'words');
    assert.equal(d.base, null);
    assert.equal(d.verse, null);
    assert.equal(C.normalize({ style: 'xx' }).style, C.DEFAULT_STYLE);
    assert.equal(C.normalize({ qty: 999 }).qty, 50);
    assert.equal(C.normalize({ qty: -3 }).qty, 1);
});

test('القرص والأرقام مش بنفس اللون', () => {
    const d = C.normalize({ style: 'quran', base: 'black', accent: 'black' });
    assert.notEqual(d.accent, 'black');
});

test('نص الآيات زي ما اتراجع', () => {
    assert.equal(C.verseText('asr'), 'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ');
    assert.equal(C.verseText('salah'), 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا');
    assert.equal(C.verseText('sabbih'), 'وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ الْغُرُوبِ');
    assert.equal(C.verseText('dhikr'), 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ');
    assert.equal(C.verseText('subhan'), 'فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ');
    assert.equal(C.verseWords('asr').filter(w => w === C.AYAH_MARK).length, 2);
    for (const v of C.VERSES) assert.ok(v.ref.startsWith('سورة'));
});

test('أرقام الساعة ١٢ خانة تبدأ من ١٢', () => {
    for (const n of C.NUMBERS) assert.equal(C.labels(n.id).length, 12);
    assert.equal(C.labels('english')[0], '12');
    assert.equal(C.labels('arabic')[3], '٣');
    assert.equal(C.labels('words')[6], 'six');
    assert.equal(C.labels('quarters-en')[1], null);
});

test('السعر بيتأكد مع العميل لحد ما الأسعار تتحط', () => {
    assert.equal(C.PRICES, null);
    assert.equal(C.price({ style: 'neon' }).quote, true);
    assert.match(C.EXCL, /التوصيل/);
    assert.match(C.EXCL, /التوريد/);
    assert.match(C.EXCL, /التركيب/);
});

test('رسالة الواتساب فيها التفاصيل ومن غير وسوم', () => {
    const t = C.waText({ style: 'quran', verse: 'dhikr', center: 'عائلة <script>' });
    assert.match(t, /آيات قرآنية/);
    assert.match(t, /سورة الرعد/);
    assert.doesNotMatch(t, /</);
});
