// فكرة خشبة — المكتبة المشتركة: البيانات، التصنيفات، الأسعار، السلة، الهيدر والفوتر
(function () {
    const CFG = window.FK_CONFIG;
    const FK = window.FK = {};

    // ---------- أدوات عامة ----------
    const esc = FK.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const toLatinDigits = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    FK.money = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ج.م';
    // خانة VIP مستعجل — بتظهر في صفحة المنتج وفي بيانات التوصيل، ومن غير أي زيادة تلقائية في السعر
    FK.vipHTML = (id, checked) => {
        const v = (CFG.orders && CFG.orders.vip) || null;
        if (!v) return '';
        return `<label class="vip-opt" for="${id}"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}><span><strong><i class="fa-solid fa-bolt"></i> ${esc(v.label)}</strong><small>${esc(v.note)}</small></span></label>`;
    };
    FK.waLink = (text, number) => `https://wa.me/${number || CFG.whatsappSales}?text=${encodeURIComponent(text || '')}`;
    FK.qs = (k) => new URLSearchParams(location.search).get(k);
    // نقطة واحدة لأحداث التحليلات — لا ترسل لأي أداة حاليًا ولا تحتوي بيانات شخصية
    // كل حدث بيتسجل هنا، ولو بيكسل ميتا شغال بيتبعت له بالاسم القياسي بتاعه
    const PIXEL_EVENTS = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase_request: 'Lead', generate_lead: 'Lead', search: 'Search' };
    // كل استوديو ليه id واسم ثابتين بيتبعتوا مع كل حدث في صفحته، عشان جمهور كل استوديو يتعمل في Events Manager
    // لو اتضاف استوديو جديد: سطر واحد هنا بالمسار بتاعه
    FK.STUDIOS = {
        '/index2': ['open-closed-3d', 'استوديو لوحة Open/Closed'], '/lightbox': ['lightbox', 'استوديو اللايت بوكس'],
        '/signs': ['signs', 'استوديو اللوحة الإرشادية'], '/neon': ['neon', 'استوديو النيون'],
        '/fabric': ['fabric-stand', 'استوديو ستاند الفابريك'], '/textile': ['textile-wall', 'استوديو التكستايل'],
        '/wall': ['wall-letters', 'استوديو الحروف على الحيطة'], '/house': ['house-plate', 'استوديو لوحة بيتك'],
        '/print': ['print', 'استوديو الطباعة'], '/clock': ['clock', 'استوديو الساعات'],
        '/villa-sign': ['villa-sign', 'استوديو يافطة البيت والفيلا']
    };
    FK.pagePath = () => (location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/');
    FK.studioInfo = () => { const s = FK.STUDIOS[FK.pagePath()]; return s ? { id: s[0], name: s[1] } : null; };
    // بيانات الاستوديو اللي بتتبعت لميتا (فاضية برا الاستوديوهات)
    const studioData = (extra) => {
        const st = FK.studioInfo();
        const d = st ? { content_ids: [st.id], content_name: st.name, content_type: 'product', content_category: 'studio' } : {};
        return Object.assign(d, extra || {});
    };
    // كل نداء لميتا بيعدي من هنا. ?pixel_debug=1 في أي لينك بيظهر شريط صغير بالأحداث اللي اتبعتت (للتجربة بس، مش بيظهر للعملاء)
    let dbgBox = null; const dbgWait = [];
    const dbgOn = () => { try { if (FK.qs('pixel_debug') === '1') sessionStorage.setItem('fk_pxdbg', '1'); if (FK.qs('pixel_debug') === '0') sessionStorage.removeItem('fk_pxdbg'); return sessionStorage.getItem('fk_pxdbg') === '1'; } catch (e) { return false; } };
    const dbgLog = (line) => {
        if (!dbgOn()) return;
        if (!document.body) { if (!dbgWait.length) document.addEventListener('DOMContentLoaded', () => dbgWait.splice(0).forEach(dbgLog)); dbgWait.push(line); return; }
        if (!dbgBox) {
            dbgBox = document.createElement('div');
            dbgBox.id = 'fkPixelDebug';
            dbgBox.setAttribute('dir', 'ltr');
            dbgBox.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;max-width:min(92vw,420px);max-height:40vh;overflow:auto;background:#111;color:#9f9;font:12px/1.5 monospace;padding:8px 10px;border-radius:8px;opacity:.92;pointer-events:none';
            document.body.appendChild(dbgBox);
            const lib = () => { const ok = typeof window.fbq === 'function' && typeof window.fbq.callMethod === 'function'; dbgLog(ok ? 'fbevents.js loaded OK' : 'fbevents.js NOT loaded (blocked?)'); };
            setTimeout(lib, 4000);
        }
        const row = document.createElement('div'); row.textContent = line; dbgBox.appendChild(row);
    };
    FK.fbq = (...args) => {
        window.fbq(...args);
        try { const d = args[2] || {}; dbgLog(args[0] + ' ' + args[1] + (d.content_ids ? ' [' + d.content_ids.join(',') + ']' : '') + (d.variant ? ' ' + d.variant : '') + (d.value ? ' ' + d.value + ' ' + d.currency : '')); } catch (e) { }
    };
    FK.track = (event, params) => {
        (window.fkEvents = window.fkEvents || []).push({ event, ...(params || {}), t: Date.now() });
        try {
            const name = PIXEL_EVENTS[event];
            if (!name || typeof window.fbq !== 'function') return;
            const p = params || {}, data = studioData();
            if (p.item_id) {
                // جوه الاستوديو: id الاستوديو ثابت، والنوع المختار (مثلًا lightbox-easy) بيروح variant
                if (data.content_ids) { if (String(p.item_id) !== data.content_ids[0]) data.variant = String(p.item_id); }
                else { data.content_ids = [String(p.item_id)]; data.content_type = 'product'; }
            }
            if (Number(p.value) > 0) { data.value = Number(p.value); data.currency = 'EGP'; }
            if (p.lead_type) data.content_category = String(p.lead_type);
            if (p.search_term) data.search_string = String(p.search_term).slice(0, 100);
            FK.fbq('track', name, data);
        } catch (e) { }
    };
    // "السعر المعروض: 1,250 ج.م" في رسالة واتساب الاستوديو → 1250
    FK.priceFromWa = (href) => {
        try {
            const text = decodeURIComponent((String(href).split('text=')[1] || '').split('&')[0]);
            const m = toLatinDigits(text).match(/السعر المعروض:\s*([\d,٬.]+)/);
            const n = m ? Number(m[1].replace(/[,٬]/g, '')) : 0;
            return n > 0 ? n : 0;
        } catch (e) { return 0; }
    };

    // ---------- بيكسل ميتا (Meta Pixel) ----------
    // رقم البيكسل في مكان واحد: metaPixelId في assets/js/config.js. لو فاضي مفيش أي كود لميتا بيتحمل.
    // PageView في كل صفحة · ViewContent لما حد يفتح استوديو · CustomizeProduct أول ما يبدأ يصمم
    // AddToCart · InitiateCheckout · Lead لما الطلب يتسجل · Contact لما حد يدوس واتساب (ومعاه السعر لو الاستوديو عارضه) · Search
    FK.initPixel = () => {
        const id = String(CFG.metaPixelId || '').trim();
        if (!/^\d{8,20}$/.test(id) || window.fbq) return false;
        /* Meta Pixel base code */
        !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
        FK.fbq('init', id);
        FK.fbq('track', 'PageView');
        const st = FK.studioInfo();
        if (st) {
            FK.fbq('track', 'ViewContent', studioData());
            // أول ما العميل يلمس أي اختيار في التصميم (مرة واحدة في الزيارة للصفحة) — مش الهيدر ولا الفوتر ولا شباك الطلب
            let customized = false;
            const SKIP = 'header, footer, nav, #site-header, #site-footer, .modal, .modal-box, dialog, [role="dialog"], [class*="fkh-"], a[href]';
            const onDesign = (e) => {
                if (customized) return;
                const t = e.target;
                if (!t || !t.closest || t.closest(SKIP)) return;
                if (e.type === 'click' && !t.closest('button, [role="button"], label, input, select, .swatch, [data-value], [data-tpl], [data-color]')) return;
                customized = true;
                (window.fkEvents = window.fkEvents || []).push({ event: 'customize_product', studio: st.id, t: Date.now() });
                try { FK.fbq('track', 'CustomizeProduct', studioData()); } catch (err) { }
            };
            ['input', 'change', 'click'].forEach(type => document.addEventListener(type, onDesign, true));
        }
        document.addEventListener('click', e => {
            const a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="api.whatsapp.com"], a[href^="whatsapp:"]');
            if (!a) return;
            // الاستوديوهات بتحدّث رسالة واتساب (التصميم والسعر) وقت الضغطة نفسها، فبنقرا اللينك بعدها
            setTimeout(() => {
                try {
                    const value = FK.priceFromWa(a.href);
                    const data = studioData(st ? {} : { content_name: 'whatsapp', content_category: FK.pagePath() });
                    if (value) { data.value = value; data.currency = 'EGP'; }
                    FK.fbq('track', 'Contact', data);
                } catch (err) { }
            }, 0);
        }, true);
        return true;
    };
    try { FK.initPixel(); } catch (e) { }

    // مصدر الزيارة (أول لمسة، بيفضل 30 يوم): من utm_source أو ?from= أو الـ referrer — مفيهوش أي بيانات شخصية
    FK.getSource = () => {
        try {
            const saved = JSON.parse(localStorage.getItem('fk_src') || 'null');
            if (saved && Date.now() - saved.at < 30 * 864e5) return saved;
        } catch (e) { }
        return null;
    };
    (function captureSource() {
        try {
            const q = new URLSearchParams(location.search);
            let src = q.get('utm_source') || q.get('from') || '';
            const ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
            if (!src && ref && !ref.endsWith('fakret5shba.com')) {
                src = /instagram/.test(ref) ? 'instagram' : /facebook|fb\./.test(ref) ? 'facebook' : /tiktok/.test(ref) ? 'tiktok' : /threads/.test(ref) ? 'threads' : /google/.test(ref) ? 'google' : /whatsapp|wa\.me/.test(ref) ? 'whatsapp' : ref;
            }
            if (!src || FK.getSource()) return;
            const clip = v => String(v || '').slice(0, 60);
            localStorage.setItem('fk_src', JSON.stringify({ source: clip(src).toLowerCase(), medium: clip(q.get('utm_medium')), campaign: clip(q.get('utm_campaign')), landing: clip(location.pathname), at: Date.now() }));
        } catch (e) { }
    })();

    FK.normalizePhone = raw => {
        let p = toLatinDigits(raw).replace(/[\s\-()]/g, '');
        if (p.startsWith('+20')) p = '0' + p.slice(3);
        else if (p.startsWith('0020')) p = '0' + p.slice(4);
        else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2);
        return p;
    };
    FK.isValidPhone = raw => /^01[0125]\d{8}$/.test(FK.normalizePhone(raw));
    // علامة مائية بلوجو فكرة خشبة على معاينات الاستوديو (السكرين شوت وتسجيل الشاشة يبان إنها من عندنا)
    FK.watermark = host => {
        if (!host || host.querySelector('.fk-mark')) return;
        host.classList.add('fk-mark-host');
        const m = document.createElement('div'); m.className = 'fk-mark'; m.setAttribute('aria-hidden', 'true');
        m.innerHTML = '<img src="/assets/img/brand/logo-192.png" alt=""><span>فكرة خشبة · fakret5shba.com</span>';
        host.appendChild(m);
    };
    // تفاصيل زيادة في فورم الطلب (محتاجها إمتى، أنسب وقت نكلمك، تركيب) + خانة مخفية ضد البوتات
    FK.mountExtras = form => {
        if (!form || form.querySelector('.fk-extras')) return;
        const notes = form.querySelector('#orderNotes'), at = notes ? notes.closest('.field') : form.querySelector('[type=submit]');
        const box = document.createElement('div'); box.className = 'fk-extras';
        box.innerHTML = `<div class="fk-ex-row">
                <div class="field"><label for="fkNeedBy">محتاجها قبل يوم؟ <span class="muted">(اختياري)</span></label><input id="fkNeedBy" type="date"></div>
                <div class="field"><label for="fkContact">أنسب وقت نكلمك <span class="muted">(اختياري)</span></label><select id="fkContact"><option value="">أي وقت</option><option>الصبح</option><option>الضهر</option><option>بالليل</option></select></div>
            </div>
            <label class="check"><input type="checkbox" id="fkInstall"> <span>عايز تركيب (نتفق على المكان والسعر)</span></label>
            <div class="fk-hp" aria-hidden="true"><label for="fkWebsite">سيب الخانة دي فاضية</label><input id="fkWebsite" tabindex="-1" autocomplete="off"></div>`;
        at.parentNode.insertBefore(box, at);
    };
    FK.isBot = () => { const h = document.getElementById('fkWebsite') || document.getElementById('hpWebsite'); return !!(h && h.value); };
    FK.extraNote = () => {
        const g = id => document.getElementById(id);
        return [g('fkNeedBy') && g('fkNeedBy').value ? `محتاجها قبل: ${g('fkNeedBy').value}` : '', g('fkContact') && g('fkContact').value ? `أنسب وقت نكلمه: ${g('fkContact').value}` : '', g('fkInstall') && g('fkInstall').checked ? 'عايز تركيب' : ''].filter(Boolean).join(' · ');
    };
    FK.makeRef = () => window.FK_ORDERS ? FK_ORDERS.makeRef() : 'FK-' + Date.now().toString(36).toUpperCase().slice(-6);

    FK.GOVERNORATES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الشرقية', 'الدقهلية', 'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح', 'شمال سيناء', 'جنوب سيناء'];
    // ---------- العنوان بالتفصيل (إجباري في كل فورم طلب) ----------
    // تلات خانات: المنطقة، اسم الشارع، رقم العمارة أو علامة مميزة. الطلب ميكملش من غيرهم.
    FK.ADDRESS_PARTS = [
        { key: 'Area', label: 'المنطقة / الحي', placeholder: 'مثال: مدينة نصر، الحي السابع', error: 'اكتب المنطقة أو الحي' },
        { key: 'Street', label: 'اسم الشارع', placeholder: 'مثال: شارع مكرم عبيد', error: 'اكتب اسم الشارع بالحروف (مش أرقام بس)' },
        { key: 'Building', label: 'رقم العمارة والدور أو علامة مميزة', placeholder: 'مثال: عمارة 12 الدور 3، جنب صيدلية ...', error: 'اكتب رقم العمارة أو علامة مميزة جنبك' }
    ];
    const hasLetter = s => /[A-Za-z\u0600-\u06FF]/.test(s);
    FK.addressPartOk = (key, raw) => {
        const s = String(raw || '').trim();
        if (key === 'Building') return s.length >= 1;
        return s.length >= 3 && hasLetter(s);
    };
    FK.addressFieldsHTML = (prefix, values = {}, fieldClass = '') => FK.ADDRESS_PARTS.map(p =>
        `<div class="field${fieldClass ? ' ' + fieldClass : ''}"><label for="${prefix}${p.key}">${p.label}</label><input id="${prefix}${p.key}" maxlength="120" placeholder="${p.placeholder}" value="${esc(values[p.key.toLowerCase()] || '')}" required><span class="field-error">${p.error}</span></div>`).join('');
    // get(id) بترجع قيمة الخانة
    FK.addressParts = (prefix, get) => ({ area: String(get(prefix + 'Area') || '').trim(), street: String(get(prefix + 'Street') || '').trim(), building: String(get(prefix + 'Building') || '').trim() });
    FK.addressChecks = (prefix, get) => FK.ADDRESS_PARTS.map(p => [prefix + p.key, FK.addressPartOk(p.key, get(prefix + p.key))]);
    FK.addressText = parts => [parts.area, parts.street, parts.building].map(s => String(s || '').trim()).filter(Boolean).join('، ');
    FK.govOptions = (selected) => '<option value="">اختار المحافظة</option>' + FK.GOVERNORATES.map(g => `<option ${g === selected ? 'selected' : ''}>${g}</option>`).join('');

    // ---------- التصنيفات الموحدة (راجع PRODUCT_AUDIT.md) ----------
    FK.CATEGORIES = [
        { id: 'gifts', short: 'هدايا مخصّصة', detail: 'اختار هديتك وضيف الاسم أو الجملة اللي تحبها.', name: 'هدايا مخصّصة', img: '/assets/img/cat-decor.jpeg', match: ['هدية', 'هدايا', 'توزيعات'] },
        { id: 'ramadan', short: 'ديكور رمضان', detail: 'فوانيس وهلال وإضاءة خشب للبيت والمحلات.', name: 'ديكور رمضان', img: '/assets/img/cat-decor.jpeg', match: ['رمضان'] },
        { id: 'lightbox', short: 'لايت بوكس', detail: 'إضاءة تبرز إعلانك، من الكاونتر لحد الواجهة.', name: 'لايت بوكس وستاندات مضيئة', img: '/assets/img/cat-lightbox.jpeg', match: ['لايت بوكس', 'lightbox', 'ستاند مضيء', 'ستاندات مضيئة', 'ستاند إعلان مضيء'], wide: true },
        { id: 'neon', short: 'لوحات نيون', detail: 'أسماء وشعارات مضيئة بألوان تناسب مساحتك.', name: 'لوحات نيون', img: '/assets/img/cat-neon.jpeg', match: ['نيون', 'neon'] },
        { id: 'business', short: 'لوحات الشركات', detail: 'لوحات لواجهات المحلات والاستقبال والمساحات التجارية.', name: 'لوحات الشركات والدعاية', img: '/assets/img/cat-business.jpeg', match: ['دعاية', 'شركة', 'لوجو', 'logo', 'لايت بوكس'] },
        { id: 'qr', short: 'استاندات QR و NFC', detail: 'وصّل عملاءك لقوائمك وصفحاتك من الكاونتر.', name: 'استاندات QR و NFC', img: '/assets/img/cat-qr.jpeg', match: ['qr', 'nfc', 'stand'] },
        { id: 'home', short: 'المنازل والفلل', detail: 'لوحات أسماء وأرقام تميّز مدخل بيتك.', name: 'لوحات المنازل والفلل', img: '/assets/img/cat-home.jpeg', match: ['منزل', 'ڤيلا', 'فيلا', 'فندق'] },
        { id: 'office', short: 'منتجات المكاتب', detail: 'لوحات وأطقم مكاتب بتفاصيل تناسب هويتك.', name: 'منتجات المكاتب', img: '/assets/img/cat-office.jpeg', match: ['مكتب', 'office'] },
        { id: 'decor', short: 'ديكور وهدايا', detail: 'قطع مخصصة بتضيف لمسة شخصية لكل مساحة.', name: 'ديكور وهدايا', img: '/assets/img/cat-decor.jpeg', match: ['ديكور', 'هدية', 'ابجورة', 'مزهرية', 'مناديل'] }
    ];
    FK.categoryById = id => FK.CATEGORIES.find(c => c.id === id);

    const icons = {
        arrow: 'M19 12H5m7 7-7-7 7-7',
        outward: 'M7 17 17 7M7 7h10v10',
        chevron: 'm14 6-6 6 6 6',
        search: 'M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
        bag: 'M5 8h14l1 13H4L5 8Zm4 2V6a3 3 0 0 1 6 0v4',
        menu: 'M4 6h16M4 12h16M4 18h16',
        close: 'm6 6 12 12M18 6 6 18',
        layers: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',
        shield: 'M12 22c5-2 8-6 8-10V6l-8-4-8 4v6c0 4 3 8 8 10Zm-3-10 2 2 4-4',
        spark: 'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z',
        whatsapp: 'M20.5 11.6a8.5 8.5 0 0 1-12.9 7.3L3 20l1.2-4.4a8.5 8.5 0 1 1 16.3-4Zm-11.2-4c-.5.1-1.3.8-1.3 2.1 0 2.6 3.6 6 5.8 6.1 1.3.1 2-.8 2.2-1.5l-2.7-1.3-.9 1c-1.4-.6-2.2-1.4-2.8-2.7l.9-.9-1.2-2.8Z',
        instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm5-9h.01',
        facebook: 'M14 21v-8h3l.5-4H14V7c0-1 .6-2 2-2h2V2h-3a5 5 0 0 0-5 5v2H7v4h3v8',
        tiktok: 'M14 3v12a4 4 0 1 1-4-4m4-8a5 5 0 0 0 5 5',
        filter: 'M4 7h16M4 17h16M8 4v6m8 4v6'
    };
    const icon = FK.icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
    FK.catalogCategoryPhoto = (id, entries) => CFG.productPhoto(entries.find(p => p.marketPhoto && p.categories.includes(id))?.marketPhoto || '');
    FK.categoryGridHTML = entries => FK.CATEGORIES.filter(c => entries.some(p => p.categories.includes(c.id))).map(c => `
        <a class="category-card" href="/products?cat=${c.id}">
            <img src="${esc(FK.catalogCategoryPhoto(c.id, entries) || c.img)}" alt="" width="600" height="450" loading="lazy">
            <div class="category-caption"><h3>${esc(c.short)}</h3><span>${icon('arrow', 18)}</span></div>
        </a>`).join('') + `
        <a class="category-card category-custom" href="/quote">
            ${icon('spark', 30)}
            <div class="category-caption"><h3>عندك فكرة مختلفة؟</h3><span>${icon('arrow', 18)}</span></div>
        </a>`;

    // ---------- الأسعار ----------
    // ثابت: رقم · نطاق: "2600 - 3000" · اختيارات: نطاق + optionLabels بنفس العدد · عرض سعر: رابط واتساب أو فاضي
    // priceUnit (اختياري) زي "م²" بيظهر جنب السعر
    function priceInfo(rawPrice, rawDiscount, optionLabels, unit) {
        const str = toLatinDigits(String(rawPrice == null ? '' : rawPrice)).trim();
        const discount = Math.max(0, Math.min(90, parseFloat(rawDiscount) || 0));
        unit = unit ? String(unit) : '';
        if (!str || /^(https?:|wa\.me)/i.test(str)) {
            const link = str ? (str.startsWith('wa.me') ? 'https://' + str : str) : '';
            return { kind: 'quote', value: 0, link, text: 'اطلب عرض سعر' };
        }
        const nums = (str.match(/\d+(\.\d+)?/g) || []).map(Number);
        if (nums.length > 1) {
            const min = Math.min(...nums);
            if (optionLabels && optionLabels.length === nums.length) {
                return { kind: 'options', value: min, min, unit, options: nums.map((price, i) => ({ label: optionLabels[i], price })), text: 'يبدأ من ' + FK.money(min) };
            }
            return { kind: 'range', value: min, min, unit, options: nums, text: 'يبدأ من ' + FK.money(min) };
        }
        const base = nums[0] || 0;
        if (!base) return { kind: 'quote', value: 0, link: '', text: 'اطلب عرض سعر' };
        const final = discount ? Math.round(base * (100 - discount)) / 100 : base;
        return { kind: 'fixed', value: final, base, discount, unit, text: FK.money(final) };
    }
    FK.priceInfo = priceInfo;
    FK.quotePriceHTML = price => `<span class="price is-quote">${price.bySize ? 'السعر حسب المقاس' : 'حسب عرض السعر'}</span>`;
    FK.priceHTML = (pi, big) => {
        if (pi.kind === 'quote') return `<span class="quote"><i class="fa-brands fa-whatsapp"></i> اطلب عرض سعر</span>`;
        const unit = pi.unit ? ` <span class="from">/ ${esc(pi.unit)}</span>` : '';
        if (pi.kind === 'range' || pi.kind === 'options') return `<span class="from">يبدأ من</span> ${FK.money(pi.min)}${unit}`;
        if (pi.discount) return `${FK.money(pi.value)}${unit} <del>${FK.money(pi.base)}</del>${big ? ` <span class="badge">خصم ${pi.discount}%</span>` : ''}`;
        return FK.money(pi.value) + unit;
    };
    // سعر الوحدة لاختيار معيّن (أو أقل سعر لو مفيش اختيار)
    FK.unitPrice = (p, opt) => (p.price.kind === 'options' && p.price.options[opt]) ? p.price.options[opt].price : p.price.value;
    FK.optionLabel = (p, opt) => (p.price.kind === 'options' && p.price.options[opt]) ? p.price.options[opt].label : '';

    // ---------- الميديا ----------
    const isGoodSrc = s => typeof s === 'string' && ((s.startsWith('data:') && s.includes(',') && s.length > 100) || /^https?:\/\//.test(s)) && !(CFG.isBlockedImage && CFG.isBlockedImage(s));
    const isVideo = s => s.startsWith('data:video') || /\.(mp4|webm|ogg)(\?|$)/i.test(s);
    FK.PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='400' height='300' fill='#16161A'/><text x='200' y='158' font-size='26' text-anchor='middle' fill='#D4AF37' font-family='Cairo,Arial' font-weight='700'>فكرة خشبة</text></svg>");
    FK.photoFailed = img => {
        const original = img.dataset.originalSrc;
        if (original) {
            delete img.dataset.originalSrc;
            img.src = original;
            return;
        }
        img.onerror = null;
        img.src = FK.PLACEHOLDER;
    };
    FK.mediaHTML = (src, alt, opts = {}) => {
        if (!isGoodSrc(src)) return `<img src="${FK.PLACEHOLDER}" alt="${esc(alt)}">`;
        if (src.includes('drive.google.com')) {
            const m = src.match(/\/d\/(.+?)\//) || src.match(/id=(.+?)(&|$)/);
            if (m) return `<iframe src="https://drive.google.com/file/d/${esc(m[1])}/preview" title="${esc(alt)}" allow="autoplay" loading="lazy"></iframe>`;
        }
        if (isVideo(src)) return `<video src="${esc(src)}" muted playsinline ${opts.loop === false ? '' : 'loop'} ${opts.autoplay ? 'autoplay' : ''} ${opts.controls ? 'controls' : ''} aria-label="${esc(alt)}"></video>`;
        const display = opts.original ? src : CFG.productPhoto(src);
        const source = opts.original ? 'data-original-photo' : display === src ? '' : `data-original-src="${esc(src)}"`;
        return `<img src="${esc(display)}" alt="${esc(alt)}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${source} onerror="FK.photoFailed(this)">`;
    };

    // ---------- المنتجات ----------
    function normalizeProduct(p) {
        const labels = String(p.label || '').split(/[,،]/).map(s => s.trim()).filter(Boolean);
        const hay = (labels.join(' ') + ' ' + (p.name || '')).toLowerCase();
        const categories = FK.CATEGORIES.filter(c => c.match.some(m => hay.includes(m.toLowerCase()))).map(c => c.id);
        const images = [p.image, ...(Array.isArray(p.extraImages) ? p.extraImages : Object.values(p.extraImages || {}))].filter(isGoodSrc);
        const name = String(p.name || '').replace(/[✨🏠]/gu, '').replace(/\s+/g, ' ').trim();
        const optionLabels = (Array.isArray(p.optionLabels) ? p.optionLabels : Object.values(p.optionLabels || {})).map(s => String(s).trim()).filter(Boolean);
        return {
            raw: p, id: String(p.id), name, labels, categories,
            images, cover: images[0] || '', video: isGoodSrc(p.video) ? p.video : '', mediaLoop: p.mediaLoop,
            desc: String(p.desc || p.description || '').trim(),
            materials: String(p.material || '').split(/\n|\r/).map(s => s.trim()).filter(Boolean),
            price: p.priceBySize === true
                ? { kind: 'quote', bySize: true, value: 0, link: '', text: 'السعر حسب المقاس' }
                : priceInfo(p.price, p.discount, optionLabels, p.priceUnit),
            designMockup: !!p.designMockup,
            // صور توضيحية (موكاب) جوه معرض المنتج — بيظهر عليها «صورة توضيحية»
            mockupImages: (Array.isArray(p.mockupImages) ? p.mockupImages : Object.values(p.mockupImages || {})).filter(isGoodSrc),
            imageCaptions: toArr(p.imageCaptions),
            featured: p.featured === true,
            featuredRank: Number(p.featuredRank) || 999,
            created: Number(p.id) || 0
        };
    }
    function marketEntries(product) {
        if (product.raw.marketCollection === true) {
            return [{ ...product, marketPhoto: product.cover, marketOrder: Number(product.raw.marketOrder) || 99 }];
        }
        const captions = new Map(product.imageCaptions.map(caption => [caption.src, caption]));
        return product.images.flatMap(src => {
            const marketDesign = CFG.marketDesignKey(src);
            if (!marketDesign) return [];
            const [batch, position] = marketDesign.split('-').map(Number);
            const caption = captions.get(src);
            return [{
                ...product, marketDesign, marketPhoto: src, marketOrder: 100 + batch * 10 + position,
                name: caption?.title || product.name, desc: caption?.description || product.desc
            }];
        });
    }
    const highlightOrder = [1, 2, 3, 4, 5, 10, 12, 22, 17, 16];
    const highlightRanks = new Map(highlightOrder.map((order, rank) => [order, rank]));
    FK.isMarketHighlight = p => p.raw.marketCollection === true && highlightRanks.has(p.marketOrder);
    const spotlightDesigns = [
        '1-02-fashion-lightbox', '1-03-juice-lightbox',
        '1-07-pyramids-neon', '2-03-pouring-coffee-neon', '2-07-countertop-brand-sign', '1-08-acrylic-perfume-stand'
    ];
    const spotlightRanks = new Map(spotlightDesigns.map((key, rank) => [key, rank]));
    FK.marketSpotlights = catalog => spotlightDesigns.map(key => catalog.find(entry => entry.marketDesign === key)).filter(Boolean);
    const catalogGroup = entry => {
        if (!entry.marketDesign) return 2;
        return entry.categories.includes('lightbox') ? 0 : 1;
    };
    const catalogRank = entry => {
        if (entry.marketDesign) return spotlightRanks.get(entry.marketDesign) ?? entry.marketOrder;
        return highlightRanks.get(entry.marketOrder) ?? entry.marketOrder + highlightOrder.length;
    };
    FK.catalogByProduct = (id, design) => design && FK.store.catalog.find(entry => entry.id === String(id) && entry.marketDesign === design);
    FK.productHref = p => `/product?id=${encodeURIComponent(p.id)}${p.marketDesign ? '&design=' + encodeURIComponent(p.marketDesign) : ''}`;
    FK.isIllustration = (product, src) => product.designMockup || product.mockupImages.includes(src);
    FK.cardHTML = (p) => {
        const category = FK.categoryById(p.categories[0]);
        const photo = p.marketPhoto || p.cover;
        const summary = p.desc.split(/\r?\n/, 1)[0] || p.materials[0];
        const price = p.price.kind === 'quote'
            ? FK.quotePriceHTML(p.price)
            : `<span class="price">${FK.priceHTML(p.price)}</span>`;
        return `<a class="product-card" href="${esc(FK.productHref(p))}">
            <div class="product-image">
                ${photo ? FK.mediaHTML(photo, '') : `<span class="product-no-photo">${icon('layers', 28)} الصورة قريبًا</span>`}
                ${p.price.discount ? `<span class="product-badge">خصم ${p.price.discount}٪</span>` : ''}
                ${photo && FK.isIllustration(p, photo) ? '<span class="mockup-label">صورة توضيحية</span>' : ''}
            </div>
            <div class="product-card-content">
                <span class="product-category">${esc(category?.short || 'فكرة خشبة')}</span>
                <h3><bdi>${esc(p.name)}</bdi></h3>
                ${summary ? `<p class="product-summary" dir="auto">${esc(summary)}</p>` : ''}
                <div class="price-row">${price}<span class="card-details">التفاصيل ${icon('arrow', 15)}</span></div>
            </div>
        </a>`;
    };
    FK.skeletonCards = n => Array.from({ length: n }, () => '<div class="skeleton skeleton-card" aria-hidden="true"></div>').join('');
    FK.errorHTML = (msg) => `<div class="state-error" role="alert"><i class="fa-solid fa-triangle-exclamation"></i>${esc(msg || 'حصلت مشكلة في تحميل المنتجات.')}<br><button class="btn btn-outline btn-sm" onclick="location.reload()">حاول تاني</button></div>`;

    // ---------- Firebase ----------
    let database = null;
    FK.db = () => {
        if (database) return database;
        if (!window.firebase) throw new Error('Firebase SDK not loaded');
        if (!firebase.apps.length) firebase.initializeApp(CFG.firebase);
        CFG.startAppCheck && CFG.startAppCheck();
        database = firebase.database();
        return database;
    };
    const toArr = v => (Array.isArray(v) ? v : Object.values(v || {})).filter(x => x != null);

    // حد الطلبات: طلبين بالكتير في اليوم لنفس الشخص (رقم الموبايل، والجهاز كمان)
    const limitError = () => Object.assign(new Error('order-limit'), { code: 'order-limit' });
    FK.isOrderLimit = err => !!(err && err.code === 'order-limit');
    FK.orderLimitHTML = () => {
        const O = window.FK_ORDERS || {};
        return `<div class="notice error"><i class="fa-solid fa-circle-info"></i><span>${esc(O.LIMIT_MESSAGE || 'وصلنا طلبين منك النهارده. لو محتاج طلب تالت ابعتلنا على واتساب.')} <a style="text-decoration:underline" target="_blank" rel="noopener" href="${FK.waLink('السلام عليكم، عملت طلبين من الموقع النهارده ومحتاج أطلب حاجة كمان')}">كلّمنا على واتساب</a></span></div>`;
    };
    const isDenied = e => !!e && (e.code === 'PERMISSION_DENIED' || /permission[_ ]denied/i.test(String(e.message || e)));
    const serverNow = async db => {
        try {
            const snap = await Promise.race([db.ref('.info/serverTimeOffset').once('value'), new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 3000))]);
            return Date.now() + (Number(snap.val()) || 0);
        } catch (e) { return Date.now(); }
    };

    // تسجيل أي طلب (سلة / عرض سعر / الاستوديو): الطلب الكامل في orders (للأدمن بس)
    // وسجل تتبع عام في tracking/<رقم الطلب> بدون بيانات شخصية — الاتنين في كتابة واحدة
    // ومعاهم خانة من خانتين الحد اليومي (orderQuota) — قاعدة البيانات بترفض التالت لنفس الرقم في نفس اليوم
    FK.FIELD_MAX = { customerName: 200, name: 200, address: 1000, governorate: 100, note: 4000, notes: 4000 };
    FK.submitOrder = async ({ key, data, tracking }) => {
        const db = FK.db(), O = window.FK_ORDERS;
        const orderKey = key || db.ref('orders').push().key;
        const phone = data.customerPhone || data.phone || '';
        if (O && O.todayCounts) {
            const c = O.todayCounts(FK.myOrders(), phone, Date.now());
            if (c.device >= O.ORDER_LIMIT || c.phone >= O.ORDER_LIMIT) throw limitError();
        }
        const src = FK.getSource();
        data.trafficSource = src ? { source: src.source, medium: src.medium || null, campaign: src.campaign || null, landing: src.landing || null } : { source: 'direct' };
        // يظهر للأدمن في الملاحظات لحد ما لوحة الإدارة يبقى فيها عمود للمصدر
        if (typeof data.note === 'string') data.note += ` · المصدر: ${data.trafficSource.source}`;
        // قاعدة البيانات بترفض الاسم أو الملاحظة الأطول من حدودها (database.rules.json)، والرفض كان بيظهر للعميل «طلبين النهارده» بالغلط
        Object.entries(FK.FIELD_MAX).forEach(([k, max]) => { if (typeof data[k] === 'string' && data[k].length > max) data[k] = data[k].slice(0, max); });
        data.status = 'new';
        data.statusHistory = { new: data.timestamp || Date.now() };
        // العميل رفع صورة التحويل: الطلب «قيد المراجعة» لحد ما صاحب الشغل يشوف الفلوس بنفسه (مفيش تأكيد تلقائي)
        const proof = FK.PayProof && FK.PayProof.take ? FK.PayProof.take() : null;
        if (proof) { data.paymentProof = proof; data.paymentReview = true; }
        const base = { ['orders/' + orderKey]: data };
        if (O && tracking && O.isRef(data.orderRef)) base['tracking/' + data.orderRef] = await O.buildTracking({ ref: data.orderRef, phone, ...tracking });
        // خانة 1 ثم خانة 2، ولو القواعد الجديدة لسه مش متطبقة على قاعدة البيانات نسجل الطلب زي الأول
        const attempts = [];
        // استوديو Open/Closed بيبعت الرقم في phone؛ قواعد قاعدة البيانات بتقرا customerPhone
        if (!data.customerPhone && data.phone) data.customerPhone = String(data.phone);
        const qPhone = String(data.customerPhone || '');
        if (O && O.QUOTA_SLOTS && /^01[0125]\d{8}$/.test(qPhone)) {
            const day = O.cairoDay(await serverNow(db));
            O.QUOTA_SLOTS.forEach(slot => attempts.push(Object.assign({}, base, {
                ['orders/' + orderKey]: Object.assign({}, data, { quotaSlot: slot }),
                [`orderQuota/${qPhone}/${slot}`]: O.quotaEntry(orderKey, day)
            })));
        }
        attempts.push(base);
        let saved = false;
        for (const updates of attempts) {
            try { await db.ref().update(updates); saved = true; break; }
            catch (e) { if (!isDenied(e)) throw e; }
        }
        // الرفض بعد ما جربنا الخانتين = الحد اليومي؛ غير كده مشكلة تانية مش «طلبين النهارده»
        if (!saved) { if (attempts.length > 1) throw limitError(); throw new Error('order-denied'); }
        // بلاغ التحويل في سجل التتبع (من غير الصورة) — ده اللي بيخلي العميل يشوف «قيد المراجعة»
        if (proof && base['tracking/' + data.orderRef]) {
            try {
                await db.ref('tracking/' + data.orderRef + '/depositClaim').set({
                    at: firebase.database.ServerValue.TIMESTAMP, note: O.claimNote(proof),
                    amount: proof.amount, method: proof.method || null, proof: true
                });
            } catch (e) { console.warn('depositClaim', e); }
        }
        try {
            localStorage.setItem('fk_last_order', String(orderKey)); localStorage.setItem('fk_last_notif_time', Date.now());
            const mine = JSON.parse(localStorage.getItem('fk_my_orders') || '[]').filter(o => o.ref !== data.orderRef);
            mine.unshift({ ref: data.orderRef, phone, at: Date.now() });
            localStorage.setItem('fk_my_orders', JSON.stringify(mine.slice(0, 10)));
        } catch (e) { }
        // تنبيه لصاحب المتجر على واتساب بكل تفاصيل الطلب (لو اتظبط) — مش بيأثر على الطلب لو فشل
        try {
            const slim = Object.assign({}, data, { cartItems: Array.isArray(data.cartItems) ? data.cartItems.map(({ image, ...rest }) => rest) : data.cartItems });
            if (proof) slim.paymentProof = { amount: proof.amount, method: proof.method, from: proof.from, image: 'مع الطلب في الأبلكيشن' };
            fetch('/api/notify-order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: data.orderRef, key: orderKey, order: slim }), keepalive: true }).catch(() => { });
        } catch (e) { }
        listenToMyOrder();
        if (proof) setTimeout(() => FK.PayProof.markSuccess(data.orderRef), 0);
        return { key: orderKey, ref: data.orderRef, review: !!proof };
    };
    FK.myOrders = () => { try { return JSON.parse(localStorage.getItem('fk_my_orders') || '[]'); } catch (e) { return []; } };

    let storePromise = null;
    FK.loadStore = () => {
        if (storePromise) return storePromise;
        storePromise = new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('timeout')), 30000);
            // من كاش الموقع الأول (من غير اتصال بقاعدة البيانات)، ولو فشل من Firebase مباشرة
            const fromCache = () => {
                const ctl = 'AbortController' in window ? new AbortController() : null;
                const t = setTimeout(() => ctl && ctl.abort(), 8000);
                return fetch('/api/store', ctl ? { signal: ctl.signal } : {}).then(r => { clearTimeout(t); if (!r.ok) throw new Error('store ' + r.status); return r.json(); });
            };
            const fromFirebase = () => FK.db().ref('storeData').once('value').then(snap => snap.val());
            fromCache().catch(fromFirebase).then(raw => {
                clearTimeout(timer);
                const data = raw || {};
                const products = toArr(data.products).map(normalizeProduct);
                const catalog = products.flatMap(marketEntries).sort((a, b) =>
                    catalogGroup(a) - catalogGroup(b) || catalogRank(a) - catalogRank(b));
                FK.store = { products, catalog, promoCodes: toArr(data.promoCodes) };
                const sizeQuoteIds = new Set(products.filter(p => p.price.bySize).map(p => p.id));
                const purchasableCart = cart.filter(item => !sizeQuoteIds.has(String(item.id)));
                if (purchasableCart.length !== cart.length) {
                    cart = purchasableCart;
                    saveCart();
                }
                resolve(FK.store);
            }).catch(err => { clearTimeout(timer); reject(err); });
        });
        storePromise.catch(() => { storePromise = null; });
        return storePromise;
    };
    FK.productById = id => FK.store && FK.store.products.find(p => p.id === String(id));

    // ---------- السلة (محفوظة على جهاز العميل) ----------
    const CART_KEY = 'fk_cart_v2';
    const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } };
    let cart = readCart();
    const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { } updateCartCount(); };
    function updateCartCount() {
        const n = cart.reduce((s, i) => s + i.qty, 0);
        document.querySelectorAll('[data-cart-count]').forEach(el => {
            el.textContent = n;
            el.dataset.count = n;
            el.closest('button').setAttribute('aria-label', n ? `السلة، ${n} منتجات` : 'السلة');
        });
    }
    // المساحة بالمتر المربع من العرض والارتفاع بالسنتيمتر (للمنتجات اللي سعرها لكل م²)
    FK.areaM2 = dims => dims && dims.w > 0 && dims.h > 0 ? (dims.w * dims.h) / 10000 : 0;
    FK.addToCart = (productId, qty, note, opt, dims, vip, design) => {
        const p = FK.productById(productId);
        design = design ? String(design) : null;
        const d = design && FK.catalogByProduct ? FK.catalogByProduct(productId, design) : null;
        if (p?.price.bySize) return;
        qty = Math.max(1, parseInt(qty) || 1);
        opt = (opt === undefined || opt === null || opt === '') ? null : Number(opt);
        dims = dims && dims.w > 0 && dims.h > 0 ? { w: Math.round(dims.w), h: Math.round(dims.h) } : null;
        const sameDims = i => (!i.dims && !dims) || (i.dims && dims && i.dims.w === dims.w && i.dims.h === dims.h);
        vip = !!vip;
        const existing = cart.find(i => i.id === String(productId) && (i.note || '') === (note || '') && (i.opt ?? null) === opt && sameDims(i) && !!i.vip === vip && (i.design || null) === (d ? design : null));
        if (existing) existing.qty += qty; else cart.push(Object.assign({ id: String(productId), qty, note: note || '', opt }, dims ? { dims } : {}, vip ? { vip: true } : {}, d ? { design } : {}));
        saveCart();
        FK.track('add_to_cart', { item_id: String(productId), quantity: qty });
        FK.toast(`اتضاف للسلة: ${d ? d.name : (p ? p.name : '')}`, 'fa-cart-shopping', { label: 'افتح السلة', onClick: () => FK.openCart() });
    };

    // ---------- Toast ----------
    FK.toast = (msg, icon, action) => {
        let wrap = document.querySelector('.toast-wrap');
        if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
        const t = document.createElement('div'); t.className = 'toast';
        t.innerHTML = `<i class="fa-solid ${icon || 'fa-circle-check'}"></i><span>${esc(msg)}</span>`;
        if (action) { const b = document.createElement('button'); b.className = 'btn btn-gold btn-sm'; b.textContent = action.label; b.onclick = () => { t.remove(); action.onClick(); }; t.appendChild(b); }
        wrap.appendChild(t);
        setTimeout(() => t.remove(), 5000);
    };

    // ---------- الهيدر والفوتر ----------
    const NAV = [
        { href: '/', label: 'الرئيسية', key: 'home' },
        { href: '/products', label: 'المنتجات', key: 'products' },
        { href: '/categories', label: 'الأقسام', key: 'categories' },
        { href: '/business', label: 'حلول الشركات', key: 'business' },
        { href: '/index2', label: 'استوديو التصميم', key: 'studio' },
        { href: '/lightbox', label: 'لايت بوكس بصورتك', key: 'lightbox' },
        { href: '/signs', label: 'صفحة اللوحة الإرشادية', key: 'signs' },
        { href: '/neon', label: 'صمّم النيون', key: 'neon' },
        { href: '/fabric', label: 'ستاند فابريك مضيء', key: 'fabric', mobileOnly: true },
        { href: '/textile', label: 'تكستايل بمقاسك', key: 'textile', mobileOnly: true },
        { href: '/wall', label: 'حروف على حيطتك', key: 'wall', mobileOnly: true },
        { href: '/clock', label: 'ساعات حيطة', key: 'clock', mobileOnly: true },
        { href: '/villa-sign', label: 'يافطة بيتك أو فيلتك', key: 'villa', mobileOnly: true }
    ];
    const brand = `<a class="brand" href="/" aria-label="فكرة خشبة — الرئيسية">
        <img src="/assets/img/brand/logo-132.webp" alt="" width="44" height="44">
        <span><strong>فكرة خشبة</strong><small dir="ltr">FAKRET KHASHABA</small></span>
    </a>`;
    // روابط السوشيال والواتساب — مصدر واحد من config.js (socials + whatsappSales)
    FK.socialLinks = () => {
        const S = CFG.socials || {};
        const handle = u => { try { return decodeURIComponent(new URL(u).pathname.replace(/^\/+|\/+$/g, '')); } catch (e) { return ''; } };
        return [
            { key: 'whatsapp', label: 'واتساب', href: `https://wa.me/${CFG.whatsappSales}`, sub: CFG.phoneSalesDisplay || '' },
            { key: 'instagram', label: 'إنستجرام', href: S.instagram, sub: '@' + handle(S.instagram) },
            { key: 'facebook', label: 'فيسبوك', href: S.facebook, sub: 'فكرة خشبة' },
            { key: 'tiktok', label: 'تيك توك', href: S.tiktok, sub: handle(S.tiktok) }
        ].filter(l => l.href);
    };
    FK.followHTML = () => `<div class="follow-grid">${FK.socialLinks().map(l => `<a class="follow-link follow-link--${l.key}" href="${esc(l.href)}" target="_blank" rel="noopener" data-social="${l.key}">${icon(l.key, 22)}<span><strong>${esc(l.label)}</strong><small dir="ltr">${esc(l.sub)}</small></span></a>`).join('')}</div>`;

    FK.renderChrome = active => {
        const current = key => key === active ? ' aria-current="page"' : '';
        const link = n => `<a href="${n.href}"${current(n.key)}>${n.label}</a>`;
        // القايمة اللي فوق على الكمبيوتر مفيهاش مكان لكل الاستوديوهات، فالجداد بيظهروا في قايمة الموبايل والفوتر والرئيسية
        const navLinks = NAV.map(link).join(''), deskLinks = NAV.filter(n => !n.mobileOnly).map(link).join('');
        const header = document.getElementById('site-header');
        if (header) {
            header.className = 'site-header';
            header.innerHTML = `
                <div class="topline">${icon('spark', 12)} لوحات وإضاءة مصمّمة حسب الطلب</div>
                <div class="nav-shell">
                    <div class="wrap nav-inner">
                        ${brand}
                        <nav class="nav-main" aria-label="التنقل الرئيسي">${deskLinks}</nav>
                        <div class="header-actions">
                            <a class="icon-button" href="/products#search" data-open-search aria-label="بحث">${icon('search', 22)}</a>
                            <button class="icon-button cart-trigger" type="button" data-open-cart aria-label="السلة">${icon('bag', 22)}<span class="cart-count" data-cart-count data-count="0" aria-hidden="true">0</span></button>
                            <a class="header-quote" href="/quote"${current('quote')}>اطلب عرض سعر ${icon('arrow', 15)}</a>
                            <button class="icon-button menu-trigger" type="button" aria-label="فتح القائمة" aria-expanded="false" aria-controls="mobileNav">${icon('menu', 24)}</button>
                        </div>
                    </div>
                    <nav class="wrap store-mobile-nav" id="mobileNav" aria-label="قائمة الهاتف" hidden>
                        ${navLinks}
                        <a href="/about"${current('about')}>عن فكرة خشبة</a>
                        <a href="/contact"${current('contact')}>تواصل معنا</a>
                        <a href="/track"${current('track')}>تابع طلبك</a>
                        <a class="action action--primary" href="/quote"${current('quote')}>اطلب عرض سعر ${icon('arrow', 17)}</a>
                        <div class="socials mobile-socials" aria-label="حساباتنا">${FK.socialLinks().map(l => `<a href="${esc(l.href)}" target="_blank" rel="noopener" aria-label="${l.label}">${icon(l.key, 18)}</a>`).join('')}</div>
                    </nav>
                </div>
                <dialog id="storeSearch" class="store-search" aria-labelledby="searchTitle">
                    <div class="store-search-header"><h2 id="searchTitle">ابحث في المتجر</h2><button class="icon-button" type="button" aria-label="إغلاق البحث" data-close-search>${icon('close', 22)}</button></div>
                    <div class="store-search-body">
                        <form class="store-search-form" action="/products">
                            <label class="search-field">${icon('search')}<span class="sr-only">ابحث عن منتج</span><input name="q" type="search" placeholder="نيون، لايت بوكس، لوحة…"></label>
                            <button class="action action--dark" type="submit">بحث</button>
                        </form>
                        <p>ابحث باسم المنتج أو الخامة.</p>
                    </div>
                </dialog>`;
            const toggle = header.querySelector('.menu-trigger');
            const mobileNav = header.querySelector('.store-mobile-nav');
            const setMenu = open => {
                mobileNav.hidden = !open;
                toggle.setAttribute('aria-expanded', String(open));
                toggle.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
                toggle.innerHTML = icon(open ? 'close' : 'menu', 24);
            };
            toggle.addEventListener('click', () => setMenu(mobileNav.hidden));
            header.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !mobileNav.hidden) {
                    setMenu(false);
                    toggle.focus();
                }
            });
            const search = header.querySelector('#storeSearch');
            const searchLink = header.querySelector('[data-open-search]');
            searchLink.addEventListener('click', event => {
                if (!search.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setMenu(false);
                search.showModal();
                search.querySelector('input').focus();
            });
            search.querySelector('[data-close-search]').addEventListener('click', () => search.close());
            search.addEventListener('click', event => {
                if (event.target === search) search.close();
            });
            search.addEventListener('close', () => searchLink.focus());
        }
        const footer = document.getElementById('site-footer');
        const whatsapp = `https://wa.me/${CFG.whatsappSales}`;
        if (footer) {
            footer.className = 'site-footer';
            const social = [
                ['إنستجرام', CFG.socials.instagram, 'instagram'],
                ['فيسبوك', CFG.socials.facebook, 'facebook'],
                ['تيك توك', CFG.socials.tiktok, 'tiktok'],
                ['واتساب', whatsapp, 'whatsapp']
            ];
            footer.innerHTML = `
                <div class="wrap">
                    <div class="footer-grid">
                        <div class="footer-brand">${brand}
                            <p>لوحات وإضاءة وديكورات مخصّصة تحمل فكرة وهوية مكانك.</p>
                            <div class="socials">${social.map(([label, href, name]) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${label}">${icon(name, 17)}</a>`).join('')}</div>
                        </div>
                        <div><h2>المتجر</h2><a href="/products">كل المنتجات</a><a href="/categories">أقسام المنتجات</a><a href="/products?cat=neon">لوحات نيون</a><a href="/products?cat=lightbox">لايت بوكس</a></div>
                        <div><h2>فكرة خشبة</h2><a href="/about">عن فكرة خشبة</a><a href="/business">حلول الشركات</a><a href="/index2">استوديو التصميم</a><a href="/lightbox">لايت بوكس بصورتك</a><a href="/neon">صمّم النيون</a><a href="/fabric">ستاند فابريك مضيء</a><a href="/textile">تكستايل بمقاسك</a><a href="/wall">حروف على حيطتك</a><a href="/clock">ساعات حيطة</a><a href="/signs">صفحة اللوحة الإرشادية</a><a href="/quote">اطلب عرض سعر</a></div>
                        <div><h2>مساعدة</h2><a href="/contact">تواصل معنا</a><a href="/track">تابع طلبك</a><a href="/privacy">سياسة الخصوصية</a><a href="${whatsapp}" target="_blank" rel="noopener" dir="ltr">${esc(CFG.phoneSalesDisplay)}</a></div>
                    </div>
                    <div class="footer-bottom"><span>© ${new Date().getFullYear()} فكرة خشبة · صُنع في مصر</span>${CFG.appCheckSiteKey ? '<small class="recaptcha-note" dir="ltr">Protected by reCAPTCHA · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Privacy</a> · <a href="https://policies.google.com/terms" target="_blank" rel="noopener">Terms</a></small>' : ''}<a href="/links">روابط فكرة خشبة ${icon('outward', 13)}</a></div>
                </div>`;
        }
        document.querySelectorAll('[data-follow]').forEach(el => {
            el.innerHTML = FK.followHTML();
            el.addEventListener('click', e => { const a = e.target.closest('[data-social]'); if (a) FK.track('social_click', { network: a.dataset.social, place: el.dataset.follow || '' }); });
        });
        if (!document.querySelector('.wa-float')) {
            const wa = document.createElement('a');
            wa.className = 'wa-float';
            wa.target = '_blank';
            wa.rel = 'noopener';
            wa.href = FK.waLink('السلام عليكم، عندي استفسار عن منتجات فكرة خشبة');
            wa.setAttribute('aria-label', 'كلمنا على واتساب');
            wa.innerHTML = icon('whatsapp', 22);
            document.body.appendChild(wa);
        }
        // مساعد العميل (زرار واتساب ظاهر + «ساعدني أختار» + تذكير من وقت للتاني) — كله في helper.js
        if (!document.getElementById('fkHelperJs')) {
            const h = document.createElement('script');
            h.id = 'fkHelperJs';
            h.src = '/assets/js/helper.js?v=20261219a';
            h.dataset.page = active || '';
            document.body.appendChild(h);
        }
        // عداد زيارات الموقع + آراء جوجل (proof.js)
        if (!document.getElementById('fkProofJs')) {
            const pj = document.createElement('script');
            pj.id = 'fkProofJs';
            pj.src = '/assets/js/proof.js?v=20261219b';
            document.body.appendChild(pj);
        }
        // «حوّلت العربون؟ ارفع صورة التحويل» جوه فورم الطلب — كله في payproof.js
        if (!document.getElementById('fkPayProofJs')) {
            const pp = document.createElement('script');
            pp.id = 'fkPayProofJs';
            pp.src = '/assets/js/payproof.js?v=20261213pp';
            document.body.appendChild(pp);
        }
        // أيقونة على الجنب لاستوديو اللوح الإرشادية. مش بتظهر في صفحته ولا في الرئيسية (أول مربع فيها)، ولا على الموبايل لأنها كانت بتغطي أزرار الطلب
        if (!document.querySelector('.signs-float') && active !== 'signs' && active !== 'home') {
            const sg = document.createElement('a');
            // في صفحات التصميم على الموبايل بتغطي أزرار الاستوديو، فبتستخبى هناك
            sg.className = 'signs-float' + (['studio', 'lightbox', 'neon', 'fabric', 'textile', 'wall', 'clock', 'villa'].includes(active) ? ' signs-float--studio' : '');
            sg.href = '/signs';
            sg.setAttribute('aria-label', 'صفحة اللوحة الإرشادية');
            sg.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 6h11l3 3-3 3H5zM19 15H8l-3 3 3 3h11z"/></svg><span>اللوحة الإرشادية</span>';
            sg.addEventListener('click', () => { if (FK.track) FK.track('select_promotion', { promotion_id: 'signs-studio', location: 'side-icon' }); });
            document.body.appendChild(sg);
        }
        document.addEventListener('click', event => {
            if (!event.target.closest('[data-open-cart]')) return;
            if (header?.querySelector('.store-mobile-nav:not([hidden])')) header.querySelector('.menu-trigger').click();
            FK.openCart();
        });
        buildDrawer();
        updateCartCount();
        listenToMyOrder();
    };

    // ---------- درج السلة وإتمام الطلب ----------
    let step = 'cart', appliedPromo = null, customer = { name: '', phone: '', gov: '', area: '', street: '', building: '', note: '', vip: false };
    let drawer;
    function buildDrawer() {
        if (document.getElementById('cartDrawer')) return;
        drawer = document.createElement('dialog');
        drawer.className = 'drawer';
        drawer.id = 'cartDrawer';
        drawer.setAttribute('aria-labelledby', 'drawerTitle');
        drawer.innerHTML = `
            <div class="drawer-head"><h2 id="drawerTitle" tabindex="-1">سلة المشتريات</h2><button class="icon-button" type="button" aria-label="إغلاق" data-close-drawer>${icon('close', 22)}</button></div>
            <ol class="drawer-steps" aria-label="خطوات الطلب"><li data-s="cart">السلة</li><li data-s="details">بيانات التوصيل</li><li data-s="review">المراجعة</li><li data-s="done" hidden>تم</li></ol>
            <div class="drawer-body" id="drawerBody"></div>
            <div class="drawer-foot" id="drawerFoot"></div>`;
        document.body.append(drawer);
        drawer.querySelector('[data-close-drawer]').addEventListener('click', FK.closeCart);
        drawer.addEventListener('cancel', event => { event.preventDefault(); FK.closeCart(); });
        drawer.addEventListener('click', event => {
            if (event.target !== drawer) return;
            const rect = drawer.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) FK.closeCart();
        });
    }
    FK.openCart = () => {
        if (drawer.open) return;
        drawer.showModal();
        renderDrawer();
        drawer.querySelector('[data-close-drawer]').focus();
        if (cart.length && !FK.store) FK.loadStore().then(() => {
            if (drawer.open) renderDrawer();
        }).catch(() => {
            if (drawer.open) drawer.querySelector('#drawerBody').innerHTML = FK.errorHTML();
        });
    };
    FK.closeCart = () => {
        if (!drawer?.open) return;
        if (step === 'details') readDetails();
        drawer.close();
        if (step === 'done') step = 'cart';
    };
    function cartLines() {
        return cart.map((item, index) => {
            const p = FK.productById(item.id);
            if (!p) return { item, index, p: null, unit: 0, total: 0 };
            const area = p.price.unit ? FK.areaM2(item.dims) : 0;
            // سعر لكل م² + مقاس: سعر القطعة = سعر المتر × المساحة
            const unit = area ? Math.round(FK.unitPrice(p, item.opt) * area) : FK.unitPrice(p, item.opt);
            const label = area ? `${item.dims.w} × ${item.dims.h} سم` : FK.optionLabel(p, item.opt);
            // لو العميل اختار تصميم معين (من الماركت)، السلة والطلب يظهروا باسم التصميم وصورته
            const d = item.design && FK.catalogByProduct ? FK.catalogByProduct(p.id, item.design) : null;
            const name = d ? d.name : p.name, photo = d ? (d.marketPhoto || d.cover || p.cover) : p.cover;
            return { item, index, p, d, unit, total: unit * item.qty, label, photo, displayName: label ? `${name} — ${label}` : name };
        });
    }
    function totals() {
        const lines = cartLines();
        const subtotal = lines.reduce((s, l) => s + l.total, 0);
        let discount = 0;
        if (appliedPromo && subtotal > 0) discount = appliedPromo.type === 'percent' ? subtotal * (Number(appliedPromo.value) / 100) : Number(appliedPromo.value) || 0;
        discount = Math.min(subtotal, Math.round(discount * 100) / 100);
        const isEstimate = l => l.p && (l.p.price.kind === 'quote' || l.p.price.kind === 'range' || !!l.p.price.unit || (l.p.price.kind === 'options' && !l.label));
        const total = Math.max(0, subtotal - discount);
        const O = window.FK_ORDERS;
        const shipping = O && customer.gov ? O.shippingFor(customer.gov) : null;
        const hasQuote = lines.some(isEstimate);
        return { lines, subtotal, discount, total, shipping, grand: total + (shipping || 0), hasQuote, deposit: O && !hasQuote ? O.suggestDeposit(total + (shipping || 0)) : 0 };
    }
    // سطر الدفع: مفيش دفع دلوقتي، عربون بعد التأكيد، والباقي قبل الشحن
    function paymentNotice(t) {
        const O = window.FK_ORDERS, pt = O ? O.productionTime() : '';
        const dep = t.deposit ? `عربون ${FK.money(t.deposit)}` : 'عربون بنتفق عليه';
        return `<div class="notice"><i class="fa-solid fa-circle-info"></i><span>مش هتدفع حاجة دلوقتي. هنكلمك نأكد التفاصيل والسعر، وبعدها بتدفع ${dep} عشان نبدأ التنفيذ، والباقي قبل الشحن.${pt ? ` مدة التنفيذ: ${esc(pt)}.` : ''}</span></div>`;
    }
    function setStepIndicator() {
        drawer.querySelectorAll('.drawer-steps li').forEach(item => {
            if (item.dataset.s === step) item.setAttribute('aria-current', 'step');
            else item.removeAttribute('aria-current');
            item.hidden = item.dataset.s === 'done' && step !== 'done';
        });
        drawer.querySelector('.drawer-steps').hidden = !cart.length && step !== 'done';
    }
    function totalsHTML(t) {
        return `<div class="totals">
            <div><span>إجمالي المنتجات</span><strong>${FK.money(t.subtotal)}</strong></div>
            ${t.discount ? `<div class="discount"><span>خصم (${esc(appliedPromo.code)})</span><strong>- ${FK.money(t.discount)}</strong></div>` : ''}
            ${t.shipping != null ? `<div><span>الشحن (${esc(customer.gov)})</span><strong>${t.shipping ? FK.money(t.shipping) : 'مجاني'}</strong></div>` : ''}
            <div class="grand"><span>الإجمالي</span><span>${FK.money(t.grand)}</span></div>
            ${t.hasQuote ? '<p class="small muted">بعض المنتجات سعرها حسب المقاس أو بعرض سعر، هنأكد السعر النهائي معاك قبل التنفيذ.</p>' : ''}
            ${t.shipping == null ? '<p class="small muted">مصاريف الشحن بتتحدد حسب المحافظة وبنأكدها معاك في مكالمة التأكيد.</p>' : ''}
        </div>`;
    }
    function renderDrawer() {
        const body = drawer.querySelector('#drawerBody'), foot = drawer.querySelector('#drawerFoot');
        setStepIndicator();
        const title = drawer.querySelector('#drawerTitle');
        title.textContent = { cart: 'سلة المشتريات', details: 'بيانات التوصيل', review: 'راجع طلبك', done: 'تم استلام طلبك' }[step];

        if (step === 'cart') {
            if (!cart.length) {
                body.innerHTML = `<div class="empty">${icon('bag', 42)}<h3>سلتك فاضية</h3><p>اختار منتج وضيفه لسلتك.</p><a class="action action--dark" href="/products">تسوّق المنتجات ${icon('arrow', 17)}</a></div>`;
                foot.innerHTML = ''; return;
            }
            if (!FK.store) { body.innerHTML = FK.skeletonCards(2).replace(/skeleton-card/g, 'skeleton-card" style="aspect-ratio:5/1'); foot.innerHTML = ''; return; }
            const t = totals();
            body.innerHTML = t.lines.map(l => !l.p ? `<div class="cart-item"><img src="${FK.PLACEHOLDER}" alt=""><div><div class="ci-name">منتج لم يعد متاحًا</div></div><button class="icon-btn" type="button" data-remove="${l.index}" aria-label="حذف"><i class="fa-solid fa-trash"></i></button></div>` : `
                <div class="cart-item">
                    <img src="${esc(CFG.productPhoto(l.photo) || FK.PLACEHOLDER)}" alt="${esc(l.displayName)}">
                    <div>
                        <div class="ci-name">${esc(l.displayName)}</div>
                        ${l.item.vip ? '<div class="ci-note"><i class="fa-solid fa-bolt"></i> VIP مستعجل</div>' : ''}
                        ${l.item.note ? `<div class="ci-note">ملاحظة: ${esc(l.item.note)}</div>` : ''}
                        <div class="qty" role="group" aria-label="الكمية"><button type="button" data-qty="${l.index}" data-d="1" aria-label="زيادة">+</button><span>${l.item.qty}</span><button type="button" data-qty="${l.index}" data-d="-1" aria-label="تقليل">−</button></div>
                    </div>
                    <div style="display:grid; justify-items:end; gap:4px;">
                        <span class="ci-price">${l.p.price.kind === 'quote' ? 'عرض سعر' : FK.money(l.total)}</span>
                        <button class="icon-btn" type="button" data-remove="${l.index}" aria-label="حذف ${esc(l.p.name)}"><i class="fa-regular fa-trash-can"></i></button>
                    </div>
                </div>`).join('') + `
                <div class="field"><label for="promoInput">كود خصم</label>
                    <div style="display:flex; gap:8px;"><input id="promoInput" class="input" placeholder="لو معاك كود اكتبه هنا" value="${appliedPromo ? esc(appliedPromo.code) : ''}" style="text-transform:uppercase"><button class="btn btn-outline btn-sm" type="button" id="applyPromo">تطبيق</button></div>
                    <div id="promoMsg" class="small" aria-live="polite"></div>
                </div>`;
            foot.innerHTML = totalsHTML(t) + `<button class="action action--dark" type="button" id="toDetails">متابعة لبيانات التوصيل ${icon('arrow', 18)}</button><button class="text-button" type="button" data-close-drawer2>كمّل تسوق</button>`;
            foot.querySelector('#toDetails').onclick = () => { step = 'details'; FK.track('begin_checkout', { value: t.total }); renderDrawer(); };
            foot.querySelector('[data-close-drawer2]').onclick = FK.closeCart;
            body.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => { cart.splice(+b.dataset.remove, 1); saveCart(); renderDrawer(); });
            body.querySelectorAll('[data-qty]').forEach(b => b.onclick = () => { const it = cart[+b.dataset.qty]; it.qty = Math.max(1, it.qty + (+b.dataset.d)); saveCart(); renderDrawer(); });
            body.querySelector('#applyPromo').onclick = applyPromo;
            body.querySelector('#promoInput').addEventListener('keydown', e => { if (e.key === 'Enter') applyPromo(); });
            return;
        }

        if (step === 'details') {
            body.innerHTML = `
                <form id="detailsForm" novalidate class="form-grid" style="grid-template-columns:1fr">
                    <div class="field"><label for="cName">الاسم بالكامل</label><input id="cName" autocomplete="name" value="${esc(customer.name)}" required><span class="field-error">اكتب اسمك</span></div>
                    <div class="field"><label for="cPhone">رقم الموبايل</label><input id="cPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:right" value="${esc(customer.phone)}" required><span class="field-error">اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)</span></div>
                    <div class="field"><label for="cGov">المحافظة</label><select id="cGov" required>${FK.govOptions(customer.gov)}</select><span class="field-error">اختار المحافظة</span></div>
                    ${FK.addressFieldsHTML('c', customer)}
                    <div class="field"><label for="cNote">ملاحظات على الطلب <span class="muted">(اختياري)</span></label><textarea id="cNote" rows="2">${esc(customer.note)}</textarea></div>
                    ${FK.vipHTML('cVip', customer.vip || cart.some(i => i.vip))}
                </form>`;
            foot.innerHTML = `<button class="action action--dark" type="button" id="toReview">مراجعة الطلب ${icon('arrow', 18)}</button><button class="text-button" type="button" id="backCart">رجوع للسلة</button>`;
            foot.querySelector('#backCart').onclick = () => { readDetails(); step = 'cart'; renderDrawer(); title.focus(); };
            foot.querySelector('#toReview').onclick = () => { readDetails(); if (validateDetails()) { step = 'review'; renderDrawer(); title.focus(); } };
            body.querySelector('#cName').focus();
            return;
        }

        if (step === 'review') {
            const t = totals();
            if (FK.PayProof) FK.PayProof.hint = t.deposit || 0;
            body.innerHTML = `
                <dl class="review-list">
                    <div><dt>الاسم</dt><dd>${esc(customer.name)}</dd></div>
                    <div><dt>الموبايل</dt><dd dir="ltr" style="text-align:right">${esc(FK.normalizePhone(customer.phone))}</dd></div>
                    <div><dt>العنوان</dt><dd>${esc(customer.gov)} — ${esc(FK.addressText(customer))}</dd></div>
                    ${customer.note ? `<div><dt>ملاحظات</dt><dd>${esc(customer.note)}</dd></div>` : ''}
                    ${customer.vip ? `<div><dt>التنفيذ</dt><dd><i class="fa-solid fa-bolt"></i> VIP مستعجل — ${esc(CFG.orders.vip.note)}</dd></div>` : ''}
                </dl>
                <div class="review-list">${t.lines.filter(l => l.p).map(l => `<div style="display:flex; justify-content:space-between; gap:8px"><span>${esc(l.displayName)} × ${l.item.qty}${l.item.note ? `<br><span class="small muted">${esc(l.item.note)}</span>` : ''}</span><strong>${l.p.price.kind === 'quote' ? 'عرض سعر' : FK.money(l.total)}</strong></div>`).join('')}</div>
                ${totalsHTML(t)}
                ${paymentNotice(t)}
                <div id="submitMsg" aria-live="assertive"></div>`;
            foot.innerHTML = `<button class="btn btn-dark btn-block" type="button" id="placeOrder">تأكيد وإرسال الطلب</button><button class="text-button" type="button" id="backDetails">تعديل البيانات</button>`;
            foot.querySelector('#backDetails').onclick = () => { step = 'details'; renderDrawer(); };
            foot.querySelector('#placeOrder').onclick = placeOrder;
            return;
        }

        if (step === 'done') {
            const ref = drawer.dataset.lastRef;
            body.innerHTML = `
                <div class="success-box">
                    <div class="check"><i class="fa-solid fa-check"></i></div>
                    <h3 class="h3">طلبك اتسجل بنجاح</h3>
                    <p class="muted">رقم طلبك</p>
                    <div class="ref">${esc(ref)}</div>
                    <p class="muted small">هنكلمك على رقمك قريب لتأكيد التفاصيل والسعر النهائي ومصاريف الشحن. احتفظ برقم الطلب عشان تتابعه.</p>
                </div>
                <div class="notice"><i class="fa-brands fa-whatsapp"></i><span>عايز تبعت صورة أو لوجو أو تستعجل الطلب؟ ابعتلنا على واتساب ومعاك رقم الطلب. (ده اختياري — طلبك متسجل خلاص.)</span></div>`;
            foot.innerHTML = `<a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a><a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink(`السلام عليكم، عملت طلب من الموقع ورقمه ${ref}`)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب</a><button class="btn btn-ghost btn-sm" type="button" id="doneClose">تمام</button>`;
            foot.querySelector('#doneClose').onclick = FK.closeCart;
        }
    }
    function applyPromo() {
        const input = drawer.querySelector('#promoInput'), msg = drawer.querySelector('#promoMsg');
        const code = input.value.trim().toUpperCase();
        if (!code) { appliedPromo = null; renderDrawer(); return; }
        const promo = (FK.store.promoCodes || []).find(p => String(p.code || '').toUpperCase() === code && p.active !== false);
        const today = new Date().toISOString().split('T')[0];
        if (!promo) { appliedPromo = null; renderDrawer(); drawer.querySelector('#promoMsg').innerHTML = '<span style="color:var(--error)">الكود غير صحيح أو مش مفعل.</span>'; return; }
        if (promo.expiry && promo.expiry < today) { appliedPromo = null; renderDrawer(); drawer.querySelector('#promoMsg').innerHTML = '<span style="color:var(--error)">الكود ده انتهت صلاحيته.</span>'; return; }
        appliedPromo = promo; renderDrawer();
        drawer.querySelector('#promoMsg').innerHTML = '<span style="color:#15803D">تم تطبيق الخصم.</span>';
        if (msg) msg.blur();
    }
    function readDetails() {
        const v = id => (drawer.querySelector('#' + id) || {}).value || '';
        customer = { name: v('cName').trim(), phone: v('cPhone').trim(), gov: v('cGov'), ...FK.addressParts('c', v), note: v('cNote').trim(), vip: !!(drawer.querySelector('#cVip') || {}).checked };
    }
    function validateDetails() {
        const checks = [['cName', !!customer.name], ['cPhone', FK.isValidPhone(customer.phone)], ['cGov', !!customer.gov], ...FK.addressChecks('c', id => customer[id.slice(1).toLowerCase()])];
        let first = null;
        checks.forEach(([id, ok]) => { const f = drawer.querySelector('#' + id).closest('.field'); f.classList.toggle('has-error', !ok); if (!ok && !first) first = id; });
        if (first) drawer.querySelector('#' + first).focus();
        return !first;
    }
    function placeOrder() {
        const btn = drawer.querySelector('#placeOrder'), msg = drawer.querySelector('#submitMsg');
        btn.classList.add('is-loading'); msg.innerHTML = '';
        const t = totals(), ref = FK.makeRef();
        const cartItems = t.lines.filter(l => l.p).map(l => ({
            id: l.p.id, name: l.displayName, image: l.photo || l.p.cover || '', qty: l.item.qty,
            option: l.label || null,
            note: [
                l.item.dims && l.p.price.unit ? `المقاس ${l.item.dims.w} × ${l.item.dims.h} سم = ${FK.areaM2(l.item.dims).toFixed(2)} ${l.p.price.unit} (سعر مبدئي)` : '',
                l.item.qty > 1 ? `الكمية: ${l.item.qty}${l.p.price.unit && !l.item.dims ? ' ' + l.p.price.unit : ''}` : '',
                l.item.note
            ].filter(Boolean).join(' — '),
            isLink: l.p.price.kind === 'quote',
            priceText: l.p.price.kind === 'quote' ? 'تواصل للسعر' : ((l.p.price.kind === 'range' || (l.p.price.kind === 'options' && !l.label)) ? `يبدأ من ${l.total}` : String(l.total)),
            finalPrice: l.total
        }));
        const orderData = {
            orderRef: ref,
            customerName: customer.name, customerPhone: FK.normalizePhone(customer.phone),
            governorate: customer.gov, address: `${customer.gov} — ${FK.addressText(customer)}`,
            addressParts: { area: customer.area, street: customer.street, building: customer.building },
            cartItems, note: [customer.vip ? '⚡ VIP مستعجل (يومين لـ ٣ أيام) — السعر حسب كمية الشغل' : '', customer.note].filter(Boolean).join('\n') || 'لا توجد تفاصيل إضافية',
            vip: customer.vip,
            totalPrice: t.total, subTotal: t.subtotal,
            shippingFee: t.shipping,
            promoCode: appliedPromo ? appliedPromo.code : null, promoDiscount: t.discount,
            quantity: cart.reduce((s, i) => s + i.qty, 0),
            timestamp: Date.now(), orderState: 'active', source: 'web-v2'
        };
        FK.submitOrder({
            data: orderData,
            tracking: Object.assign({ type: 'cart', items: cartItems, total: t.total, estimate: t.hasQuote, shippingFee: t.shipping, governorate: customer.gov }, customer.vip ? { vip: true } : {})
        }).then(() => {
            FK.track('purchase_request', { value: t.total, items: cartItems.length });
            cart = []; saveCart(); appliedPromo = null; customer.vip = false;
            drawer.dataset.lastRef = ref; step = 'done'; renderDrawer();
        }).catch(err => {
            btn.classList.remove('is-loading');
            msg.innerHTML = FK.isOrderLimit(err) ? FK.orderLimitHTML() : `<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني، أو ابعتلنا على واتساب.</span></div>`;
        });
    }

    // إشعارات حالة الطلب اللي بيبعتها الأدمن (نفس سلوك الموقع القديم)
    let notifRef = null;
    function listenToMyOrder() {
        let id, at = 0; try { id = localStorage.getItem('fk_last_order'); at = +(FK.myOrders()[0] || {}).at || 0; } catch (e) { }
        // بنتابع إشعارات آخر طلب لمدة 30 يوم بس، عشان الزوار القدام ميمسكوش اتصال بقاعدة البيانات
        if (!id || !window.firebase || Date.now() - at > 30 * 24 * 3600 * 1000) return;
        try {
            if (notifRef) notifRef.off();
            notifRef = FK.db().ref('orders/' + id + '/latestNotification');
            notifRef.on('value', snap => {
                const n = snap.val(); if (!n) return;
                let last = 0; try { last = +localStorage.getItem('fk_last_notif_time') || 0; } catch (e) { }
                if (n.timestamp > last) { FK.toast(n.message, 'fa-bell'); try { localStorage.setItem('fk_last_notif_time', n.timestamp); } catch (e) { } }
            }, () => { });
        } catch (e) { }
    }
})();
