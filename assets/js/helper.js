// مساعد العميل: زرار واتساب ظاهر دايمًا + زرار «ساعدني أختار» + تذكير صغير من وقت للتاني
// store.js بيحمّل الملف ده لوحده في كل صفحات المتجر (FK.renderChrome)، فمفيش حاجة تتضاف للصفحات.
// المنطق نفسه (إمتى يظهر التذكير وبيقول إيه) دوال صافية متصدّرة للاختبارات في tools/tests/helper.test.js
(function (root) {
    // ---------- دليل الاستوديوهات ----------
    // استوديو جديد؟ ضيف سطر هنا وخلاص: key = اسم الصفحة اللي بيتبعت لـ FK.renderChrome
    const GUIDE = [
        { key: 'studio', href: '/index2', title: 'لوحة Open / Closed لمحلك', sub: 'صمّمها بنفسك وشوف سعرها على طول' },
        { key: 'lightbox', href: '/lightbox', title: 'لايت بوكس بصورتك', sub: 'ارفع صورتك أو اللوجو وشوف الشكل والسعر' },
        { key: 'signs', href: '/signs', title: 'لوحة إرشادية', sub: 'حمامات، مكاتب، أدوار، أرقام غرف' },
        { key: 'neon', href: '/neon', title: 'نيون باسمك أو باللوجو', sub: 'اكتب الكلام واختار اللون والمقاس' },
        { key: 'wall', href: '/wall', title: 'حروف على حيطتك', sub: 'اسم أو لوجو أو جملة على الحيطة بمقاسك' },
        { key: 'clock', href: '/clock', title: 'ساعة حيطة', sub: 'آيات قرآنية أو أرقام بارزة أو نيون' },
        { key: 'villa', href: '/villa-sign', title: 'يافطة بيتك أو فيلتك', sub: 'أكريليك منوّر أو أرقام ستانلس على مدخل البيت' },
        { key: 'fabric', also: ['textile'], href: '/fabric', title: 'ستاند فابريك أو تكستايل مضيء', sub: 'صورتك مطبوعة قماش ومنوّرة بمقاسك' },
        { key: 'products', href: '/products', title: 'منتجات جاهزة وهدايا', sub: 'اختار من الشغل الجاهز واطلب في دقيقة' },
        { key: 'business', href: '/business', title: 'شغل لشركة أو كمية كبيرة', sub: 'لوحات وإضاءة لمكانك وعرض سعر' },
        { key: 'track', href: '/track', title: 'تابع طلبك', sub: 'عندك طلب؟ شوف وصل لفين' }
    ];
    const STUDIOS = ['studio', 'lightbox', 'signs', 'neon', 'wall', 'clock', 'villa', 'fabric', 'textile'];
    // صفحات مفيهاش تذكير (العميل بيملا فورم أو بيتابع طلب)، بس زرار الواتساب والدليل موجودين
    const QUIET = ['quote', 'order', 'track', 'privacy', 'contact', '404'];
    const PAGE_NAMES = { home: 'الرئيسية', products: 'المنتجات', categories: 'الأقسام', business: 'حلول الشركات', studio: 'استوديو Open / Closed', lightbox: 'استوديو اللايت بوكس', signs: 'استوديو اللوحة الإرشادية', neon: 'استوديو النيون', wall: 'استوديو الحروف على الحيطة', clock: 'استوديو الساعات', villa: 'استوديو يافطة البيت', fabric: 'استوديو ستاند الفابريك', textile: 'استوديو التكستايل', about: 'عن فكرة خشبة', quote: 'عرض السعر', track: 'تتبع الطلب' };

    // ---------- مواعيد التذكير ----------
    const RULES = {
        firstDelay: 30e3,       // أول تذكير بعد ٣٠ ثانية في الصفحة
        studioDelay: 45e3,      // في الاستوديوهات بعد ٤٥ ثانية، علشان ميقاطعش وهو بيصمّم
        gap: 4 * 60e3,          // بين كل تذكير والتاني ٤ دقايق على الأقل (حتى لو نقل صفحة)
        perDay: 3,              // ٣ مرات في اليوم بالكتير
        snooze: 24 * 3600e3,    // لو قفله بـ × أو كلمنا واتساب: مفيش تذكير ٢٤ ساعة
        visible: 20e3,          // التذكير بيختفي لوحده بعد ٢٠ ثانية
        retry: 15e3             // لو العميل مشغول (بيكتب/فاتح نافذة) نستنى ١٥ ثانية ونشوف تاني
    };
    const dayKey = now => new Date(now).toISOString().slice(0, 10);

    // هل ينفع التذكير يظهر دلوقتي؟ state = { last, day, count, snoozeUntil }
    function canRemind(state, now, page) {
        if (QUIET.includes(page)) return false;
        const s = state || {};
        if (s.snoozeUntil && now < s.snoozeUntil) return false;
        if (s.last && now - s.last < RULES.gap) return false;
        if (s.day === dayKey(now) && (s.count || 0) >= RULES.perDay) return false;
        return true;
    }
    const firstDelay = page => STUDIOS.includes(page) ? RULES.studioDelay : RULES.firstDelay;
    function markShown(state, now) {
        const s = Object.assign({}, state);
        if (s.day !== dayKey(now)) { s.day = dayKey(now); s.count = 0; }
        s.count = (s.count || 0) + 1;
        s.last = now;
        return s;
    }
    const snoozed = (state, now) => Object.assign({}, state, { snoozeUntil: now + RULES.snooze });

    // التذكير بيقول إيه حسب الصفحة والسلة
    function reminderFor(page, cartCount) {
        if (cartCount > 0 && page !== 'order') return {
            kind: 'cart',
            text: cartCount === 1 ? 'سلتك فيها منتج مستنيك، كمّل طلبك في دقيقة.' : `سلتك فيها ${cartCount} منتجات مستنياك، كمّل طلبك في دقيقة.`,
            actions: ['cart', 'wa']
        };
        if (STUDIOS.includes(page)) return { kind: 'studio', text: 'محتار في التصميم أو المقاس؟ ابعتلنا فكرتك أو صورة على واتساب ونظبطهالك.', actions: ['wa', 'guide'] };
        if (page === 'business') return { kind: 'business', text: 'عايز عرض سعر بسرعة؟ ابعتلنا المقاسات والكمية على واتساب ونرد عليك.', actions: ['wa', 'guide'] };
        return { kind: 'guide', text: 'مش عارف تبدأ منين؟ قولّي عايز تعمل إيه وأوديك للمكان الصح.', actions: ['guide', 'wa'] };
    }

    // رسالة الواتساب الجاهزة حسب الصفحة
    function waText(page, url) {
        if (page === 'product' && url) return 'السلام عليكم، عندي استفسار عن المنتج ده: ' + url;
        if (STUDIOS.includes(page)) return `السلام عليكم، أنا في ${PAGE_NAMES[page]} على الموقع ومحتاج مساعدة في التصميم`;
        if (PAGE_NAMES[page] && page !== 'home') return `السلام عليكم، أنا في صفحة ${PAGE_NAMES[page]} على الموقع وعندي استفسار`;
        return 'السلام عليكم، عندي استفسار عن منتجات فكرة خشبة';
    }
    const guideFor = page => GUIDE.filter(g => g.key !== page && !(g.also || []).includes(page));

    const API = { GUIDE, STUDIOS, QUIET, RULES, canRemind, firstDelay, markShown, snoozed, reminderFor, waText, guideFor, dayKey };
    if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
    root.FK_HELPER = API;

    // ---------- الواجهة في المتصفح ----------
    const doc = root.document;
    const FK = root.FK || {};
    const CFG = root.FK_CONFIG || {};
    const me = doc.currentScript;
    let page = (me && me.dataset.page) || '';
    if (page === 'products' && /^\/product(\.html)?$/.test(location.pathname)) page = 'product';
    if (doc.getElementById('fkHelper')) return;

    const STATE_KEY = 'fk_helper_v1';
    const readState = () => { try { return JSON.parse(localStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; } };
    const saveState = s => { try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch (e) { } };
    const cartCount = () => { try { return (JSON.parse(localStorage.getItem('fk_cart_v2')) || []).reduce((n, i) => n + (+i.qty || 0), 0); } catch (e) { return 0; } };
    const track = (e, p) => { try { FK.track && FK.track(e, Object.assign({ page }, p)); } catch (err) { } };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const waHref = () => `https://wa.me/${CFG.whatsappSales}?text=${encodeURIComponent(waText(page, location.href.split('#')[0]))}`;
    const waIcon = s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4A9.9 9.9 0 1 0 12.04 2Zm5.8 14.1c-.25.7-1.45 1.33-2 1.37-.52.05-1 .24-3.4-.7-2.86-1.13-4.67-4.06-4.81-4.25-.14-.19-1.15-1.53-1.15-2.92s.73-2.07.99-2.36c.26-.28.56-.35.75-.35l.54.01c.17.01.41-.07.64.49.24.57.8 1.96.87 2.1.07.14.12.31.02.5-.09.19-.14.31-.28.47-.14.17-.3.37-.42.5-.14.14-.29.29-.12.57.16.28.73 1.2 1.57 1.95 1.08.96 1.99 1.26 2.27 1.4.28.14.45.12.61-.07.17-.19.71-.83.9-1.11.19-.28.38-.24.64-.14.26.09 1.65.78 1.93.92.28.14.47.21.54.33.07.12.07.68-.18 1.38Z"/></svg>`;

    const css = `
.wa-float.fkh-wa{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;position:fixed;z-index:820;background:#25D366;color:#fff;border:0;border-radius:999px;box-shadow:0 8px 22px #0b5d2a44;text-decoration:none;font:800 14px/1 'Cairo',system-ui,sans-serif}
.wa-float.fkh-wa:hover{background:#1ebe5a;color:#fff}
.wa-float.fkh-wa:focus-visible,.fkh-help:focus-visible,.fkh-x:focus-visible,.fkh-btn:focus-visible,.fkh-item:focus-visible{outline:3px dashed #e0bf81;outline-offset:3px}
.fkh-wa .fkh-wa-label{display:none}
@media (min-width:961px){.wa-float.fkh-wa{width:auto!important;padding-inline:16px 18px}.fkh-wa .fkh-wa-label{display:inline}}
/* صفحة المنتج على الموبايل: شريط الشراء ثابت تحت وفيه واتساب، فالأزرار العايمة بتستخبى */
@media (max-width:860px){.has-sticky-buy :is(.wa-float.fkh-wa,.fkh-help,.fkh-bubble){display:none!important}}
.fkh-help{position:fixed;z-index:820;display:inline-flex;align-items:center;gap:6px;height:44px;padding-inline:12px;border-radius:999px;border:1px solid #826840;background:#252019;color:#f8e2b3;font:800 13px/1 'Cairo',system-ui,sans-serif;box-shadow:0 6px 18px #231a1330;cursor:pointer}
.fkh-help:hover{background:#483928}
.fkh-help b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#c6a66b;color:#211913;font-size:13px}
@media (max-width:420px){.fkh-help span{display:none}.fkh-help{width:44px;padding:0;justify-content:center}}
.fkh-bubble{position:fixed;z-index:830;width:min(310px,calc(100vw - 22px));padding:13px 14px 12px;border-radius:14px;background:#fffdf8;color:#211913;border:1px solid #ded8ce;box-shadow:0 14px 34px #1d140c33;font:600 14px/1.65 'Cairo',system-ui,sans-serif;direction:rtl;text-align:right}
.fkh-bubble p{margin:0 0 10px;padding-inline-end:22px}
.fkh-bubble strong{display:block;font-weight:900;font-size:13px;color:#765324;margin-bottom:2px}
.fkh-row{display:flex;gap:7px;flex-wrap:wrap}
.fkh-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:7px 13px;border-radius:8px;border:1px solid #ded8ce;background:#f7f4ee;color:#211913;font:800 13px/1.2 'Cairo',system-ui,sans-serif;cursor:pointer;text-decoration:none}
.fkh-btn--wa{background:#25D366;border-color:#25D366;color:#fff}
.fkh-btn--gold{background:#252019;border-color:#252019;color:#f8e2b3}
.fkh-x{position:absolute;inset-block-start:7px;inset-inline-end:7px;width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:#6a635b;font-size:20px;line-height:1;cursor:pointer}
.fkh-x:hover{background:#eee7da}
.fkh-guide{position:fixed;z-index:1900;inset:auto 0 0 0;max-height:min(88dvh,640px);overflow:auto;background:#fffdf8;color:#211913;border-radius:18px 18px 0 0;box-shadow:0 -16px 40px #1d140c40;padding:18px 16px calc(16px + env(safe-area-inset-bottom));font:600 14px/1.6 'Cairo',system-ui,sans-serif;direction:rtl;text-align:right}
@media (min-width:700px){.fkh-guide{inset:auto auto 84px 22px;width:370px;max-height:calc(100dvh - 110px);border-radius:16px}}
.fkh-guide h2{margin:0;font-size:18px;font-weight:900;outline:0}
.fkh-guide>p{margin:0 0 10px;color:#6a635b;font-size:13px}
.fkh-list{display:grid;gap:6px;margin:0 0 10px;padding:0;list-style:none}
.fkh-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 12px;border:1px solid #ded8ce;border-radius:10px;background:#f7f4ee;color:#211913;text-decoration:none}
.fkh-item:hover{border-color:#c6a66b;background:#fff}
.fkh-item strong{display:block;font-weight:900;font-size:14px;line-height:1.5}
.fkh-item small{display:block;color:#6a635b;font-size:12px;font-weight:600;line-height:1.45}
.fkh-item i{font-style:normal;color:#765324;font-size:18px}
.fkh-guide .fkh-btn--wa{width:100%;min-height:44px;font-size:14px}
.fkh-shade{position:fixed;inset:0;z-index:1890;background:#100e0c66}
@media (prefers-reduced-motion:no-preference){.fkh-bubble{animation:fkh-in .25s ease-out}.fkh-guide{animation:fkh-up .22s ease-out}}
@keyframes fkh-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes fkh-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}`;

    function init() {
        if (doc.getElementById('fkHelper')) return;
        const style = doc.createElement('style');
        style.id = 'fkHelper';
        style.textContent = css;
        doc.head.appendChild(style);

        // زرار الواتساب: نستخدم اللي store.js عمله، ولو مش موجود نعمله
        let wa = doc.querySelector('.wa-float');
        if (!wa) { wa = doc.createElement('a'); wa.className = 'wa-float'; doc.body.appendChild(wa); }
        wa.classList.add('fkh-wa');
        wa.target = '_blank';
        wa.rel = 'noopener';
        wa.href = waHref();
        wa.setAttribute('aria-label', 'كلّمنا على واتساب');
        wa.innerHTML = waIcon(24) + '<span class="fkh-wa-label">كلّمنا واتساب</span>';

        const help = doc.createElement('button');
        help.type = 'button';
        help.className = 'fkh-help';
        help.setAttribute('aria-label', 'ساعدني أختار');
        help.setAttribute('aria-haspopup', 'dialog');
        help.innerHTML = '<b aria-hidden="true">؟</b><span>ساعدني أختار</span>';
        doc.body.appendChild(help);

        // الزرار جنب الواتساب في نفس السطر (مكان الواتساب بيتغير في الاستوديوهات على الموبايل)
        const place = () => {
            const r = wa.getBoundingClientRect();
            if (!r.width) return;
            const bottom = Math.max(8, innerHeight - r.bottom + (r.height - 44) / 2);
            help.style.bottom = bottom + 'px';
            const leftSide = r.left + r.width / 2 < innerWidth / 2;
            help.style.left = leftSide ? (r.right + 8) + 'px' : 'auto';
            help.style.right = leftSide ? 'auto' : (innerWidth - r.left + 8) + 'px';
            if (bubble) {
                bubble.style.bottom = (innerHeight - r.top + 10) + 'px';
                bubble.style.left = leftSide ? Math.max(11, r.left) + 'px' : 'auto';
                bubble.style.right = leftSide ? 'auto' : Math.max(11, innerWidth - r.right) + 'px';
            }
        };

        // ---------- الدليل ----------
        let guide = null, shade = null, lastFocus = null;
        const closeGuide = () => {
            if (!guide) return;
            guide.remove(); shade.remove(); guide = shade = null;
            help.setAttribute('aria-expanded', 'false');
            if (lastFocus && lastFocus.focus) lastFocus.focus();
        };
        const openGuide = from => {
            if (guide) return closeGuide();
            hideBubble();
            lastFocus = doc.activeElement;
            shade = doc.createElement('div'); shade.className = 'fkh-shade'; shade.addEventListener('click', closeGuide);
            guide = doc.createElement('div');
            guide.className = 'fkh-guide';
            guide.setAttribute('role', 'dialog');
            guide.setAttribute('aria-modal', 'true');
            guide.setAttribute('aria-labelledby', 'fkhTitle');
            guide.innerHTML = `<button class="fkh-x" type="button" aria-label="إغلاق">×</button>
                <h2 id="fkhTitle" tabindex="-1">عايز تعمل إيه؟</h2>
                <p>اختار وأنا أوديك للصفحة المناسبة.</p>
                <ul class="fkh-list">${guideFor(page).map(g => `<li><a class="fkh-item" href="${esc(g.href)}" data-key="${esc(g.key)}"><span><strong>${esc(g.title)}</strong><small>${esc(g.sub)}</small></span><i aria-hidden="true">‹</i></a></li>`).join('')}</ul>
                <a class="fkh-btn fkh-btn--wa" href="${esc(waHref())}" target="_blank" rel="noopener">${waIcon(18)} مش لاقي اللي عايزه؟ كلّمنا واتساب</a>`;
            guide.querySelector('.fkh-x').addEventListener('click', closeGuide);
            guide.addEventListener('click', e => { const a = e.target.closest('.fkh-item'); if (a) track('helper_guide_pick', { to: a.dataset.key }); });
            guide.addEventListener('keydown', e => {
                if (e.key === 'Escape') { e.preventDefault(); closeGuide(); }
                if (e.key === 'Tab') {
                    const f = guide.querySelectorAll('a,button');
                    const first = f[0], last = f[f.length - 1];
                    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
                    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
                }
            });
            doc.body.appendChild(shade);
            doc.body.appendChild(guide);
            help.setAttribute('aria-expanded', 'true');
            guide.querySelector('h2').focus();
            track('helper_guide_open', { from: from || 'button' });
        };
        help.addEventListener('click', () => openGuide('button'));

        // ---------- التذكير ----------
        let bubble = null, hideTimer = 0;
        function hideBubble() { if (bubble) { bubble.remove(); bubble = null; } clearTimeout(hideTimer); }
        const busy = () => doc.hidden || guide || !wa.offsetWidth ||
            doc.querySelector('dialog[open]') ||
            [...doc.querySelectorAll('.modal')].some(m => getComputedStyle(m).display !== 'none') ||
            (doc.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement.tagName)) ||
            (doc.querySelector('.store-mobile-nav') && !doc.querySelector('.store-mobile-nav').hidden);
        const labels = { wa: 'كلّمنا واتساب', guide: 'ساعدني أختار', cart: 'كمّل الطلب' };
        function showBubble() {
            const r = reminderFor(page, cartCount());
            bubble = doc.createElement('div');
            bubble.className = 'fkh-bubble';
            bubble.setAttribute('role', 'status');
            bubble.innerHTML = `<button class="fkh-x" type="button" aria-label="إخفاء التذكير">×</button>
                <p><strong>فكرة خشبة</strong>${esc(r.text)}</p>
                <div class="fkh-row">${r.actions.map((a, i) => a === 'wa'
                    ? `<a class="fkh-btn fkh-btn--wa" data-act="wa" href="${esc(waHref())}" target="_blank" rel="noopener">${waIcon(16)} ${labels.wa}</a>`
                    : `<button class="fkh-btn${i === 0 ? ' fkh-btn--gold' : ''}" type="button" data-act="${a}">${labels[a]}</button>`).join('')}</div>`;
            bubble.addEventListener('click', e => {
                const b = e.target.closest('[data-act], .fkh-x');
                if (!b) return;
                if (b.classList.contains('fkh-x')) { saveState(snoozed(readState(), Date.now())); hideBubble(); track('helper_reminder_close', { kind: r.kind }); return; }
                const act = b.dataset.act;
                track('helper_reminder_click', { kind: r.kind, act });
                hideBubble();
                if (act === 'guide') openGuide('reminder');
                else if (act === 'cart' && FK.openCart) FK.openCart();
            });
            doc.body.appendChild(bubble);
            place();
            saveState(markShown(readState(), Date.now()));
            track('helper_reminder_shown', { kind: r.kind });
            hideTimer = setTimeout(hideBubble, RULES.visible);
        }
        let timer = 0;
        const schedule = ms => { clearTimeout(timer); timer = setTimeout(tick, ms); };
        function tick() {
            const now = Date.now(), s = readState();
            if (!canRemind(s, now, page)) {
                if (QUIET.includes(page) || (s.snoozeUntil && now < s.snoozeUntil) || (s.day === dayKey(now) && s.count >= RULES.perDay)) return;
                return schedule(Math.max(RULES.retry, RULES.gap - (now - (s.last || 0))));
            }
            if (busy()) return schedule(RULES.retry);
            showBubble();
            schedule(RULES.gap);
        }
        // لما العميل يدوس على أي لينك واتساب في الموقع يبقى بيكلمنا خلاص: مفيش تذكير ٢٤ ساعة
        doc.addEventListener('click', e => {
            const a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="api.whatsapp.com"]');
            if (!a) return;
            saveState(snoozed(readState(), Date.now()));
            hideBubble();
            if (a === wa) track('helper_wa_click', {});
        }, true);
        doc.addEventListener('keydown', e => { if (e.key === 'Escape' && bubble) hideBubble(); });
        addEventListener('resize', place);
        addEventListener('orientationchange', place);
        place();
        setTimeout(place, 600);
        // للتجربة: ?helper=now بيطلّع التذكير فورًا
        const forced = /[?&]helper=now\b/.test(location.search);
        schedule(forced ? 1500 : firstDelay(page));
        if (forced) { const s = readState(); delete s.last; delete s.snoozeUntil; s.count = 0; saveState(s); }
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
