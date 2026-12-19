// استوديو ستاندات الـQR وصفحة اللينكات — المقاسات والأسعار وفحص اللينكات في مكان واحد
// بيشتغل في المتصفح (window.FK_QR) وفي الاختبارات (require)
// الأسعار من صاحب الشغل (Dec 18): 10×15 بـ500 و15×20 بـ600، الاتنين فيهم QR وNFC وصفحة اللينكات ببلاش
(function (root) {
    const Q = {};

    // المقاسات: العرض × الارتفاع بالسنتي (الستاند واقف طولي)
    Q.SIZES = [
        { id: '10x15', w: 10, h: 15, label: '10 × 15', price: 500, desc: 'للكاشير والترابيزة' },
        { id: '15x20', w: 15, h: 20, label: '15 × 20', price: 600, desc: 'أوضح من بعيد، للمدخل والاستقبال' }
    ];
    // لون الأكريليك (نفس السعر)
    Q.COLORS = [
        { id: 'clear', label: 'شفاف', plate: 'rgba(235,242,246,.38)', edge: 'rgba(255,255,255,.75)', ink: '#111114', card: '#ffffff' },
        { id: 'black', label: 'أسود', plate: '#141417', edge: '#2c2c31', ink: '#111114', card: '#ffffff' },
        { id: 'white', label: 'أبيض', plate: '#f4f4f2', edge: '#d9d9d4', ink: '#111114', card: '#ffffff' }
    ];
    Q.MAX_LINKS = 12;
    Q.NOTE = 'السعر شامل الطباعة وشريحة الـNFC وصفحة اللينكات، ومن غير الشحن والتوريد والتركيب.';

    Q.sizeById = id => Q.SIZES.find(s => s.id === id) || Q.SIZES[0];
    Q.colorById = id => Q.COLORS.find(c => c.id === id) || Q.COLORS[0];
    Q.price = ({ size, qty }) => {
        const s = Q.sizeById(size), n = Math.max(1, Math.min(500, parseInt(qty, 10) || 1));
        return { unit: s.price, qty: n, total: s.price * n };
    };

    // ---------- اللينكات ----------
    // بنقبل http/https بس (مفيش javascript: ولا data: ولا ملفات) — ولو العميل كتب من غير https بنزودها
    const toLatin = s => String(s == null ? '' : s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    Q.normalizeUrl = raw => {
        let s = toLatin(raw).trim();
        if (!s || s.length > 300 || /[\s<>"'`\\]/.test(s)) return '';
        if (/^(www\.)?wa\.me\//i.test(s) || /^[a-z0-9.-]+\.[a-z]{2,}([/?#]|$)/i.test(s)) s = 'https://' + s;
        let u;
        try { u = new URL(s); } catch (e) { return ''; }
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
        if (u.username || u.password) return '';
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return ''; // مفيش IP ولا localhost
        const out = u.href;
        return out.length <= 300 && /^https?:\/\/[^\s<>"'`\\]+$/.test(out) ? out : '';
    };
    // رقم واتساب مصري → لينك wa.me
    Q.whatsappUrl = raw => {
        let p = toLatin(raw).replace(/[\s\-()+]/g, '');
        if (p.startsWith('0020')) p = '0' + p.slice(4); else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2);
        if (/^01[0125]\d{8}$/.test(p)) return 'https://wa.me/2' + p;
        return '';
    };
    // أيقونة ولون حسب الموقع (للعرض بس)
    const KINDS = [
        [/(^|\.)wa\.me$|whatsapp\.com$/, 'fa-brands fa-whatsapp', 'واتساب'],
        [/facebook\.com$|fb\.com$|fb\.me$/, 'fa-brands fa-facebook-f', 'فيسبوك'],
        [/instagram\.com$/, 'fa-brands fa-instagram', 'إنستجرام'],
        [/tiktok\.com$/, 'fa-brands fa-tiktok', 'تيك توك'],
        [/youtube\.com$|youtu\.be$/, 'fa-brands fa-youtube', 'يوتيوب'],
        [/(^|\.)x\.com$|twitter\.com$/, 'fa-brands fa-x-twitter', 'X'],
        [/snapchat\.com$/, 'fa-brands fa-snapchat', 'سناب شات'],
        [/linkedin\.com$/, 'fa-brands fa-linkedin-in', 'لينكد إن'],
        [/t\.me$|telegram\.me$/, 'fa-brands fa-telegram', 'تليجرام'],
        [/maps\.app\.goo\.gl$|google\.[a-z.]+$|goo\.gl$/, 'fa-solid fa-location-dot', 'خرائط جوجل'],
        [/ipn\.eg$|instapay/, 'fa-solid fa-money-bill-transfer', 'إنستاباي']
    ];
    Q.linkKind = url => {
        let h = ''; try { h = new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { }
        const k = KINDS.find(([re]) => re.test(h));
        return k ? { icon: k[1], label: k[2] } : { icon: 'fa-solid fa-link', label: h || 'لينك' };
    };

    // ---------- اسم الصفحة (fakret5shba.com/l/<الاسم>) ----------
    Q.SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;
    // أسامي محجوزة عشان محدش يعمل صفحة شكلها رسمي باسمنا أو باسم بنك/دفع
    const RESERVED = /(fakret|fekra|khashaba|5shba|admin|login|support|official|instapay|vodafone|cash|bank|paypal|google|facebook|meta|insta|tiktok|whatsapp|apple|amazon|edit|api|demo)/;
    Q.slugError = s => {
        s = String(s || '');
        if (!Q.SLUG_RE.test(s)) return 'اكتب من 3 لـ30 حرف إنجليزي صغير أو أرقام أو شرطة (-)، من غير مسافات';
        if (/--/.test(s)) return 'متكتبش شرطتين ورا بعض';
        if (RESERVED.test(s)) return 'الاسم ده محجوز، اختار اسم تاني (مثلًا اسم محلك)';
        return '';
    };
    Q.suggestSlug = name => {
        const s = toLatin(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/, '');
        return Q.slugError(s) ? '' : s;
    };
    Q.pageUrl = (slug, site) => (site || 'https://fakret5shba.com') + '/l/' + slug;

    // مفتاح التعديل السري (24 حرف) — بيتحفظ في lpKey ومحدش يقدر يقراه
    Q.makeKey = rand => {
        const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        const bytes = rand ? rand(24) : (() => { const b = new Uint8Array(24); (root.crypto || require('crypto').webcrypto).getRandomValues(b); return b; })();
        return Array.from(bytes, b => A[b % A.length]).join('');
    };
    Q.KEY_RE = /^[A-Za-z0-9]{24}$/;

    // الصفحة اللي بتتسجل في قاعدة البيانات (lp/<slug>) — نفس الحدود اللي في القواعد
    Q.cleanText = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
    Q.buildPage = ({ title, bio, links, logo, theme }) => {
        const out = { title: Q.cleanText(title, 60), bio: Q.cleanText(bio, 160), theme: theme === 'light' ? 'light' : 'dark', links: {} };
        (links || []).slice(0, Q.MAX_LINKS).forEach((l, i) => {
            const u = Q.normalizeUrl(l.u);
            const t = Q.cleanText(l.t, 40) || (u ? Q.linkKind(u).label : '');
            if (u && t) out.links['l' + String(i).padStart(2, '0')] = { t, u };
        });
        if (typeof logo === 'string' && logo.startsWith('data:image/jpeg;base64,') && logo.length < 90000) out.logo = logo;
        return out;
    };
    Q.pageProblems = p => {
        const errs = [];
        if (!p.title) errs.push('اكتب اسم المحل أو الاسم اللي هيظهر فوق');
        if (!Object.keys(p.links || {}).length) errs.push('حط لينك واحد على الأقل');
        return errs;
    };
    // ترتيب اللينكات زي ما العميل حطها
    Q.linkList = links => Object.keys(links || {}).sort().map(k => links[k]).filter(l => l && Q.normalizeUrl(l.u) === l.u);

    if (typeof module !== 'undefined' && module.exports) module.exports = Q;
    root.FK_QR = Q;
})(typeof window !== 'undefined' ? window : globalThis);
