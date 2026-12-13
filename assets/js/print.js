// طلب الطباعة لوحدها (من غير برواز ولا فريم): قماش (فابريك / تكستايل) أو باك لايت
// بيشتغل في المتصفح (window.FK_PRINT) وفي الاختبارات (require)
// الأسعار من صاحب الشغل (13 ديسمبر 2026): الفابريك 650 ج.م للمتر المربع، والباك لايت 450 ج.م للمتر المربع
// السعر من غير الشحن والتوريد والتركيب
(function (root) {
    const P = {};

    P.MATERIALS = [
        { id: 'fabric', label: 'طباعة قماش (فابريك / تكستايل)', short: 'فابريك', perM2: 650,
          desc: 'للستاند الفابريك واللوح التكستايل اللي على فريم ألومنيوم. بتتشد على الفريم وشكلها مطفي ومش بيلمع.',
          presets: [[70, 150, 'وش ستاند 150×70'], [85, 200, 'وش ستاند 200×85'], [200, 100], [300, 200]] },
        { id: 'backlight', label: 'طباعة باك لايت', short: 'باك لايت', perM2: 450,
          desc: 'لبراويز اللايت بوكس المنوّرة (إيزي أوبن أو ماجنتيك). النور بيعدّي منها من ورا بالتساوي.',
          presets: [[40, 60, 'برواز 40×60'], [50, 70, 'برواز 50×70'], [70, 100, 'برواز 100×70']] }
    ];
    P.LIMITS = { min: 20, maxW: 600, maxH: 300 };   // بالسنتي (لسه هيتأكد من صاحب الشغل)
    P.matById = id => P.MATERIALS.find(m => m.id === id) || P.MATERIALS[0];

    // المقاس بالسنتي الصحيح، جوه الحدود. العرض لحد 6 متر والارتفاع لحد 3 متر (أو العكس لو اللوحة طولية)
    P.clamp = (v, min, max) => {
        const n = Number(String(v == null ? '' : v).replace(',', '.'));
        if (!isFinite(n) || n <= 0) return min;
        return Math.min(max, Math.max(min, Math.round(n)));
    };
    P.size = (w, h) => {
        const L = P.LIMITS;
        const W = P.clamp(w, L.min, L.maxW), H = P.clamp(h, L.min, L.maxW);
        // الضلع الصغير مايزيدش عن 3 متر
        if (Math.min(W, H) > L.maxH) return W <= H ? { w: L.maxH, h: H } : { w: W, h: L.maxH };
        return { w: W, h: H };
    };
    P.area = (w, h) => Math.round(w * h) / 10000;   // متر مربع

    // السعر: المساحة × سعر المتر، متقرّب لأقرب 5 جنيه
    P.price = ({ material, w, h, qty }) => {
        const m = P.matById(material), s = P.size(w, h), n = Math.max(1, parseInt(qty, 10) || 1);
        const m2 = P.area(s.w, s.h);
        const unit = Math.max(5, Math.round(m2 * m.perM2 / 5) * 5);
        return { material: m.id, perM2: m.perM2, w: s.w, h: s.h, m2, unit, qty: n, total: unit * n };
    };

    // الارتفاع اللي يخلّي المقاس على قد نسبة الصورة (من غير قص)
    P.heightForImage = (w, imgW, imgH) => (imgW > 0 && imgH > 0 ? Math.round(w * imgH / imgW) : w);

    // الجودة ملاحظة بس ومش بتمنع الطلب: بنحسّن الصورة عندنا قبل الطباعة
    // الباك لايت بيتشاف من قريب، والقماش الكبير بيتشاف من بعيد
    P.QUALITY = { backlight: { good: 15, excellent: 30 }, fabric: { good: 10, excellent: 20 } };
    P.quality = (pxPerCm, material) => {
        const q = P.QUALITY[material] || P.QUALITY.fabric;
        return pxPerCm >= q.excellent ? 'excellent' : pxPerCm >= q.good ? 'good' : 'weak';
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = P;
    else root.FK_PRINT = P;
})(typeof window !== 'undefined' ? window : globalThis);
