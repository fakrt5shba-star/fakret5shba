// فكرة خشبة — «حوّلت العربون؟ ارفع صورة التحويل» جوه أي فورم طلب
// العميل بيرفع صورة التحويل ويكتب المبلغ، الطلب بيتسجل على طول ويظهر له «قيد المراجعة»
// لحد ما صاحب الشغل يشوف الفلوس بنفسه في المحفظة ويأكدها من الأبلكيشن (/m). مفيش تأكيد تلقائي أبدًا.
//
// الجزء ده بيركب نفسه لوحده قبل مكان رسالة الفورم في:
//   الاستوديوهات (#orderMsg) · سلة المشتريات خطوة المراجعة (#submitMsg) · صفحة لينك الطلب (#oMsg)
// و FK.submitOrder (store.js) بياخد الصورة من هنا بـ FK.PayProof.take() ويحطها في orders/<id>/paymentProof
// (اللي بيقراها صاحب الشغل بس) ويكتب بلاغ التحويل في tracking/<ref>/depositClaim (من غير الصورة).
(function (root) {
    const P = {};
    // ---------- حسابات بسيطة (متجربة في tools/tests/payproof.test.js) ----------
    // مقاس الصورة بعد التصغير: أطول ضلع maxSide بالكتير
    P.fitSize = (w, h, maxSide) => {
        w = Number(w) || 0; h = Number(h) || 0;
        if (!w || !h) return { w: 0, h: 0 };
        const k = Math.min(1, maxSide / Math.max(w, h));
        return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
    };
    // تجارب الضغط بالترتيب لحد ما الصورة تبقى أصغر من الحد (الكلام في السكرين لازم يفضل مقروء)
    P.ATTEMPTS = [[1600, 0.72], [1600, 0.6], [1400, 0.55], [1200, 0.55], [1000, 0.5], [800, 0.5]];
    P.MAX_CHARS = 250000; // نفس حد الصور في ورقة الطلب (orders.js imgOk = 260000)
    // المبلغ اللي العميل كتبه (يقبل أرقام عربي وفواصل)
    P.parseAmount = raw => {
        const s = String(raw == null ? '' : raw).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,\s]/g, '').replace('٫', '.');
        const n = parseFloat(s);
        return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
    };
    // البيانات اللي بتتسجل مع الطلب
    P.buildProof = ({ image, w, h, amount, method, from }, now = Date.now()) => ({
        image, w: Number(w) || 0, h: Number(h) || 0,
        amount: P.parseAmount(amount), method: String(method || '').slice(0, 30), from: String(from || '').trim().slice(0, 60),
        at: now
    });

    if (typeof module !== 'undefined' && module.exports) { module.exports = P; return; }
    const FK = root.FK = root.FK || {};
    FK.PayProof = P;
    const doc = root.document;
    const O = () => root.FK_ORDERS;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const MSG_IDS = ['orderMsg', 'submitMsg', 'oMsg'];
    let seq = 0;

    // ---------- الشكل ----------
    function addStyle() {
        if (doc.getElementById('ppStyle')) return;
        const st = doc.createElement('style');
        st.id = 'ppStyle';
        st.textContent = `
.pp { border: 1px dashed var(--t-line-2, var(--line, #d9cfb8)); border-radius: var(--r-sm, 10px); padding: 12px 14px; background: var(--t-card-2, var(--card-2, transparent)); display: grid; gap: 10px; }
.pp.is-on { border-style: solid; }
.pp-toggle { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; font-weight: 800; line-height: 1.5; }
.pp-toggle input { width: 20px; height: 20px; margin-top: 3px; flex: none; accent-color: var(--t-gold, var(--gold, #c9a227)); }
.pp-toggle small { display: block; font-weight: 500; color: var(--t-text-2, var(--muted, #6b6457)); }
.pp-body { display: grid; gap: 10px; }
.pp-body[hidden] { display: none; }
.pp-methods { display: grid; gap: 6px; }
.pp-method { display: flex; align-items: center; gap: 8px; justify-content: space-between; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--t-line, var(--line, #e5dcc8)); }
.pp-method code { direction: ltr; font-weight: 800; letter-spacing: .5px; font-size: 1rem; background: none; }
.pp-file { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pp-file .btn { cursor: pointer; }
.pp-thumb { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; border: 1px solid var(--t-line-2, var(--line, #d9cfb8)); }
.pp-thumb[hidden] { display: none; }
.pp .field-error { display: none; }
.pp .has-error .field-error { display: block; }
.pp-review { display: grid; gap: 8px; justify-items: center; margin: 10px 0; }
.pp-pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; background: var(--gold-soft, rgba(212,175,55,.16)); color: var(--t-gold-text, #7A5F0E); font-weight: 800; }
`;
        doc.head.appendChild(st);
    }
    function methodsHTML() {
        const ms = O() ? O().depositMethods() : [];
        if (!ms.length) return '<p class="small">ابعتلنا على واتساب وهنقولك تحوّل على أي رقم.</p>';
        return `<div class="pp-methods">${ms.map((m, i) => `<div class="pp-method"><span>${esc(m.label)}</span><code>${esc(m.value)}</code><button class="btn btn-outline btn-sm" type="button" data-pp-copy="${i}">نسخ</button></div>`).join('')}</div>`;
    }
    function widgetHTML(n, hint) {
        const pct = O() ? O().depositPercent() : 0;
        const ms = O() ? O().depositMethods() : [];
        return `
            <label class="pp-toggle"><input type="checkbox" class="pp-on"><span>حوّلت العربون؟ ارفع صورة التحويل <small>اختياري — طلبك يتسجل على طول ويفضل «قيد المراجعة» لحد ما نتأكد إن الفلوس وصلت.</small></span></label>
            <div class="pp-body" hidden>
                <p class="small">العربون ${pct ? `${pct}% من سعر الطلب` : 'بنتفق عليه'}${hint ? ` (حوالي ${esc(O().money(hint))})` : ''}. حوّله على أي رقم من دول:</p>
                ${methodsHTML()}
                <div class="field"><label for="ppAmount${n}">المبلغ اللي حوّلته (ج.م)</label><input id="ppAmount${n}" class="pp-amount" inputmode="decimal" placeholder="مثال: 1400" value="${hint ? esc(hint) : ''}"><span class="field-error">اكتب المبلغ اللي حوّلته</span></div>
                ${ms.length > 1 ? `<div class="field"><label for="ppMethod${n}">حوّلت على</label><select id="ppMethod${n}" class="pp-method-sel">${ms.map(m => `<option>${esc(m.label)}</option>`).join('')}</select></div>` : ''}
                <div class="field"><label for="ppFrom${n}">حوّلت من رقم / حساب <span class="muted">(اختياري)</span></label><input id="ppFrom${n}" class="pp-from" maxlength="60" dir="auto" placeholder="الرقم أو اسم الحساب اللي حوّلت منه"></div>
                <div class="field pp-file-field"><label>صورة التحويل (سكرين شوت)</label>
                    <div class="pp-file"><label class="btn btn-outline btn-sm"><i class="fa-solid fa-image"></i> <span class="pp-file-label">اختار الصورة</span><input type="file" accept="image/*" class="pp-input" hidden></label><img class="pp-thumb" alt="صورة التحويل" hidden></div>
                    <span class="field-error pp-file-err">ارفع صورة التحويل</span>
                </div>
                <p class="small muted">بنراجع بنفسنا إن المبلغ وصل المحفظة. الصورة بتوصلنا إحنا بس.</p>
            </div>`;
    }

    // ---------- تصغير الصورة ----------
    function loadImage(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
            img.src = url;
        });
    }
    async function compress(file) {
        const img = await loadImage(file);
        const cv = doc.createElement('canvas'), ctx = cv.getContext('2d');
        let out = null;
        for (const [side, q] of P.ATTEMPTS) {
            const s = P.fitSize(img.naturalWidth, img.naturalHeight, side);
            cv.width = s.w; cv.height = s.h;
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, s.w, s.h);
            ctx.drawImage(img, 0, 0, s.w, s.h);
            out = { image: cv.toDataURL('image/jpeg', q), w: s.w, h: s.h };
            if (out.image.length <= P.MAX_CHARS) return out;
        }
        if (out && out.image.length <= P.MAX_CHARS) return out;
        throw new Error('too-big');
    }

    // ---------- تركيب الجزء في الفورم ----------
    function mount(msgEl) {
        if (!msgEl || !msgEl.parentNode) return;
        const prev = msgEl.previousElementSibling;
        if (prev && prev.classList && prev.classList.contains('pp')) return;
        addStyle();
        const n = ++seq;
        const box = doc.createElement('div');
        box.className = 'pp' + (msgEl.classList.contains('span-2') || msgEl.id === 'oMsg' ? ' span-2' : '');
        box.dataset.pp = String(n);
        box.innerHTML = widgetHTML(n, P.hint || 0);
        box._pp = { file: null, busy: null };
        msgEl.parentNode.insertBefore(box, msgEl);
        const q = s => box.querySelector(s);
        q('.pp-on').addEventListener('change', e => {
            q('.pp-body').hidden = !e.target.checked;
            box.classList.toggle('is-on', e.target.checked);
            if (!e.target.checked) box.querySelectorAll('.has-error').forEach(f => f.classList.remove('has-error'));
        });
        box.querySelectorAll('[data-pp-copy]').forEach(b => b.addEventListener('click', async () => {
            const m = O().depositMethods()[+b.dataset.ppCopy];
            try { await navigator.clipboard.writeText(m.value); FK.toast && FK.toast('اتنسخ'); } catch (e) { root.prompt('انسخ:', m.value); }
        }));
        q('.pp-input').addEventListener('change', e => {
            const f = e.target.files && e.target.files[0];
            const err = q('.pp-file-err'), field = q('.pp-file-field');
            box._pp.file = null;
            if (!f) return;
            field.classList.remove('has-error');
            q('.pp-file-label').textContent = 'بنجهّز الصورة…';
            box._pp.busy = compress(f).then(r => {
                box._pp.file = r;
                const t = q('.pp-thumb'); t.src = r.image; t.hidden = false;
                q('.pp-file-label').textContent = 'غيّر الصورة';
            }).catch(() => {
                q('.pp-thumb').hidden = true;
                q('.pp-file-label').textContent = 'اختار الصورة';
                err.textContent = 'الصورة دي مش راضية تفتح. جرّب سكرين شوت عادي (صورة).';
                field.classList.add('has-error');
            }).finally(() => { box._pp.busy = null; });
        });
    }
    function scan() {
        MSG_IDS.forEach(id => { const el = doc.getElementById(id); if (el) mount(el); });
    }

    // أول ما العميل يكتب المبلغ، رسالة الخطأ تختفي
    doc.addEventListener('input', e => {
        const t = e.target;
        if (t && t.classList && t.classList.contains('pp-amount') && P.parseAmount(t.value) > 0) t.closest('.field').classList.remove('has-error');
    });
    // ---------- التحقق قبل الإرسال (قبل كود الصفحة نفسها) ----------
    function check(box) {
        const q = s => box.querySelector(s);
        if (!q('.pp-on').checked) return true;
        const amountOk = P.parseAmount(q('.pp-amount').value) > 0;
        q('.pp-amount').closest('.field').classList.toggle('has-error', !amountOk);
        const fileOk = !!box._pp.file;
        if (!fileOk && !box._pp.busy) { q('.pp-file-err').textContent = 'ارفع صورة التحويل'; q('.pp-file-field').classList.add('has-error'); }
        if (box._pp.busy) { q('.pp-file-err').textContent = 'استنى ثانية لحد ما الصورة تجهز'; q('.pp-file-field').classList.add('has-error'); }
        if (!amountOk || !fileOk) {
            const first = box.querySelector('.has-error input, .has-error .btn');
            if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return false;
        }
        return true;
    }
    function guard(e, scope) {
        const box = scope && scope.querySelector('.pp');
        if (!box) return;
        if (!check(box)) { e.preventDefault(); e.stopImmediatePropagation(); P.active = null; return; }
        P.active = box;
    }
    // البيانات اللي هتتسجل مع الطلب (مرة واحدة لكل ضغطة إرسال)
    P.take = () => {
        const box = P.active; P.active = null;
        if (!box || !box.isConnected || !box.querySelector('.pp-on').checked || !box._pp.file) return null;
        const sel = box.querySelector('.pp-method-sel'), ms = O() ? O().depositMethods() : [];
        return P.buildProof(Object.assign({}, box._pp.file, {
            amount: box.querySelector('.pp-amount').value,
            method: sel ? sel.value : (ms[0] ? ms[0].label : ''),
            from: box.querySelector('.pp-from').value
        }));
    };
    // بعد ما الطلب يتسجل: «قيد المراجعة» في شاشة النجاح اللي الصفحة بترسمها
    P.markSuccess = ref => {
        const o = O(), html = `<div class="pp-review"><span class="pp-pill"><i class="fa-solid ${o.PAY_REVIEW.icon}"></i> ${esc(o.PAY_REVIEW.label)}</span><p class="small">${esc(o.PAY_REVIEW.customer)} تقدر تتابع الحالة من «تابع طلبك».</p></div>`;
        const apply = () => {
            let done = false;
            doc.querySelectorAll('.success-box').forEach(b => {
                if (b.querySelector('.pp-review')) { done = true; return; }
                const r = b.querySelector('.ref');
                if (!r || (ref && r.textContent.trim() !== ref)) return;
                r.insertAdjacentHTML('afterend', html);
                done = true;
            });
            return done;
        };
        if (apply()) return;
        const mo = new MutationObserver(() => { if (apply()) mo.disconnect(); });
        mo.observe(doc.body, { childList: true, subtree: true });
        setTimeout(() => mo.disconnect(), 20000);
    };

    function start() {
        doc.addEventListener('submit', e => guard(e, e.target), true);
        doc.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('#placeOrder');
            if (b) guard(e, b.closest('.drawer, aside, [role="dialog"]') || doc);
        }, true);
        scan();
        new MutationObserver(scan).observe(doc.body, { childList: true, subtree: true });
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : globalThis);
