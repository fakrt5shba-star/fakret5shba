// استوديو اللايت بوكس — الأنواع والمقاسات والأسعار ومقياس جودة الصورة في مكان واحد
// بيشتغل في المتصفح (window.FK_LIGHTBOX) وفي الاختبارات (require)
// الأسعار من لوحة الأسعار بتاعة فكرة خشبة (شاملة أول طباعة)
(function (root) {
    const L = {};

    // المقاسات: القصير × الطويل بالسنتي. الاسم زي ما هو مكتوب على لوحة الأسعار
    L.SIZES = [
        { id: '40x60', short: 40, long: 60, label: '40 × 60' },
        { id: '50x70', short: 50, long: 70, label: '50 × 70' },
        { id: '100x70', short: 70, long: 100, label: '100 × 70' }
    ];
    L.TYPES = [
        {
            id: 'easy', label: 'إيزي أوبن', en: 'Easy Open',
            desc: 'برواز ألومنيوم أسود بيتفتح من الحروف، وتغيّر الطباعة في ثواني.',
            prices: { '40x60': 2000, '50x70': 3000, '100x70': 5500 }
        },
        {
            id: 'magnetic', label: 'ماجنتيك', en: 'Magnetic',
            desc: 'برواز رفيع جدًا، والطباعة ماسكة بالمغناطيس من غير إطار باين.',
            prices: { '40x60': 2200, '50x70': 3300, '100x70': 6000 }
        }
    ];
    L.EXTRA_PRINT_PER_M2 = 500;   // طباعة إضافية تقريبًا 500 جنيه للمتر
    L.MIN_PX_PER_CM = 30;          // أقل من كده الصورة متنفعش للمقاس ده
    L.PRINT_PX_PER_CM = 40;        // ملف الطباعة اللي بيوصل (حوالي 100 DPI)

    L.sizeById = id => L.SIZES.find(s => s.id === id) || L.SIZES[0];
    L.typeById = id => L.TYPES.find(t => t.id === id) || L.TYPES[0];

    // العرض والارتفاع بالسنتي حسب الاتجاه (طولي / عرضي)
    L.dims = (sizeId, orient) => {
        const s = L.sizeById(sizeId);
        return orient === 'landscape' ? { w: s.long, h: s.short } : { w: s.short, h: s.long };
    };

    L.extraPrintPrice = sizeId => {
        const s = L.sizeById(sizeId);
        return Math.round((s.short * s.long / 10000) * L.EXTRA_PRINT_PER_M2 / 5) * 5;
    };

    L.price = ({ type, size, qty, extra }) => {
        const t = L.typeById(type), s = L.sizeById(size);
        const n = Math.max(1, parseInt(qty, 10) || 1);
        const frame = t.prices[s.id];
        const extraPrint = extra ? L.extraPrintPrice(s.id) : 0;
        const unit = frame + extraPrint;
        return { frame, extra: extraPrint, unit, qty: n, total: unit * n };
    };

    // الصورة بتملا البرواز (بتتقص من الجناب لو نسبتها مختلفة)، فبنحسب الجزء اللي هيتطبع بس
    L.fit = (imgW, imgH, sizeId, orient) => {
        const d = L.dims(sizeId, orient), ratio = d.w / d.h;
        const cropW = Math.min(imgW, imgH * ratio);
        const cropH = cropW / ratio;
        const pxPerCm = cropW / d.w;
        return {
            ok: pxPerCm >= L.MIN_PX_PER_CM - 1e-9,
            pxPerCm, cropW: Math.round(cropW), cropH: Math.round(cropH),
            need: { w: Math.round(d.w * L.MIN_PX_PER_CM), h: Math.round(d.h * L.MIN_PX_PER_CM) }
        };
    };
    L.anySizeFits = (imgW, imgH) => L.SIZES.some(s => L.fit(imgW, imgH, s.id, 'portrait').ok || L.fit(imgW, imgH, s.id, 'landscape').ok);
    L.bestOrientation = (imgW, imgH) => (imgW > imgH ? 'landscape' : 'portrait');
    L.quality = pxPerCm => (pxPerCm >= L.PRINT_PX_PER_CM ? 'excellent' : pxPerCm >= L.MIN_PX_PER_CM ? 'good' : 'weak');

    // مقاس ملف الطباعة: لحد 40 بيكسل للسنتي، ومن غير تكبير للصورة
    L.printSize = (imgW, imgH, sizeId, orient) => {
        const d = L.dims(sizeId, orient), f = L.fit(imgW, imgH, sizeId, orient);
        const w = Math.min(f.cropW, Math.round(d.w * L.PRINT_PX_PER_CM));
        return { w, h: Math.round(w * d.h / d.w) };
    };

    // تقسيم ملف الطباعة لحتت صغيرة عشان يترفع على Firebase بشريط تقدم
    L.chunk = (str, size) => {
        const out = [];
        for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
        return out;
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = L;
    else root.FK_LIGHTBOX = L;
})(typeof window !== 'undefined' ? window : globalThis);
