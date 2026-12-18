// أرشيف صور الطلبات على جوجل درايف (فكرة خشبة)
// مساحة Firebase المجانية 1 جيجا، وأكتر حاجة بتاكلها ملفات الطباعة (printFiles) وصور التحويل.
// كل ما يتجمع 100 طلب لسه متأرشفوش، لوحة الإدارة بتنسخ صورهم لدرايف بتاع صاحب الشغل
// عن طريق سكريبت Apps Script هو اللي بينشره (tools/drive-archive/Code.gs)، وبتسجل رابط كل ملف في الطلب نفسه.
// المسح من الموقع شغال من الأول (صاحب الشغل وافق 18 ديسمبر) وبيحصل بس بعد ما بصمة الملف اللي على درايف تطابق الأصل. يتقفل من الخانة في اللوحة.
(function (root) {
    const BATCH = 100;
    const CHUNK = 900000; // نفس حجم الحتة في الاستوديوهات
    const FREE_BYTES = 1024 * 1024 * 1024;
    const CFG_KEY = 'fk_archive_cfg';
    const DATA_IMG = /^data:image\/(jpeg|png|webp);base64,/;

    function orderTime(o) { return Number(o && (o.timestamp || (o.statusHistory && o.statusHistory.new) || o.createdAt)) || 0; }

    function printFilesOf(order) {
        const list = Array.isArray(order.printFiles) ? order.printFiles.slice() : (order.printFiles && typeof order.printFiles === 'object' ? Object.values(order.printFiles) : []);
        if (order.printFile) list.unshift(order.printFile);
        const seen = new Set();
        return list.filter(pf => pf && /^[\w-]+$/.test(String(pf.key || '')) && !seen.has(pf.key) && seen.add(pf.key));
    }

    function hasProofImage(o) { return !!(o.paymentProof && typeof o.paymentProof.image === 'string' && DATA_IMG.test(o.paymentProof.image)); }

    // تقدير المساحة اللي الصور واخداها على الموقع (الحتة الأخيرة بتتحسب كاملة، فالرقم أعلى شوية من الحقيقي)
    function estimateBytes(orders) {
        let b = 0;
        (orders || []).forEach(o => {
            if (hasProofImage(o)) b += o.paymentProof.image.length;
            const removed = o.archive && o.archive.removedAt;
            if (!removed) printFilesOf(o).forEach(pf => { b += (Number(pf.chunks) || 1) * CHUNK; });
        });
        return b;
    }

    function pending(orders) {
        return (orders || []).filter(o => o && o.id && !(o.archive && o.archive.done)).sort((a, b) => orderTime(a) - orderTime(b));
    }
    // أول 100 طلب (الأقدم) لما يبقوا 100 أو أكتر، أو كلهم لو force
    function pickBatch(orders, size, force) {
        const p = pending(orders), n = size || BATCH;
        if (p.length >= n) return p.slice(0, n);
        return force ? p : [];
    }
    // الطلبات اللي اتنسخت ولسه صورها على الموقع
    function removable(orders) {
        return (orders || []).filter(o => o && o.archive && o.archive.done && !o.archive.removedAt &&
            ((o.archive.proof && o.archive.proof.id && o.paymentProof) || Object.values(o.archive.print || {}).some(p => p && p.id)));
    }

    function b64ToBytes(b64) {
        if (typeof Buffer !== 'undefined' && typeof window === 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
        const bin = atob(b64), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
    }
    function bytesToB64(bytes) {
        if (typeof Buffer !== 'undefined' && typeof window === 'undefined') return Buffer.from(bytes).toString('base64');
        let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return btoa(s);
    }
    async function sha256(bytes) {
        const h = new Uint8Array(await root.crypto.subtle.digest('SHA-256', bytes));
        return Array.from(h, b => b.toString(16).padStart(2, '0')).join('');
    }
    const safe = s => String(s == null ? '' : s).replace(/[^\w؀-ۿ-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    const pad = n => String(n).padStart(2, '0');
    function batchName(now) {
        const d = new Date(now || Date.now());
        return `دفعة ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}-${pad(d.getMinutes())}`;
    }

    // نسخة من بيانات الطلبات من غير الصور الكبيرة (للاحتياط في نفس فولدر الدفعة)
    function slimOrders(orders) {
        return orders.map(o => {
            const c = JSON.parse(JSON.stringify(o));
            if (c.paymentProof) delete c.paymentProof.image;
            return c;
        });
    }

    // بيرفع ملف ويتأكد إن البصمة والحجم اللي رجعوا من درايف هما هما
    async function saveVerified(post, cfg, folder, name, mime, bytes) {
        const want = await sha256(bytes);
        let last = 'unknown';
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                const r = await post(cfg.url, { action: 'save', secret: cfg.secret, folder, name, mime, b64: bytesToB64(bytes) });
                if (r && r.ok && r.id && r.sha256 === want && Number(r.size) === bytes.length) return { id: String(r.id), url: String(r.url || ''), sha256: want, size: bytes.length };
                last = (r && r.error) || 'mismatch';
                if (last === 'auth') break;
            } catch (e) { last = String((e && e.message) || e); }
        }
        throw new Error(last);
    }

    async function readPrintFile(db, key) {
        const snap = await db.ref('printFiles/' + key).once('value');
        const f = snap.val();
        if (!f || !f.meta || !f.c) return null;
        const parts = Array.isArray(f.c) ? f.c : Object.keys(f.c).sort((a, b) => a - b).map(k => f.c[k]);
        if (parts.length !== Number(f.meta.chunks)) return null;
        return b64ToBytes(parts.join(''));
    }

    // نسخ دفعة: مفيش أي مسح هنا. المسح في removeCopied ومش بيحصل غير لو removeAfter مفعّل
    async function copyBatch({ db, post, cfg, orders, now, onProgress, removeAfter }) {
        const batch = batchName(now);
        const res = { batch, done: 0, failed: [], files: 0, removed: 0 };
        const step = (i, msg) => onProgress && onProgress(i, orders.length, msg);
        for (let i = 0; i < orders.length; i++) {
            const o = orders[i], ref = safe(o.orderRef) || safe(o.id);
            step(i, `بينسخ ${ref}`);
            try {
                const rec = { batch, at: Date.now(), done: true };
                if (hasProofImage(o)) {
                    const m = o.paymentProof.image.match(DATA_IMG);
                    const bytes = b64ToBytes(o.paymentProof.image.slice(m[0].length));
                    const f = await saveVerified(post, cfg, [batch, ref], `${ref}-transfer.${m[1] === 'jpeg' ? 'jpg' : m[1]}`, 'image/' + m[1], bytes);
                    const p = o.paymentProof;
                    rec.proof = Object.assign(f, { amount: Number(p.amount) || null, method: p.method || null, from: p.from || null, rejectedAt: p.rejectedAt || null, at: p.at || null });
                    res.files++;
                }
                const print = {};
                let n = 0;
                for (const pf of printFilesOf(o)) {
                    n++;
                    const bytes = await readPrintFile(db, pf.key);
                    if (!bytes) { print[pf.key] = { missing: true }; continue; }
                    const part = (String(pf.key).match(/-(front|back|design|logo)$/) || [])[1];
                    const f = await saveVerified(post, cfg, [batch, ref], `${ref}-print-${n}${part ? '-' + part : ''}.jpg`, 'image/jpeg', bytes);
                    print[pf.key] = Object.assign(f, { label: pf.label || null, w: pf.w || null, h: pf.h || null });
                    res.files++;
                }
                if (Object.keys(print).length) rec.print = print;
                await db.ref('orders/' + o.id + '/archive').set(rec);
                o.archive = rec;
                res.done++;
            } catch (e) {
                res.failed.push({ id: o.id, ref, error: String((e && e.message) || e) });
            }
        }
        const ok = orders.filter(o => o.archive && o.archive.done);
        if (ok.length) {
            try {
                const json = JSON.stringify({ batch, at: Date.now(), orders: slimOrders(ok) });
                await saveVerified(post, cfg, [batch], 'orders.json', 'application/json', new TextEncoder().encode(json));
            } catch (e) { res.jsonError = String((e && e.message) || e); }
        }
        if (removeAfter) res.removed = await removeCopied({ db, orders: ok });
        step(orders.length, 'خلص');
        return res;
    }

    // مسح الصور من الموقع للطلبات اللي نسختها على درايف اتأكدت بس
    async function removeCopied({ db, orders }) {
        let n = 0;
        for (const o of removable(orders)) {
            const a = o.archive, up = {};
            if (a.proof && a.proof.id && a.proof.sha256 && o.paymentProof) up['orders/' + o.id + '/paymentProof'] = null;
            Object.entries(a.print || {}).forEach(([key, p]) => { if (p && p.id && p.sha256 && /^[\w-]+$/.test(key)) up['printFiles/' + key] = null; });
            if (!Object.keys(up).length) continue;
            up['orders/' + o.id + '/archive/removedAt'] = Date.now();
            await db.ref().update(up);
            n++;
        }
        return n;
    }

    function postJSON(url, body) {
        // text/plain عشان المتصفح ما يبعتش طلب OPTIONS (Apps Script مش بيرد عليه)
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
            .then(r => r.json());
    }
    function validUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(u || '').trim()); }
    function newSecret() {
        const a = new Uint8Array(24); root.crypto.getRandomValues(a);
        return Array.from(a, b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    }
    function loadCfg() { try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); return c && typeof c === 'object' ? c : {}; } catch (e) { return {}; } }
    function saveCfg(c) { localStorage.setItem(CFG_KEY, JSON.stringify(c)); }

    // ===== لوحة الإدارة =====
    function mount(box, { db, getOrders }) {
        let cfg = loadCfg(), busy = false, autoTried = false, msg = '', open = null;
        if (!cfg.secret) { cfg.secret = newSecret(); saveCfg(cfg); }
        const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const mb = b => (b / 1048576).toFixed(0);
        function render() {
            const orders = getOrders() || [];
            const used = estimateBytes(orders), pct = Math.min(100, Math.round(used / FREE_BYTES * 100));
            const pend = pending(orders).length, rem = removable(orders).length, linked = validUrl(cfg.url);
            const isOpen = open == null ? !linked : open;
            box.innerHTML = `<details ${isOpen ? 'open' : ''} style="background:#151515;border:1px solid #333;border-radius:10px;padding:12px;margin-bottom:14px">
                <summary style="cursor:pointer;color:#fff"><i class="fa-brands fa-google-drive"></i> أرشيف صور الطلبات على درايف · الصور على الموقع تقريبًا ${mb(used)} ميجا من 1024 (${pct}%) · ${pend} طلب لسه متنقلش</summary>
                <div style="margin-top:10px;display:grid;gap:8px;font-size:14px;color:#ccc">
                ${linked ? `<div>كل ما يتجمع ${BATCH} طلب، الصفحة دي بتنسخ صورهم (صورة التحويل وملفات الطباعة) لفولدر «فكرة خشبة - أرشيف الطلبات» على درايف بتاعك، ورابط كل ملف بيتسجل في الطلب.</div>
                    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="arcRemove" ${cfg.removeAfter !== false ? 'checked' : ''}> امسح الصور من الموقع بعد ما النسخة على درايف تتأكد</label>
                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                        <button type="button" class="action-btn-order" id="arcRun" ${busy || !pend ? 'disabled' : ''}>${pend >= BATCH ? `انقل أقدم ${BATCH} طلب دلوقتي` : `انقل الـ ${pend} طلب دلوقتي`}</button>
                        ${rem ? `<button type="button" class="action-btn-order" id="arcRemoveNow" ${busy ? 'disabled' : ''}>امسح من الموقع صور ${rem} طلب اتنسخوا</button>` : ''}
                        <button type="button" class="action-btn-order" id="arcSetup">إعدادات الربط</button>
                    </div>` : ''}
                <div id="arcSetupBox" style="display:${linked ? 'none' : 'grid'};gap:8px">
                    <div>اربط درايف مرة واحدة: افتح ملف الخطوات «tools/drive-archive/README.md»، وحط الكلمة السرية دي في السكريبت:</div>
                    <div style="display:flex;gap:6px"><input id="arcSecret" readonly value="${esc(cfg.secret)}" style="flex:1;direction:ltr"><button type="button" class="action-btn-order" id="arcCopy">نسخ</button></div>
                    <input id="arcUrl" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(cfg.url || '')}" style="direction:ltr">
                    <button type="button" class="action-btn-order" id="arcTest" ${busy ? 'disabled' : ''}>احفظ وجرّب الربط</button>
                </div>
                <div id="arcMsg" style="color:var(--gold, #d4af37)">${esc(msg)}</div>
                </div></details>`;
            const $ = id => box.querySelector('#' + id);
            box.querySelector('details').ontoggle = e => { open = e.target.open; };
            if ($('arcRemove')) $('arcRemove').onchange = e => { cfg.removeAfter = e.target.checked; saveCfg(cfg); };
            if ($('arcSetup')) $('arcSetup').onclick = () => { const b = $('arcSetupBox'); b.style.display = b.style.display === 'none' ? 'grid' : 'none'; };
            $('arcCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(cfg.secret); $('arcCopy').textContent = 'اتنسخت'; };
            $('arcTest').onclick = async () => {
                const url = $('arcUrl').value.trim();
                if (!validUrl(url)) { setMsg('الرابط لازم يبقى رابط الـ Web app اللي آخره ‎/exec'); return; }
                busy = true; setMsg('بيجرّب الربط…');
                try {
                    const r = await postJSON(url, { action: 'ping', secret: cfg.secret });
                    if (r && r.ok) { cfg.url = url; saveCfg(cfg); setMsg('اتربط درايف تمام ✓'); }
                    else setMsg(r && r.error === 'auth' ? 'السكريبت رد بس الكلمة السرية مش مطابقة. اتأكد إنك حاططها في Script properties باسم SECRET.' : 'السكريبت ما ردش صح. راجع خطوات النشر.');
                } catch (e) { setMsg('مقدرتش أوصل للسكريبت. اتأكد إن Who has access = Anyone.'); }
                busy = false; render(); refresh();
            };
            if ($('arcRun')) $('arcRun').onclick = () => run(true);
            if ($('arcRemoveNow')) $('arcRemoveNow').onclick = async () => {
                if (!confirm(`هيتمسح من الموقع صور ${rem} طلب اتأكدنا إن نسختهم على درايف سليمة، والروابط هتفضل في الطلبات. تكمل؟`)) return;
                busy = true; setMsg('بيمسح…');
                try { const n = await removeCopied({ db, orders: getOrders() }); setMsg(`اتمسح من الموقع صور ${n} طلب ✓`); } catch (e) { setMsg('حصلت مشكلة في المسح، محدش اتمسح غلط. جرّب تاني.'); }
                busy = false; render();
            };
        }
        function setMsg(t) { msg = t; const el = box.querySelector('#arcMsg'); if (el) el.textContent = t; }
        async function run(force) {
            if (busy || !validUrl(cfg.url)) return;
            const list = pickBatch(getOrders(), BATCH, force);
            if (!list.length) return;
            busy = true; render();
            try {
                const r = await copyBatch({ db, post: postJSON, cfg, orders: list, onProgress: (i, n, t) => setMsg(`${i}/${n} · ${t}`), removeAfter: cfg.removeAfter !== false });
                setMsg(`اتنسخ ${r.done} طلب (${r.files} ملف) في «${r.batch}»` + (r.removed ? ` واتمسح من الموقع صور ${r.removed} طلب` : '') + (r.failed.length ? ` · ${r.failed.length} طلب ما اتنسخش وهيتجرّب تاني: ${r.failed.map(f => f.ref).slice(0, 5).join('، ')}` : ''));
            } catch (e) { setMsg('حصلت مشكلة: ' + ((e && e.message) || e)); }
            busy = false; render();
        }
        // أول ما الطلبات تتحمّل: لو فيه 100 أو أكتر، النسخ بيبدأ لوحده مرة واحدة
        function refresh() {
            if (!busy && !box.contains(document.activeElement)) render();
            if (!autoTried && !busy && validUrl(cfg.url) && (getOrders() || []).length && pickBatch(getOrders()).length) { autoTried = true; run(false); }
        }
        render();
        return { refresh };
    }

    const api = { BATCH, estimateBytes, pending, pickBatch, removable, printFilesOf, copyBatch, removeCopied, batchName, validUrl, sha256, b64ToBytes, bytesToB64, mount };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.FK_ARCHIVE = api;
})(typeof window !== 'undefined' ? window : globalThis);
