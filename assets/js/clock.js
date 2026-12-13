// استوديو الساعات (/clock) — أنواع الساعات اللي الورشة بتعملها، الآيات، الأرقام، الخامات، المقاسات، والإضاءة
// بيشتغل في المتصفح (window.FK_CLOCK) وفي الاختبارات (require). الأسعار فاضية لحد ما صاحب المتجر يأكدها.
(function (root) {
    const C = {};

    // الأنواع — من شغل الورشة الحقيقي (فولدر «ساعات» على الدرايف) ومن كلام صاحب المتجر
    C.STYLES = [
        { id: 'quran', label: 'آيات قرآنية', sub: 'آية حوالين الساعة على قرص خشب أو أكريليك', sizes: [40, 50, 60, 80], def: 60, base: true, verse: true, lights: ['none', 'halo'], numbers: ['dots', 'arabic', 'english', 'quarters-ar'] },
        { id: 'standoff', label: 'أرقام بارزة على الحيطة', sub: 'أرقام أكريليك لوحدها على الحيطة من غير قرص', sizes: [60, 80, 100, 120], def: 100, base: false, verse: false, lights: ['none', 'halo'], numbers: ['words', 'english', 'arabic', 'roman'] },
        { id: 'gears', label: 'ساعة التروس المضيئة', sub: 'تروس وأرقام رومانية وحلقة نور', sizes: [40, 50, 60, 80], def: 60, base: true, verse: false, lights: ['ring', 'none'], numbers: ['roman', 'english', 'arabic'] },
        { id: 'neon', label: 'ساعة نيون', sub: 'حلقة نيون على أكريليك شفاف', sizes: [40, 50, 60, 80], def: 50, base: false, verse: false, lights: ['neon'], numbers: ['quarters-en', 'english', 'arabic', 'lines'] }
    ];
    C.DEFAULT_STYLE = 'quran';

    // الآيات: الرسم الإملائي بالتشكيل كما في مصحف جامعة الملك سعود (quran.ksu.edu.sa) — اتراجعت حرف حرف
    // part = جزء من آية (بنكتب ده للعميل والورشة)
    C.VERSES = [
        { id: 'asr', label: 'سورة العصر', ref: 'سورة العصر، الآيات ١–٣', ayat: ['وَالْعَصْرِ', 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ', 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ'] },
        { id: 'salah', label: 'إِنَّ الصَّلَاةَ كَانَتْ…', ref: 'سورة النساء، من الآية ١٠٣', part: true, ayat: ['إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا'] },
        { id: 'sabbih', label: 'وَسَبِّحْ بِحَمْدِ رَبِّكَ…', ref: 'سورة ق، من الآية ٣٩', part: true, ayat: ['وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ الْغُرُوبِ'] },
        { id: 'dhikr', label: 'أَلَا بِذِكْرِ اللَّهِ…', ref: 'سورة الرعد، من الآية ٢٨', part: true, ayat: ['أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ'] },
        { id: 'subhan', label: 'فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ…', ref: 'سورة الروم، الآية ١٧', ayat: ['فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ'] }
    ];
    C.DEFAULT_VERSE = 'asr';
    C.AYAH_MARK = '۝';
    // كلمات الآية بالترتيب، وبين كل آية والتانية علامة آية
    C.verseWords = id => {
        const v = C.verseById(id), out = [];
        v.ayat.forEach((a, i) => { if (i) out.push(C.AYAH_MARK); a.split(/\s+/).filter(Boolean).forEach(w => out.push(w)); });
        return out;
    };
    C.verseText = id => C.verseById(id).ayat.join(` ${C.AYAH_MARK} `);

    // خطوط الآية (عربي بالتشكيل) — ملفاتها موجودة في /assets/fonts/signs
    C.VERSE_FONTS = [
        { id: 'naskh', label: 'نسخ', css: "'FKS Noto Naskh Arabic', serif", weight: 700 },
        { id: 'ruqaa', label: 'رقعة', css: "'FKS Aref Ruqaa', serif", weight: 700 },
        { id: 'kufi', label: 'كوفي', css: "'FKS Reem Kufi', sans-serif", weight: 700 },
        { id: 'messiri', label: 'المسيري', css: "'FKS El Messiri', sans-serif", weight: 700 }
    ];
    C.DEFAULT_VERSE_FONT = 'naskh';

    // شكل الأرقام
    const AR = ['١٢', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١'];
    const EN = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    const RO = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    C.NUMBERS = [
        { id: 'arabic', label: 'أرقام عربي ١٢' },
        { id: 'english', label: 'أرقام إنجليزي 12' },
        { id: 'roman', label: 'روماني XII' },
        { id: 'words', label: 'أرقام وكلام (twelve)' },
        { id: 'quarters-ar', label: '١٢ و٣ و٦ و٩ بس' },
        { id: 'quarters-en', label: '12 و3 و6 و9 بس' },
        { id: 'dots', label: 'نقط من غير أرقام' },
        { id: 'lines', label: 'شرط من غير أرقام' }
    ];
    // ١٢ خانة تبدأ من فوق (الساعة ١٢) وتمشي مع عقارب الساعة. null = مفيش رقم (نقطة أو شَرطة)
    C.labels = id => {
        switch (id) {
            case 'arabic': return AR.slice();
            case 'english': return EN.slice();
            case 'roman': return RO.slice();
            case 'words': return EN.map((n, i) => ({ 0: 'twelve', 3: 'three', 6: 'six', 9: 'nine' })[i] || n);
            case 'quarters-ar': return AR.map((n, i) => i % 3 === 0 ? n : null);
            case 'quarters-en': return EN.map((n, i) => i % 3 === 0 ? n : null);
            default: return new Array(12).fill(null);
        }
    };
    C.isArabicDigits = id => id === 'arabic' || id === 'quarters-ar';

    // الخامات. base = ينفع قرص، accent = ينفع أرقام/آية/تروس
    C.MATERIALS = [
        { id: 'wood', label: 'خشب طبيعي', base: true, accent: true, sw: 'linear-gradient(135deg,#a8784a,#d2a777 45%,#9b6b3f)' },
        { id: 'wood-dark', label: 'خشب غامق', base: true, accent: true, sw: 'linear-gradient(135deg,#3b2618,#6b4628 45%,#2f1e13)' },
        { id: 'black', label: 'أكريليك أسود', base: true, accent: true, sw: '#111' },
        { id: 'white', label: 'أكريليك أبيض', base: true, accent: true, sw: '#f4f3ee' },
        { id: 'gold-mirror', label: 'ذهبي مراية', base: false, accent: true, sw: 'linear-gradient(118deg,#5f4b2d,#c9a45e 25%,#fff1c4 30%,#ae8336 45%,#6e5328 55%,#d7b26a 75%,#fadf8f 80%,#8a6a33)' },
        { id: 'silver-mirror', label: 'فضي مراية', base: false, accent: true, sw: 'linear-gradient(118deg,#55595f,#c3c7cc 25%,#fff 30%,#a3a8ae 45%,#686c72 55%,#cdd1d5 75%,#fff 80%,#80858b)' }
    ];
    C.DEFAULTS = {
        quran: { base: 'black', accent: 'gold-mirror', numbers: 'dots' },
        standoff: { base: null, accent: 'black', numbers: 'words' },
        gears: { base: 'wood-dark', accent: 'gold-mirror', numbers: 'roman' },
        neon: { base: null, accent: 'white', numbers: 'quarters-en' }
    };

    C.LIGHTS = [
        { id: 'none', label: 'من غير إضاءة', sub: 'ساعة عادية' },
        { id: 'halo', label: 'إضاءة من ورا', sub: 'ليد مخفي بينوّر الحيطة حوالين الساعة' },
        { id: 'ring', label: 'حلقة نور', sub: 'ليد جوه حلقة أكريليك زي ساعة التروس' },
        { id: 'neon', label: 'نيون', sub: 'خراطيم نيون بتشتغل بمحوّل' }
    ];
    C.NEON_COLORS = [
        { id: 'warm', label: 'أبيض دافي', hex: '#ffd9a0' },
        { id: 'white', label: 'أبيض', hex: '#f4f8ff' },
        { id: 'pink', label: 'بينك', hex: '#ff4fb4' },
        { id: 'blue', label: 'أزرق', hex: '#3fa8ff' },
        { id: 'red', label: 'أحمر', hex: '#ff3b3b' },
        { id: 'green', label: 'أخضر', hex: '#3dff7a' },
        { id: 'purple', label: 'موف', hex: '#b264ff' },
        { id: 'ice', label: 'تركواز', hex: '#4ff0e6' }
    ];

    C.CENTER_MAX = 24; // أقصى عدد حروف للكلام اللي في نص الساعة (اسم العيلة مثلًا)

    // ---------- الأسعار ----------
    // فاضية لحد ما صاحب المتجر يأكد. لما تتأكد: PRICES[style][size] = سعر القطعة، ADDONS للإضاءة والمراية.
    C.PRICES = null;
    C.ADDONS = null;
    C.EXCL = 'السعر ده مش شامل التوصيل ولا التوريد ولا التركيب.';

    // ---------- أدوات ----------
    const byId = (list, id, def) => list.find(x => x.id === id) || list.find(x => x.id === def) || list[0];
    C.styleById = id => byId(C.STYLES, id, C.DEFAULT_STYLE);
    C.verseById = id => byId(C.VERSES, id, C.DEFAULT_VERSE);
    C.verseFontById = id => byId(C.VERSE_FONTS, id, C.DEFAULT_VERSE_FONT);
    C.numbersById = id => byId(C.NUMBERS, id, 'english');
    C.materialById = id => byId(C.MATERIALS, id, 'black');
    C.lightById = id => byId(C.LIGHTS, id, 'none');
    C.neonById = id => byId(C.NEON_COLORS, id, 'warm');
    C.cleanCenter = s => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, C.CENTER_MAX);
    C.clampQty = q => Math.max(1, Math.min(50, parseInt(q, 10) || 1));

    // بيصلّح أي اختيار مش مسموح بيه في النوع ده ويرجّع تصميم سليم
    C.normalize = (d) => {
        d = d || {};
        const st = C.styleById(d.style), def = C.DEFAULTS[st.id];
        const size = st.sizes.includes(Number(d.size)) ? Number(d.size) : st.def;
        const numbers = st.numbers.includes(d.numbers) ? d.numbers : def.numbers;
        const light = st.lights.includes(d.light) ? d.light : st.lights[0];
        const base = st.base ? (C.MATERIALS.some(m => m.id === d.base && m.base) ? d.base : def.base) : null;
        let accent = C.MATERIALS.some(m => m.id === d.accent && m.accent) ? d.accent : def.accent;
        if (base && accent === base) accent = def.accent === base ? 'gold-mirror' : def.accent; // الأرقام لازم تبان على القرص
        return {
            style: st.id, size, numbers, light, base, accent,
            verse: st.verse ? C.verseById(d.verse).id : null,
            verseFont: st.verse ? C.verseFontById(d.verseFont).id : null,
            neon: st.id === 'neon' ? C.neonById(d.neon).id : null,
            center: C.cleanCenter(d.center),
            qty: C.clampQty(d.qty)
        };
    };

    // السعر: null = بيتأكد مع العميل (لحد ما الأسعار تتأكد)
    C.price = (d) => {
        d = C.normalize(d);
        const t = C.PRICES && C.PRICES[d.style] && C.PRICES[d.style][d.size];
        if (!t) return { quote: true, qty: d.qty };
        let unit = t;
        if (C.ADDONS) {
            if (d.light === 'halo' && C.ADDONS.halo) unit += C.ADDONS.halo[d.size] || 0;
            if (/mirror/.test(d.accent) && C.ADDONS.mirror) unit += C.ADDONS.mirror[d.size] || 0;
        }
        return { quote: false, unit, qty: d.qty, total: unit * d.qty };
    };

    // اسم قصير للطلب
    C.title = (d) => {
        d = C.normalize(d);
        return `ساعة ${C.styleById(d.style).label} ${d.size} سم`;
    };

    // مواصفات للورشة والعميل (key/value)
    C.specs = (d) => {
        d = C.normalize(d);
        const st = C.styleById(d.style), out = [{ k: 'النوع', v: st.label }, { k: 'المقاس', v: d.style === 'standoff' ? `الأرقام على دايرة قطرها ${d.size} سم` : `قطر ${d.size} سم` }];
        if (d.verse) {
            const v = C.verseById(d.verse);
            out.push({ k: 'الآية', v: `${C.verseText(d.verse)} (${v.ref})` });
            out.push({ k: 'خط الآية', v: C.verseFontById(d.verseFont).label });
        }
        out.push({ k: 'الأرقام', v: C.numbersById(d.numbers).label });
        if (d.base) out.push({ k: 'القرص', v: C.materialById(d.base).label });
        if (d.style === 'neon') {
            out.push({ k: 'القرص', v: 'أكريليك شفاف' });
            out.push({ k: 'لون النيون', v: C.neonById(d.neon).label });
        } else {
            out.push({ k: d.style === 'quran' ? 'لون الآية والأرقام' : d.style === 'gears' ? 'لون الأرقام والترس اللي في النص' : 'لون الأرقام', v: C.materialById(d.accent).label });
        }
        out.push({ k: 'الإضاءة', v: C.lightById(d.light).label });
        if (d.center) out.push({ k: 'كلام في النص', v: `«${d.center}»` });
        if (d.qty > 1) out.push({ k: 'العدد', v: `${d.qty} ساعات` });
        return out;
    };

    // رسالة واتساب بتفاصيل التصميم
    C.waText = (d, priceLine) => {
        const lines = ['السلام عليكم، صمّمت ساعة من الموقع وعايز أطلبها:'].concat(C.specs(d).map(s => `• ${s.k}: ${s.v}`));
        if (priceLine) lines.push(priceLine);
        return lines.join('\n');
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = C;
    else root.FK_CLOCK = C;
})(typeof window !== 'undefined' ? window : this);
