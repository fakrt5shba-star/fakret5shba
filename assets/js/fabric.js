// استوديو الفابريك والتكستايل — الموديلات والمقاسات والأسعار ومقياس جودة الصورة في مكان واحد
// بيشتغل في المتصفح (window.FK_FABRIC) وفي الاختبارات (require)
// الأسعار من صاحب الشغل (ديسمبر 2026):
//   ستاند فابريك مضيء وش وظهر 150×70 (مش بيتطوي) = 8,000 ج.م
//   ستاند فابريك مضيء وش وظهر 200×85 (بيتطوي) = 15,000 ج.م
//   تكستايل (فابريك) على الحيطة = 6,000 ج.م للمتر المربع (50 × 50 سم بـ 1,500)، لحد 6 متر عرض × 3 متر ارتفاع
//   الفريم ألومنيوم: 5 سم أو 8 سم لوش واحد، و10 سم للوش والضهر
(function (root) {
    const F = {};

    // ---------- الستاند (وش وظهر) ----------
    // w و h بالسنتي (العرض × الارتفاع)
    F.STANDS = [
        { id: 'stand-70x150', w: 70, h: 150, price: 8000, foldable: false, label: '150 × 70', desc: 'ثابت، مش بيتطوي' },
        { id: 'stand-85x200', w: 85, h: 200, price: 15000, foldable: true, label: '200 × 85', desc: 'بيتطوي وتشيله معاك' }
    ];
    F.STAND_DEPTH_CM = 10;          // فريم الوش والضهر 10 سم
    F.standById = id => F.STANDS.find(s => s.id === id) || F.STANDS[0];
    F.standPrice = ({ stand, qty }) => {
        const s = F.standById(stand), n = Math.max(1, parseInt(qty, 10) || 1);
        return { unit: s.price, qty: n, total: s.price * n };
    };

    // ---------- التكستايل على الحيطة (وش واحد) ----------
    F.WALL = {
        maxW: 600, maxH: 300,          // بالسنتي: لحد 6 متر × 3 متر
        minW: 50, minH: 50,            // أقل مقاس في الاستوديو (لسه هيتأكد من صاحب الشغل)
        step: 10,                      // المقاس بيتغير كل 10 سم
        perM2: 6000                    // 6,000 ج.م للمتر المربع: 50 × 50 سم بـ 1,500، و2 × 3 متر بـ 36,000 (كلام صاحب الشغل 13 ديسمبر)
    };
    F.FRAMES = [
        { id: 5, label: 'فريم 5 سم', desc: 'رفيع وشيك على الحيطة' },
        { id: 8, label: 'فريم 8 سم', desc: 'أعرض وأتقل' }
    ];
    F.frameById = id => F.FRAMES.find(f => f.id === Number(id)) || F.FRAMES[0];
    F.PER_M2 = F.WALL.perM2;

    // بيظبط المقاس جوه الحدود وعلى خطوة 10 سم
    F.clampCm = (v, min, max) => {
        const n = Number(String(v).replace(',', '.'));
        if (!isFinite(n)) return min;
        const r = Math.round(n / F.WALL.step) * F.WALL.step;
        return Math.min(max, Math.max(min, r));
    };
    F.wallSize = (w, h) => ({ w: F.clampCm(w, F.WALL.minW, F.WALL.maxW), h: F.clampCm(h, F.WALL.minH, F.WALL.maxH) });
    F.area = (w, h) => Math.round(w * h) / 10000;   // متر مربع
    F.wallPrice = ({ w, h, qty }) => {
        const s = F.wallSize(w, h), n = Math.max(1, parseInt(qty, 10) || 1);
        const m2 = F.area(s.w, s.h);
        const unit = Math.round(m2 * F.PER_M2);
        return { w: s.w, h: s.h, m2, unit, qty: n, total: unit * n };
    };

    // ---------- جودة الصورة ----------
    // الصورة بتملا الوش كله (بتتقص من الجناب لو نسبتها مختلفة)، فبنحسب الجزء اللي هيتطبع بس
    F.fit = (imgW, imgH, wCm, hCm) => {
        const ratio = wCm / hCm;
        const cropW = Math.min(imgW, imgH * ratio);
        const cropH = cropW / ratio;
        return { cropW: Math.round(cropW), cropH: Math.round(cropH), pxPerCm: cropW / wCm, trimmed: Math.abs(imgW / imgH - ratio) / ratio > 0.04 };
    };
    // الستاند بيتشاف من قريب (زي اللايت بوكس): 30 بيكسل للسنتي كويس و40 ممتاز
    // الحيطة الكبيرة بتتشاف من بعيد: 10 كويس و20 ممتاز
    F.QUALITY = { stand: { good: 30, excellent: 40 }, wall: { good: 10, excellent: 20 } };
    F.quality = (pxPerCm, kind) => {
        const q = F.QUALITY[kind] || F.QUALITY.stand;
        return pxPerCm >= q.excellent ? 'excellent' : pxPerCm >= q.good ? 'good' : 'weak';
    };
    // أقل مقاس صورة عشان الجودة تبقى "كويسة"
    F.needPx = (wCm, hCm, kind) => {
        const q = F.QUALITY[kind] || F.QUALITY.stand;
        return { w: Math.round(wCm * q.good), h: Math.round(hCm * q.good) };
    };

    // مقاس ملف الطباعة: من غير تكبير للصورة، وبحد أقصى عشان الموبايل يقدر يعمله ويرفعه
    F.MAX_PRINT_PX = 12000000;     // 12 ميجابيكسل
    F.MAX_PRINT_SIDE = 8000;
    F.printSize = (srcW, srcH, wCm, hCm, pxPerCmCap) => {
        const ratio = wCm / hCm;
        let w = Math.min(srcW, srcH * ratio, wCm * (pxPerCmCap || 40));
        let h = w / ratio;
        const k = Math.min(1, F.MAX_PRINT_SIDE / Math.max(w, h), Math.sqrt(F.MAX_PRINT_PX / (w * h)));
        w = Math.max(1, Math.floor(w * k)); h = Math.max(1, Math.floor(w / ratio));
        return { w, h };
    };

    // نسبة الصورة المناسبة بأرقام بسيطة (للكلام اللي العميل بينسخه لـ ChatGPT أو Claude)
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    F.ratioText = (w, h) => { const g = gcd(Math.round(w), Math.round(h)) || 1; return `${Math.round(w) / g}:${Math.round(h) / g}`; };
    F.cmText = cm => (cm % 100 === 0 ? `${cm / 100} متر` : cm > 100 ? `${(cm / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })} متر` : `${cm} سم`);

    // الكلام اللي العميل ينسخه ويديه لـ ChatGPT أو Claude عشان يعمله التصميم
    F.aiPrompt = ({ w, h, what, kind }) => {
        const ratio = F.ratioText(w, h);
        const orient = w > h ? 'عرضي' : w < h ? 'طولي' : 'مربع';
        const place = kind === 'stand' ? 'ستاند إعلاني مضيء (الإضاءة من ورا القماش)' : 'لوحة قماش (تكستايل) كبيرة على حيطة';
        return [
            `اعمل لي تصميم إعلان لـ ${place}، مقاسه ${w} سم عرض × ${h} سم ارتفاع (${orient}، نسبة ${ratio}).`,
            what ? `النشاط: ${what}.` : 'النشاط: [اكتب هنا اسم محلك ونشاطك].',
            'عايز الكلام كبير وواضح يتقري من بعيد، وألوان قوية، ومن غير كلام صغير على الأطراف.',
            'اطلع الصورة بأعلى جودة ممكنة وبنفس النسبة بالظبط.'
        ].join('\n');
    };

    // تقسيم ملف الطباعة لحتت صغيرة عشان يترفع على Firebase بشريط تقدم
    F.chunk = (str, size) => {
        const out = [];
        for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
        return out;
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = F;
    else root.FK_FABRIC = F;
})(typeof window !== 'undefined' ? window : globalThis);
