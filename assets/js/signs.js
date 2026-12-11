// استوديو اللوح الإرشادية — التصميمات والمقاسات والألوان والتركيب والأسعار في مكان واحد
// بيشتغل في المتصفح (window.FK_SIGNS) وفي الاختبارات (require)
// كل الأرقام هنا قابلة للتعديل من غير ما نلمس الصفحة
(function (root) {
    const G = {};

    // المقاسات بالسنتي (العرض × الارتفاع) والسعر للقطعة. من غير مسامير.
    G.SIZES = [
        { id: '20x10', w: 20, h: 10, price: 300 },
        { id: '30x20', w: 30, h: 20, price: 550 },
        { id: '30x40', w: 30, h: 40, price: 900 },
        { id: '50x60', w: 50, h: 60, price: 1800 },
        { id: '100x70', w: 100, h: 70, price: 3500, noOrder: true }   // بيفضل في حساب الأسعار بس، مش بنستقبل أوردرات بيه
    ];

    // الخامات: بنفس القايمة للوحة نفسها وللكتابة اللي عليها (السعر واحد)
    G.MATERIALS = [
        { id: 'gold-mirror', label: 'ذهبي مراية', css: 'linear-gradient(135deg,#8a6a1d 0%,#f6e08a 22%,#c9a13a 45%,#fff0a8 60%,#a77d22 82%,#e9cf72 100%)', solid: '#d4af37', mirror: true },
        { id: 'silver-mirror', label: 'فضي مراية', css: 'linear-gradient(135deg,#7d8186 0%,#f4f5f7 22%,#b9bdc3 45%,#ffffff 60%,#8c9096 82%,#e5e7ea 100%)', solid: '#c4c8cd', mirror: true },
        { id: 'acrylic-black', label: 'أكليريك أسود', css: 'linear-gradient(135deg,#0b0b0c,#232326 50%,#0b0b0c)', solid: '#111111' },
        { id: 'acrylic-white', label: 'أكليريك أبيض', css: 'linear-gradient(135deg,#ffffff,#ecebe6 55%,#ffffff)', solid: '#f4f3ee' },
        { id: 'acrylic-blue', label: 'أكليريك أزرق', css: 'linear-gradient(135deg,#0d3b8e,#2459c4 50%,#0d3b8e)', solid: '#1c4fb3' }
    ];

    // التركيب: دبل فيس في الضهر (من غير زيادة) أو تخريم بمسامير بصمة
    G.NAIL_COUNT = 4;
    G.NAILS = [
        { id: 'silver', label: 'مسمار بصمة فضي', unit: 10, solid: '#c4c8cd' },
        { id: 'silver-tall', label: 'مسمار بصمة فضي (ارتفاع أكتر من 4 سم)', unit: 20, solid: '#c4c8cd', tall: true },
        { id: 'gold', label: 'مسمار بصمة ذهبي', unit: 30, solid: '#d4af37' },
        { id: 'black', label: 'مسمار بصمة أسود', unit: 40, solid: '#111111' }
    ];
    // عرض: كل 6 قطع من المقاس ده بسعر 5 (القطعة السادسة هدية). بيتحسب على كل التصميمات مع بعض.
    G.PROMO = { size: '20x10', every: 6 };
    G.FREE_DESIGN_CONVERT = true;   // تحويل أي صورة لفيكتور من غير زيادة
    G.MIN_UPLOAD_SIDE = 600;        // أقل ضلع للصورة المرفوعة (بيكسل)

    // خطوط الكتابة الحرة. هنضيف هنا خطوط الورشة بعد ما تتبعت.
    // خطوط «اكتب نصك»: 10 عربي و10 إنجليزي (Google Fonts، ملفاتها في /assets/fonts/signs و@font-face في sign-fonts.css)
    G.FONTS = [
        { id: 'cairo', label: 'Cairo', lang: 'ar', css: "'FKS Cairo', sans-serif", weight: 700 },
        { id: 'tajawal', label: 'Tajawal', lang: 'ar', css: "'FKS Tajawal', sans-serif", weight: 800 },
        { id: 'almarai', label: 'Almarai', lang: 'ar', css: "'FKS Almarai', sans-serif", weight: 800 },
        { id: 'alexandria', label: 'Alexandria', lang: 'ar', css: "'FKS Alexandria', sans-serif", weight: 700 },
        { id: 'changa', label: 'Changa', lang: 'ar', css: "'FKS Changa', sans-serif", weight: 700 },
        { id: 'lalezar', label: 'Lalezar', lang: 'ar', css: "'FKS Lalezar', sans-serif", weight: 400 },
        { id: 'reem-kufi', label: 'Reem Kufi', lang: 'ar', css: "'FKS Reem Kufi', sans-serif", weight: 700 },
        { id: 'el-messiri', label: 'El Messiri', lang: 'ar', css: "'FKS El Messiri', sans-serif", weight: 700 },
        { id: 'aref-ruqaa', label: 'Aref Ruqaa', lang: 'ar', css: "'FKS Aref Ruqaa', sans-serif", weight: 700 },
        { id: 'noto-naskh-arabic', label: 'Noto Naskh Arabic', lang: 'ar', css: "'FKS Noto Naskh Arabic', sans-serif", weight: 700 },
        { id: 'montserrat', label: 'Montserrat', lang: 'en', css: "'FKS Montserrat', 'FKS Cairo', sans-serif", weight: 800 },
        { id: 'poppins', label: 'Poppins', lang: 'en', css: "'FKS Poppins', 'FKS Cairo', sans-serif", weight: 700 },
        { id: 'oswald', label: 'Oswald', lang: 'en', css: "'FKS Oswald', 'FKS Cairo', sans-serif", weight: 600 },
        { id: 'bebas-neue', label: 'Bebas Neue', lang: 'en', css: "'FKS Bebas Neue', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'anton', label: 'Anton', lang: 'en', css: "'FKS Anton', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'archivo-black', label: 'Archivo Black', lang: 'en', css: "'FKS Archivo Black', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'allerta-stencil', label: 'Allerta Stencil', lang: 'en', css: "'FKS Allerta Stencil', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'saira-stencil-one', label: 'Saira Stencil One', lang: 'en', css: "'FKS Saira Stencil One', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'stardos-stencil', label: 'Stardos Stencil', lang: 'en', css: "'FKS Stardos Stencil', 'FKS Cairo', sans-serif", weight: 700 },
        { id: 'big-shoulders-stencil', label: 'Big Shoulders Stencil', lang: 'en', css: "'FKS Big Shoulders Stencil', 'FKS Cairo', sans-serif", weight: 800 }
    ];

    G.TEMPLATES = [
        { id: "wc", label: "W.C", cat: "حمام", w: 1685, h: 833 },
        { id: "wc-both", label: "W.C رجال وسيدات", cat: "حمام", w: 1684, h: 833 },
        { id: "wc-man", label: "W.C رجال", cat: "حمام", w: 1684, h: 833 },
        { id: "wc-woman", label: "W.C سيدات", cat: "حمام", w: 1683, h: 834 },
        { id: "men-icon", label: "رجال (أيقونة)", cat: "حمام", w: 1684, h: 833 },
        { id: "women-icon", label: "سيدات (أيقونة)", cat: "حمام", w: 1685, h: 833 },
        { id: "wc-men-icon", label: "W.C رجال أيقونة", cat: "حمام", w: 1684, h: 833 },
        { id: "wc-women-icon", label: "W.C سيدات أيقونة", cat: "حمام", w: 1684, h: 833 },
        { id: "toilet", label: "TOILET", cat: "حمام", w: 1684, h: 833 },
        { id: "washroom", label: "مغسلة", cat: "حمام", w: 1684, h: 833 },
        { id: "exit", label: "Exit", cat: "طوارئ وأمان", w: 1684, h: 834 },
        { id: "no-smoking", label: "ممنوع التدخين", cat: "طوارئ وأمان", w: 1684, h: 834 },
        { id: "no-shoes", label: "ممنوع الدخول بالحذاء", cat: "طوارئ وأمان", w: 1684, h: 833 },
        { id: "cctv", label: "المكان مراقب بالكاميرات", cat: "طوارئ وأمان", w: 1684, h: 833 },
        { id: "keep-clean", label: "حافظ على نظافة المكان", cat: "طوارئ وأمان", w: 1684, h: 833 },
        { id: "waste-room", label: "غرفة النفايات", cat: "طوارئ وأمان", w: 1684, h: 834 },
        { id: "idara", label: "الإدارة", cat: "مكاتب", w: 1686, h: 828 },
        { id: "reception-ar", label: "الاستقبال", cat: "مكاتب", w: 1686, h: 829 },
        { id: "reception-en", label: "Reception", cat: "مكاتب", w: 1684, h: 833 },
        { id: "manager-office", label: "مكتب المدير", cat: "مكاتب", w: 1684, h: 833 },
        { id: "admin-office", label: "مكتب الإدارة", cat: "مكاتب", w: 1684, h: 833 },
        { id: "inquiries", label: "مكتب الاستعلامات", cat: "مكاتب", w: 1684, h: 834 },
        { id: "administration-office", label: "Administration Office", cat: "مكاتب", w: 1684, h: 833 },
        { id: "general-manager", label: "المدير العام", cat: "مكاتب", w: 1684, h: 833 },
        { id: "meetings-ar", label: "الاجتماعات", cat: "مكاتب", w: 1683, h: 834 },
        { id: "meeting-room", label: "Meeting Room", cat: "مكاتب", w: 1684, h: 833 },
        { id: "classes-room", label: "Classes Room", cat: "مكاتب", w: 1684, h: 833 },
        { id: "workers", label: "عمال", cat: "مكاتب", w: 1684, h: 834 },
        { id: "kitchen-ar", label: "المطبخ", cat: "ضيافة", w: 1685, h: 833 },
        { id: "kitchen-en", label: "kitchen", cat: "ضيافة", w: 1680, h: 833 },
        { id: "buffet", label: "Buffet", cat: "ضيافة", w: 1684, h: 833 },
        { id: "cafeteria", label: "الكافتيريا", cat: "ضيافة", w: 1684, h: 833 },
        { id: "rest", label: "إستراحة", cat: "ضيافة", w: 1684, h: 833 },
        { id: "prayer", label: "مصلى", cat: "ضيافة", w: 1684, h: 834 },
        { id: "mosque", label: "مسجد", cat: "ضيافة", w: 1684, h: 833 },
        { id: "doctor-title", label: "الطبيب", cat: "عيادات", w: 1685, h: 829 },
        { id: "doctor", label: "الدكتور", cat: "عيادات", w: 1685, h: 829 },
        { id: "dental", label: "عيادة الأسنان", cat: "عيادات", w: 1684, h: 834 },
        { id: "lab", label: "المختبر", cat: "عيادات", w: 1684, h: 833 },
        { id: "clinic1", label: "CLINIC 1", cat: "عيادات", w: 1684, h: 834 },
        { id: "clinic2", label: "CLINIC 2", cat: "عيادات", w: 1684, h: 833 },
        { id: "exam-room", label: "غرفة الكشف", cat: "عيادات", w: 1685, h: 832 },
        { id: "visits", label: "غرفة الزيارات", cat: "عيادات", w: 1684, h: 833 },
        { id: "sterilization", label: "غرفة التعقيم", cat: "عيادات", w: 1684, h: 834 },
        { id: "hall1", label: "قاعة 1", cat: "أرقام", w: 1684, h: 833 },
        { id: "hall2", label: "قاعة 2", cat: "أرقام", w: 1684, h: 834 },
        { id: "hall3", label: "قاعة 3", cat: "أرقام", w: 1684, h: 833 },
        { id: "room1", label: "ROOM 1 / قاعة 1", cat: "أرقام", w: 1684, h: 833 },
        { id: "room2", label: "ROOM 2 / قاعة 2", cat: "أرقام", w: 1684, h: 834 }
    ];
    G.CATEGORIES = ["حمام", "طوارئ وأمان", "مكاتب", "ضيافة", "عيادات", "أرقام"];

    // مقاس حر: السعر بيتحسب من المساحة بالسنتي، وبيتغير مع كل سنتي. بين نقط الجدول فوق بنحسب خط مستقيم،
    // وتحت الأصغر بـ1.5 ج للسنتي المربع (بحد أدنى 100)، وفوق الأكبر بـ0.5 ج للسنتي المربع.
    G.CUSTOM = { min: 5, maxLong: 60, maxShort: 50 };   // أكبر مقاس بنستقبله: 50×60 سم
    G.ORDERABLE = () => G.SIZES.filter(s => !s.noOrder);
    G.priceForArea = (w, h) => {
        const a = w * h, pts = G.SIZES.map(s => [s.w * s.h, s.price]).sort((x, y) => x[0] - y[0]);
        let p;
        if (a <= pts[0][0]) p = Math.max(100, a * (pts[0][1] / pts[0][0]));
        else if (a >= pts[pts.length - 1][0]) p = a * (pts[pts.length - 1][1] / pts[pts.length - 1][0]);
        else {
            let i = 1; while (pts[i][0] < a) i++;
            const [a0, p0] = pts[i - 1], [a1, p1] = pts[i];
            p = p0 + (p1 - p0) * (a - a0) / (a1 - a0);
        }
        return Math.round(p / 5) * 5;
    };
    G.customOk = (w, h) => {
        w = Number(w); h = Number(h);
        if (!(w >= G.CUSTOM.min && h >= G.CUSTOM.min)) return false;
        return Math.max(w, h) <= G.CUSTOM.maxLong && Math.min(w, h) <= G.CUSTOM.maxShort;
    };
    G.sizeById = id => G.SIZES.find(s => s.id === id) || G.SIZES[0];
    // مقاس السطر: جاهز من الجدول أو حر (size === 'custom' مع cw/ch بالسنتي)
    G.lineSize = ln => {
        if (ln.size !== 'custom') { const p = G.sizeById(ln.size); return p.noOrder ? { ...p, price: 0 } : p; }
        const w = Math.round(Number(ln.cw) * 10) / 10 || G.CUSTOM.min, h = Math.round(Number(ln.ch) * 10) / 10 || G.CUSTOM.min;
        const same = (G.SIZES.find(s => (s.w === w && s.h === h) || (s.w === h && s.h === w)) || {}).id;
        return { id: 'custom', w, h, price: G.customOk(w, h) ? G.priceForArea(w, h) : 0, custom: true, presetId: same };
    };
    G.materialById = id => G.MATERIALS.find(m => m.id === id) || G.MATERIALS[2];
    G.nailById = id => G.NAILS.find(n => n.id === id) || G.NAILS[0];
    G.templateById = id => G.TEMPLATES.find(t => t.id === id) || null;
    G.fontById = id => G.FONTS.find(f => f.id === id) || G.FONTS[0];

    // الكتابة عمرها ما تبقى بنفس لون اللوحة
    G.resolveInk = (plateId, inkId) => {
        if (plateId !== inkId) return inkId;
        return plateId === 'acrylic-black' ? 'gold-mirror' : 'acrylic-black';
    };

    // سعر سطر واحد (قطعة × عدد). الدبل فيس من غير زيادة، والتخريم = 4 مسامير.
    G.lineUnit = ln => {
        const base = G.lineSize(ln).price;
        const nails = ln.mount === 'nails' ? G.NAIL_COUNT * G.nailById(ln.nail).unit : 0;
        return { base, nails, unit: base + nails };
    };
    G.lineTotal = ln => {
        const q = Math.max(1, parseInt(ln.qty, 10) || 1), u = G.lineUnit(ln);
        return { ...u, qty: q, total: u.unit * q };
    };
    // السلة كلها: مجموع السطور - هدايا العرض
    G.cartTotal = lines => {
        const rows = lines.map(G.lineTotal);
        const subTotal = rows.reduce((s, r) => s + r.total, 0);
        const promoQty = lines.reduce((n, l, i) => n + (G.lineSize(l).presetId === G.PROMO.size || l.size === G.PROMO.size ? rows[i].qty : 0), 0);
        const freeCount = Math.floor(promoQty / G.PROMO.every);
        const discount = freeCount * G.sizeById(G.PROMO.size).price;
        const toNext = G.PROMO.every - 1 - (promoQty % G.PROMO.every);   // كام قطعة كمان بسعر كامل قبل القطعة الهدية
        return { rows, subTotal, promoQty, freeCount, discount, total: subTotal - discount, toNext };
    };

    G.lineLabel = ln => {
        const t = ln.tpl === 'text' ? 'نص: ' + (ln.text || '') : ln.tpl === 'upload' ? 'تصميم العميل' : (G.templateById(ln.tpl) || {}).label || ln.tpl;
        return t;
    };

    // أبعاد الصورة المرفوعة تكفي ولا لأ
    G.uploadOk = (w, h) => Math.min(w, h) >= G.MIN_UPLOAD_SIDE;

    // تقسيم ملف الطباعة لحتت صغيرة عشان يترفع على Firebase
    G.chunk = (str, size) => {
        const out = [];
        for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
        return out;
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = G;
    else root.FK_SIGNS = G;
})(typeof window !== 'undefined' ? window : globalThis);
