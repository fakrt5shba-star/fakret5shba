// صفحة اللينكات (زي لينك تري) — العرض والمحرر وكود الـQR والـNFC
// مستخدم في استوديو الستاندات (/qr) وفي صفحة العميل (/l/<الاسم>)
// كل النصوص بتتحط بـ textContent واللينكات بتتفحص قبل ما تتحط — مفيش innerHTML لأي حاجة كتبها العميل
(function (root) {
    const Q = root.FK_QR, P = root.FK_LP = {};
    const el = (tag, attrs, kids) => {
        const n = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (v == null || v === false) return;
            if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
        });
        (kids || []).forEach(c => c && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
        return n;
    };
    P.el = el;
    const icon = cls => el('i', { class: cls, 'aria-hidden': 'true' });

    // ---------- كود الـQR ----------
    P.qrMatrix = (text, ecc) => {
        const qr = root.qrcode(0, ecc || 'M'); qr.addData(text); qr.make();
        const n = qr.getModuleCount();
        return { n, dark: (r, c) => qr.isDark(r, c) };
    };
    // SVG بكود الـQR (للمعاينة) — رسم من غير أي نص من العميل
    P.qrSvg = (text, color) => {
        const m = P.qrMatrix(text), q = 2, size = m.n + q * 2;
        let d = '';
        for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.dark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${size} ${size}`); svg.setAttribute('shape-rendering', 'crispEdges'); svg.setAttribute('aria-hidden', 'true');
        const bg = document.createElementNS(svg.namespaceURI, 'rect'); bg.setAttribute('width', size); bg.setAttribute('height', size); bg.setAttribute('fill', '#fff');
        const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('fill', color || '#111114');
        svg.append(bg, p);
        return svg;
    };
    P.drawQr = (ctx, text, x, y, size, color) => {
        const m = P.qrMatrix(text), q = 2, cell = size / (m.n + q * 2);
        ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size);
        ctx.fillStyle = color || '#111114';
        for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.dark(r, c)) ctx.fillRect(Math.floor(x + (c + q) * cell), Math.floor(y + (r + q) * cell), Math.ceil(cell), Math.ceil(cell));
    };

    // ---------- اللوجو: بنصغّره لـ JPEG صغير (للصفحة والستاند) ----------
    P.readLogo = (file, max) => new Promise((res, rej) => {
        if (!file || !/^image\//.test(file.type) || file.size > 25e6) return rej(new Error('bad-file'));
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => {
            const k = Math.min(1, (max || 256) / Math.max(img.naturalWidth, img.naturalHeight));
            const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            let q = 0.85, out = c.toDataURL('image/jpeg', q);
            while (out.length > 60000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
            res({ dataUrl: out, w, h, img });
        };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad-image')); };
        img.src = url;
    });

    // ---------- عرض الصفحة ----------
    P.renderPage = (host, page, opts) => {
        opts = opts || {};
        host.textContent = '';
        host.className = 'lp-page lp-' + (page.theme === 'light' ? 'light' : 'dark');
        const head = el('div', { class: 'lp-head' });
        if (typeof page.logo === 'string' && page.logo.startsWith('data:image/jpeg;base64,')) head.appendChild(el('img', { class: 'lp-logo', src: page.logo, alt: '', width: 96, height: 96 }));
        else head.appendChild(el('div', { class: 'lp-logo lp-initial', text: (page.title || '؟').trim().charAt(0) || '؟' }));
        head.appendChild(el('h1', { text: page.title || 'اسم المحل' }));
        if (page.bio) head.appendChild(el('p', { class: 'lp-bio', text: page.bio }));
        host.appendChild(head);
        const list = el('div', { class: 'lp-links' });
        const links = Q.linkList(page.links);
        if (!links.length) list.appendChild(el('p', { class: 'lp-empty', text: 'لسه مفيش لينكات' }));
        links.forEach(l => {
            const k = Q.linkKind(l.u);
            const a = el('a', { class: 'lp-link', href: opts.preview ? null : l.u, target: '_blank', rel: 'nofollow ugc noopener noreferrer' }, [icon(k.icon), el('span', { text: l.t }), icon('fa-solid fa-arrow-up-left-from-square lp-out')]);
            if (opts.preview) a.addEventListener('click', e => e.preventDefault());
            list.appendChild(a);
        });
        host.appendChild(list);
        host.appendChild(el('a', { class: 'lp-made', href: '/qr', text: 'اعمل صفحتك وستاند الـQR بتاعك من فكرة خشبة' }));
    };

    // ---------- المحرر ----------
    const QUICK = [
        { label: 'واتساب', icon: 'fa-brands fa-whatsapp', ph: 'رقم الواتساب 01xxxxxxxxx', phone: true },
        { label: 'إنستجرام', icon: 'fa-brands fa-instagram', ph: 'instagram.com/اسمك' },
        { label: 'فيسبوك', icon: 'fa-brands fa-facebook-f', ph: 'facebook.com/صفحتك' },
        { label: 'تيك توك', icon: 'fa-brands fa-tiktok', ph: 'tiktok.com/@اسمك' },
        { label: 'اللوكيشن', icon: 'fa-solid fa-location-dot', ph: 'لينك جوجل ماب' },
        { label: 'المنيو', icon: 'fa-solid fa-utensils', ph: 'لينك المنيو' },
        { label: 'تقييم جوجل', icon: 'fa-brands fa-google', ph: 'لينك التقييم من جوجل ماب' },
        { label: 'إنستاباي', icon: 'fa-solid fa-money-bill-transfer', ph: 'لينك إنستاباي بتاعك' },
        { label: 'لينك تاني', icon: 'fa-solid fa-link', ph: 'https://...' }
    ];
    // state: { title, bio, theme, links:[{t,u,raw,phone}] }
    P.mountEditor = (host, state, onChange) => {
        host.textContent = '';
        const changed = () => onChange && onChange();
        const field = (label, input, hint) => el('div', { class: 'field' }, [el('label', { text: label }), input, hint ? el('small', { class: 'muted', text: hint }) : null]);
        const title = el('input', { maxlength: 60, placeholder: 'مثال: كافيه نور', value: state.title || '' });
        title.addEventListener('input', () => { state.title = title.value; changed(); });
        const bio = el('input', { maxlength: 160, placeholder: 'سطر صغير: أحلى قهوة في المعادي ☕', value: state.bio || '' });
        bio.addEventListener('input', () => { state.bio = bio.value; changed(); });
        const themes = el('div', { class: 'opts two', role: 'radiogroup', 'aria-label': 'شكل الصفحة' });
        [['dark', 'غامق'], ['light', 'فاتح']].forEach(([id, label]) => {
            const r = el('input', { type: 'radio', name: 'lpTheme', value: id });
            r.checked = (state.theme || 'dark') === id;
            r.addEventListener('change', () => { state.theme = id; changed(); });
            themes.appendChild(el('label', { class: 'opt size' }, [r, el('b', { text: label })]));
        });
        host.append(field('الاسم اللي هيظهر فوق', title), field('وصف قصير (اختياري)', bio), field('شكل الصفحة', themes));

        const rows = el('div', { class: 'lp-rows' });
        const quick = el('div', { class: 'lp-quick' });
        const draw = () => {
            rows.textContent = '';
            state.links.forEach((l, i) => {
                const name = el('input', { maxlength: 40, placeholder: 'اسم الزرار', value: l.t || '', 'aria-label': 'اسم الزرار' });
                const url = el('input', { maxlength: 300, dir: 'ltr', inputmode: l.phone ? 'tel' : 'url', placeholder: l.ph || 'https://...', value: l.raw || '', 'aria-label': 'اللينك' });
                const err = el('small', { class: 'lp-err' });
                const check = () => {
                    l.raw = url.value; l.u = l.phone ? Q.whatsappUrl(url.value) || Q.normalizeUrl(url.value) : Q.normalizeUrl(url.value);
                    err.textContent = url.value.trim() && !l.u ? (l.phone ? 'اكتب رقم موبايل مصري صحيح' : 'اللينك ده مش مظبوط، انسخه من المتصفح أو الأبلكيشن') : '';
                };
                name.addEventListener('input', () => { l.t = name.value; changed(); });
                url.addEventListener('input', () => { check(); changed(); });
                check();
                const up = el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'لفوق', onclick: () => { if (i) { state.links.splice(i - 1, 0, state.links.splice(i, 1)[0]); draw(); changed(); } } }, [icon('fa-solid fa-arrow-up')]);
                const del = el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'امسح', onclick: () => { state.links.splice(i, 1); draw(); changed(); } }, [icon('fa-solid fa-trash')]);
                rows.appendChild(el('div', { class: 'lp-row' }, [el('div', { class: 'lp-row-in' }, [name, url, err]), el('div', { class: 'lp-row-btns' }, [up, del])]));
            });
            quick.hidden = state.links.length >= Q.MAX_LINKS;
        };
        QUICK.forEach(qk => quick.appendChild(el('button', { type: 'button', class: 'chip', onclick: () => {
            if (state.links.length >= Q.MAX_LINKS) return;
            state.links.push({ t: qk.label === 'لينك تاني' ? '' : qk.label, u: '', raw: '', ph: qk.ph, phone: !!qk.phone });
            draw(); changed();
            const ins = rows.querySelectorAll('.lp-row:last-child input'); if (ins[1]) ins[1].focus();
        } }, [icon(qk.icon), ' ' + qk.label])));
        host.append(el('h3', { class: 'lp-sub', text: 'اللينكات' }), rows, el('p', { class: 'small muted', text: 'دوس على اللي عايزه يتضاف:' }), quick);
        draw();
        return { redraw: draw };
    };
    // من بيانات المحرر لشكل قاعدة البيانات
    P.toPage = state => Q.buildPage({ title: state.title, bio: state.bio, theme: state.theme, logo: state.logo, links: state.links.map(l => ({ t: l.t, u: l.u })) });
    P.fromPage = page => ({ title: page.title || '', bio: page.bio || '', theme: page.theme || 'dark', logo: page.logo || '', links: Q.linkList(page.links).map(l => ({ t: l.t, u: l.u, raw: l.u })) });

    // ---------- NFC: كروم على أندرويد بس ----------
    P.nfcSupported = () => typeof root.NDEFReader === 'function' && root.isSecureContext;
    P.writeNfc = async url => {
        const w = new root.NDEFReader();
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
        try { await w.write({ records: [{ recordType: 'url', data: url }] }, { signal: ctl.signal }); }
        finally { clearTimeout(t); }
    };
})(typeof window !== 'undefined' ? window : globalThis);
