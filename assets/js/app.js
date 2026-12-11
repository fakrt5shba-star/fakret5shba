// أبلكيشن طلبات فكرة خشبة (/m) — بيتثبت على الموبايل زي أي أبلكيشن
// صاحب الشغل: كل الطلبات بالأسعار، تأكيد العربون، الفريق، المهام
// الشباب: طلبات الورشة بس (work/) من غير أي أسعار، وتغيير الحالة، ومهامهم
// الحماية الحقيقية في قواعد قاعدة البيانات (database.rules.json): الشباب ميقدروش يقروا orders/ ولا الفلوس أصلًا
(function () {
    'use strict';
    const CFG = window.FK_CONFIG, O = window.FK_ORDERS, AC = window.FK_AUTH_CHECK;
    if (!firebase.apps.length) firebase.initializeApp(CFG.firebase);
    const auth = firebase.auth(), db = firebase.database();
    window.FK_APP_STARTED = true;

    const $ = s => document.querySelector(s);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = O.money;
    const OWNER_NAME = 'صاحب الشغل';
    const S = { role: null, uid: null, me: null, orders: {}, work: {}, tasks: {}, team: {}, tracking: {}, tab: null, filter: null, q: '', taskFilter: 'todo', taskWho: 'all', open: null, editing: false, known: null, loaded: false };

    // ---------- أدوات صغيرة ----------
    const toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms); };
    const ago = ts => {
        if (!ts) return '';
        const m = Math.round((Date.now() - ts) / 60000);
        if (m < 1) return 'دلوقتي'; if (m < 60) return `من ${m} دقيقة`;
        const h = Math.round(m / 60); if (h < 24) return `من ${h} ساعة`;
        const d = Math.round(h / 24); return d < 30 ? `من ${d} يوم` : new Date(ts).toLocaleDateString('ar-EG');
    };
    const fmtDate = ts => ts ? new Date(ts).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
    const copy = async text => {
        try { await navigator.clipboard.writeText(text); }
        catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) { } ta.remove(); }
        toast('اتنسخ ✔');
    };
    const share = async (title, text) => {
        if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        copy(text);
    };
    // الشباب مش محتاجين يعرفوا حاجة عن الفلوس: "العربون اتدفع" بتظهرلهم "جديد — يبدأ"
    const statusPill = st => `<span class="pill ${esc(st)}">${esc(!isOwner() && st === 'deposit_paid' ? 'جديد — يبدأ' : O.statusById(st).label)}</span>`;
    const entries = obj => Object.entries(obj || {}).filter(([, v]) => v && typeof v === 'object');
    const orderTime = (id, o) => Number(o.timestamp) || Number(id) || 0;
    const isOwner = () => S.role === 'owner';

    // ---------- الدخول ----------
    const show = id => ['#boot', '#login', '#main'].forEach(s => { $(s).hidden = s !== id; });
    $('#loginForm').addEventListener('submit', async e => {
        e.preventDefault();
        const user = $('#lUser').value.trim().toLowerCase(), pass = $('#lPass').value;
        const email = user.includes('@') ? user : user + '@fakret5shba.com';
        $('#lBtn').disabled = true; $('#lMsg').hidden = true;
        try { await auth.signInWithEmailAndPassword(email, pass); }
        catch (err) {
            const code = (err && err.code) || '';
            $('#lMsg').textContent = code === 'auth/too-many-requests' ? 'محاولات كتير غلط. استنى شوية وجرب تاني.'
                : code === 'auth/network-request-failed' ? 'مفيش إنترنت. اتأكد من النت وجرب تاني.' : 'اسم المستخدم أو كلمة المرور غلط.';
            $('#lMsg').hidden = false;
        }
        $('#lBtn').disabled = false;
    });
    // صاحب الشغل بيدخل لوحة الإدارة بجوجل — نفس الحساب يدخل الأبلكيشن
    $('#gBtn').addEventListener('click', async () => {
        const provider = new firebase.auth.GoogleAuthProvider();
        $('#lMsg').hidden = true; $('#gBtn').disabled = true;
        try { await auth.signInWithPopup(provider); }
        catch (err) {
            const code = (err && err.code) || '';
            if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') { auth.signInWithRedirect(provider); return; }
            if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
                $('#lMsg').textContent = code === 'auth/network-request-failed' ? 'مفيش إنترنت. اتأكد من النت وجرب تاني.'
                    : code === 'auth/unauthorized-domain' ? 'افتح الأبلكيشن من www.fakret5shba.com/m' : 'الدخول بجوجل مانفعش. جرّب تاني أو ادخل باسم المستخدم.';
                $('#lMsg').hidden = false;
            }
        }
        $('#gBtn').disabled = false;
    });
    $('#logout').addEventListener('click',() => { if (confirm('تخرج من الحساب؟')) auth.signOut().then(() => location.reload()); });

    setTimeout(() => { if (!$('#boot').hidden) show('#login'); }, 9000);
    auth.onAuthStateChanged(async user => {
        if (!user) {
            show('#login');
            AC.canPersist().then(ok => { if (!ok) { $('#persistWarn').textContent = AC.MESSAGE; $('#persistWarn').hidden = false; } });
            return;
        }
        S.uid = user.uid;
        const role = await detectRole(user);
        if (!role) {
            show('#login'); $('#lMsg').textContent = 'الحساب ده مش مفعّل. كلم صاحب الشغل.'; $('#lMsg').hidden = false;
            auth.signOut(); return;
        }
        S.role = role.role; S.me = role.me;
        S.tab = isOwner() ? 'orders' : 'work';
        S.filter = isOwner() ? 'waiting' : 'active';
        $('#who').textContent = S.me.name;
        show('#main'); renderTabs(); render(); startListeners();
        setTimeout(() => AC.sessionSaved(CFG.firebase.apiKey).then(ok => { if (!ok) toast('المتصفح ده مش بيحفظ الدخول — هتحتاج الباسورد كل مرة.', 6000); }), 2000);
    });
    // صاحب الشغل = يقدر يقرا الطلبات · الشباب = عندهم team/<uid> مفعّل
    async function detectRole(user) {
        try { await db.ref('orders').limitToLast(1).once('value'); return { role: 'owner', me: { name: OWNER_NAME } }; } catch (e) { }
        try {
            const t = (await db.ref('team/' + user.uid).once('value')).val();
            if (t && t.active === true) return { role: 'team', me: { name: t.name || t.username || 'فريق' } };
        } catch (e) { }
        return null;
    }

    // ---------- البيانات ----------
    function startListeners() {
        const onErr = () => { };
        const rerender = () => { S.loaded = true; render(); refreshSheet(); };
        if (isOwner()) {
            db.ref('orders').on('value', snap => {
                const next = snap.val() || {};
                if (S.known) Object.keys(next).filter(k => !S.known.has(k)).forEach(k => { toast(`🛎 طلب جديد ${next[k].orderRef || ''}`, 5000); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { } });
                S.known = new Set(Object.keys(next)); S.orders = next; rerender(); openDeepLink();
            }, onErr);
            db.ref('tracking').on('value', snap => { S.tracking = snap.val() || {}; rerender(); }, onErr);
            db.ref('team').on('value', snap => { S.team = snap.val() || {}; rerender(); }, onErr);
        }
        db.ref('work').on('value', snap => { S.work = snap.val() || {}; rerender(); if (!isOwner()) openDeepLink(); }, onErr);
        db.ref('tasks').on('value', snap => { S.tasks = snap.val() || {}; rerender(); }, onErr);
    }
    let deepDone = false;
    function openDeepLink() {
        if (deepDone) return;
        const id = new URLSearchParams(location.search).get('o'); if (!id) { deepDone = true; return; }
        if (isOwner() && S.orders[id]) { deepDone = true; openSheet({ kind: 'order', id }); }
        else if (!isOwner() && S.work[id]) { deepDone = true; openSheet({ kind: 'work', id }); }
    }

    // ---------- التبويبات ----------
    function tabsFor() {
        return isOwner()
            ? [{ id: 'orders', icon: '🧾', label: 'الطلبات' }, { id: 'tasks', icon: '✅', label: 'المهام' }, { id: 'team', icon: '👥', label: 'الفريق' }]
            : [{ id: 'work', icon: '🛠', label: 'الشغل' }, { id: 'tasks', icon: '✅', label: 'مهامي' }];
    }
    function renderTabs() {
        const waiting = isOwner() ? entries(S.orders).filter(([, o]) => O.orderStatus(o) === 'new').length : 0;
        const myTasks = entries(S.tasks).filter(([, t]) => t.assignee === S.uid && t.status !== 'done').length;
        $('#tabs').innerHTML = tabsFor().map(t => {
            const n = t.id === 'orders' ? waiting : t.id === 'tasks' ? myTasks : 0;
            return `<button type="button" data-tab="${t.id}" class="${S.tab === t.id ? 'on' : ''}"><b>${t.icon}</b>${t.label}${n ? `<span class="badge">${n}</span>` : ''}</button>`;
        }).join('');
    }
    $('#tabs').addEventListener('click', e => {
        const b = e.target.closest('[data-tab]'); if (!b) return;
        S.tab = b.dataset.tab; S.filter = S.tab === 'orders' ? 'waiting' : 'active'; S.q = '';
        renderTabs(); render(); window.scrollTo(0, 0);
    });

    function render() {
        if (!S.role) return;
        renderTabs();
        const t = tabsFor().find(x => x.id === S.tab) || tabsFor()[0];
        $('#title').textContent = t.label;
        const v = $('#view');
        if (S.tab === 'orders') v.innerHTML = ordersView();
        else if (S.tab === 'work') v.innerHTML = workView();
        else if (S.tab === 'tasks') v.innerHTML = tasksView();
        else if (S.tab === 'team') v.innerHTML = teamView();
        const q = $('#q'); if (q) { q.value = S.q; }
    }

    // ---------- الطلبات (صاحب الشغل) ----------
    const ORDER_FILTERS = [
        { id: 'waiting', label: 'مستني العربون', st: ['new', 'confirmed'] },
        { id: 'workshop', label: 'في الورشة', st: ['deposit_paid', 'in_production', 'ready'] },
        { id: 'shipped', label: 'اتشحن', st: ['shipped'] },
        { id: 'closed', label: 'خلصان / ملغي', st: ['delivered', 'canceled'] },
        { id: 'all', label: 'الكل', st: null }
    ];
    const matchesQ = (o) => {
        if (!S.q) return true;
        const q = S.q.toLowerCase();
        return [o.orderRef, o.customerName, o.name, o.customerPhone, o.phone, o.governorate].some(x => String(x || '').toLowerCase().includes(q));
    };
    const claimFor = o => { const t = O.isRef(o.orderRef) && S.tracking[o.orderRef]; return t && t.depositClaim ? t.depositClaim : null; };
    function ordersView() {
        const all = entries(S.orders).sort((a, b) => orderTime(b[0], b[1]) - orderTime(a[0], a[1]));
        const chips = ORDER_FILTERS.map(f => {
            const n = f.st ? all.filter(([, o]) => f.st.includes(O.orderStatus(o))).length : all.length;
            return `<button type="button" class="chip ${S.filter === f.id ? 'on' : ''}" data-filter="${f.id}">${f.label}<i>${n}</i></button>`;
        }).join('');
        const f = ORDER_FILTERS.find(x => x.id === S.filter) || ORDER_FILTERS[0];
        const list = all.filter(([, o]) => (!f.st || f.st.includes(O.orderStatus(o))) && matchesQ(o));
        const help = S.filter === 'waiting' ? '<div class="note small">الطلب مش بيدخل الورشة غير لما تأكد إن العربون وصل. اتأكد من الفلوس في تطبيق فودافون كاش أو إنستاباي بتاعك، مش من صورة العميل.</div>' : '';
        return `<div class="chips">${chips}</div>
            <input class="input" id="q" type="search" placeholder="دوّر بالاسم أو الموبايل أو رقم الطلب" autocomplete="off">
            ${help}
            ${S.loaded ? (list.length ? list.slice(0, 200).map(([id, o]) => orderCard(id, o)).join('') : '<div class="empty">مفيش طلبات هنا</div>') : '<div class="empty">جاري التحميل…</div>'}
            <button class="btn btn-gold fab" type="button" data-act="new-link">🔗 لينك طلب</button>`;
    }
    function orderCard(id, o) {
        const sh = O.orderSheet(o), st = sh.status, claim = claimFor(o), m = sh.money;
        const items = sh.items.map(i => esc(i.name) + (i.qty > 1 ? ` × ${i.qty}` : '')).join('، ');
        return `<div class="card" data-open-order="${esc(id)}">
            <div class="row"><span class="ref">${esc(sh.ref || '—')}</span><span class="muted small grow">${esc(ago(orderTime(id, o)))}</span>${claim && O.statusIndex(st) < O.statusIndex('deposit_paid') ? '<span class="pill claim">قال إنه حوّل</span>' : ''}${statusPill(st)}</div>
            <div class="name">${esc(sh.name || 'بدون اسم')}${sh.vip ? ' ⚡' : ''}</div>
            <div class="muted small">${esc(sh.governorate)}${S.work[id] && S.work[id].assigneeName ? ` · مع ${esc(S.work[id].assigneeName)}` : ''}</div>
            <div class="small">${items}</div>
            <div class="row small"><span class="money">${sh.priced ? money(m.items) : 'السعر لسه'}</span>${sh.priced && sh.deposit ? `<span class="muted">· العربون ${money(sh.deposit)}</span>` : ''}${m.paid ? `<span class="muted">· اندفع ${money(m.paid)}</span>` : ''}</div>
        </div>`;
    }

    // ---------- الورشة (الشباب) ----------
    const WORK_FILTERS = [
        { id: 'active', label: 'شغال', st: ['deposit_paid', 'in_production', 'ready'] },
        { id: 'mine', label: 'معايا', st: ['deposit_paid', 'in_production', 'ready'], mine: true },
        { id: 'shipped', label: 'اتشحن', st: ['shipped'] }
    ];
    function workView() {
        const all = entries(S.work).sort((a, b) => (b[1].activatedAt || 0) - (a[1].activatedAt || 0));
        const chips = WORK_FILTERS.map(f => {
            const n = all.filter(([, w]) => f.st.includes(w.status) && (!f.mine || w.assignee === S.uid)).length;
            return `<button type="button" class="chip ${S.filter === f.id ? 'on' : ''}" data-filter="${f.id}">${f.label}<i>${n}</i></button>`;
        }).join('');
        const f = WORK_FILTERS.find(x => x.id === S.filter) || WORK_FILTERS[0];
        const list = all.filter(([, w]) => f.st.includes(w.status) && (!f.mine || w.assignee === S.uid) && matchesQ({ orderRef: w.ref, name: w.name, phone: w.phone, governorate: w.governorate }));
        return `<div class="chips">${chips}</div>
            <input class="input" id="q" type="search" placeholder="دوّر بالاسم أو رقم الطلب" autocomplete="off">
            ${S.loaded ? (list.length ? list.map(([id, w]) => workCard(id, w)).join('') : '<div class="empty">مفيش شغل هنا</div>') : '<div class="empty">جاري التحميل…</div>'}`;
    }
    function workCard(id, w) {
        const items = (w.items || []).map(i => esc(i.name) + (i.qty > 1 ? ` × ${i.qty}` : '')).join('، ');
        return `<div class="card" data-open-work="${esc(id)}">
            <div class="row"><span class="ref">${esc(w.ref || '—')}</span><span class="muted small grow">${esc(ago(w.activatedAt))}</span>${statusPill(w.status)}</div>
            <div class="name">${esc(w.name)}${w.vip ? ' ⚡ مستعجل' : ''}</div>
            <div class="small">${items}</div>
            <div class="muted small">${esc(w.governorate)}${w.assigneeName ? ` · مع ${esc(w.assigneeName)}` : ''}</div>
        </div>`;
    }

    // ---------- شاشة الطلب ----------
    function openSheet(open) {
        S.open = open; S.editing = false;
        $('#sheet').hidden = false; document.body.style.overflow = 'hidden';
        try { history.pushState({ sheet: 1 }, ''); } catch (e) { }
        renderSheet(); $('#sheet').scrollTop = 0;
    }
    function closeSheet() { S.open = null; S.editing = false; $('#sheet').hidden = true; document.body.style.overflow = ''; $('#sheet').innerHTML = ''; }
    window.addEventListener('popstate', () => { if (S.open) closeSheet(); });
    const back = () => { if (history.state && history.state.sheet) history.back(); else closeSheet(); };
    function refreshSheet() {
        if (!S.open || S.editing) return;
        if ($('#sheet').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
        const y = $('#sheet').scrollTop; renderSheet(); $('#sheet').scrollTop = y;
    }
    function renderSheet() {
        const o = S.open; if (!o) return;
        let html = '';
        if (o.kind === 'order') html = orderSheetHTML(o.id);
        else if (o.kind === 'work') html = workSheetHTML(o.id);
        else if (o.kind === 'task-new') html = taskFormHTML(o);
        else if (o.kind === 'member-new') html = memberFormHTML();
        else if (o.kind === 'link-new') html = linkFormHTML();
        else if (o.kind === 'link-done') html = linkDoneHTML(o);
        $('#sheet').innerHTML = html || '<div class="center"><div>الطلب ده مش موجود<br><button class="btn" data-act="close">رجوع</button></div></div>';
    }
    const sheetTop = title => `<header class="top"><button class="x" type="button" data-act="close" aria-label="رجوع">→</button><h1>${title}</h1><span></span></header>`;
    const customerBox = (sh, phone) => `<div class="box">
        <h3>العميل</h3>
        <div class="name">${esc(sh.name)}${sh.vip ? ' ⚡ VIP مستعجل' : ''}</div>
        <dl class="kv"><dt>الموبايل</dt><dd dir="ltr" style="text-align:right">${esc(phone)}</dd><dt>المحافظة</dt><dd>${esc(sh.governorate)}</dd><dt>العنوان</dt><dd>${esc(sh.address || '—')}</dd></dl>
        <div class="grid2"><a class="btn btn-sm" href="tel:${esc(phone)}">📞 اتصال</a><a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(O.waPhone(phone))}">💬 واتساب</a></div>
    </div>`;
    const itemsBox = sh => `<div class="box"><h3>الطلب</h3>${sh.items.map(i => `<div class="item"><b>${esc(i.name)}${i.qty > 1 ? ` × ${i.qty}` : ''}</b>${(i.details || []).map(d => `<small>${esc(d)}</small>`).join('')}</div>`).join('')}
        ${sh.notes ? `<div class="note small">📝 ${esc(sh.notes)}</div>` : ''}</div>`;
    const docButtons = kind => `<div class="actions">
        <button class="btn" type="button" data-act="print">🖨 طباعة / PDF</button>
        <button class="btn" type="button" data-act="share">📤 ابعته للشباب</button>
        <button class="btn" type="button" data-act="bosta">📦 نسخ لبوسطة</button>
        <a class="btn" target="_blank" rel="noopener" href="https://business.bosta.co/">🚚 افتح بوسطة</a>
        ${kind === 'order' ? '<label class="check full"><input type="checkbox" id="printPrices"> اطبع الأسعار في الورقة</label>' : ''}
    </div>`;

    function orderSheetHTML(id) {
        const o = S.orders[id]; if (!o) return '';
        const sh = O.orderSheet(o), st = sh.status, m = sh.money, claim = claimFor(o), w = S.work[id];
        const payments = entries(o.payments).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
        const members = entries(S.team).filter(([, t]) => t.active);
        const tasks = entries(S.tasks).filter(([, t]) => t.orderId === id);
        const before = O.statusIndex(st) < O.statusIndex('deposit_paid') && st !== 'canceled';
        return `${sheetTop(esc(sh.ref || 'طلب'))}<div class="view">
            <div class="row">${statusPill(st)}<span class="muted small">${esc(sh.typeLabel)} · ${esc(fmtDate(sh.at))}</span></div>
            ${customerBox(sh, sh.phone)}
            ${itemsBox(sh)}
            <div class="box">
                <h3>الفلوس</h3>
                <dl class="kv"><dt>الإجمالي</dt><dd class="money">${sh.priced ? money(m.items) : 'لسه متحددش'}</dd>
                    <dt>الشحن</dt><dd>${m.shipping != null ? money(m.shipping) : 'بيتحدد'}</dd>
                    <dt>العربون المطلوب</dt><dd>${sh.deposit ? money(sh.deposit) : '—'}</dd>
                    <dt>اندفع</dt><dd>${money(m.paid)}</dd><dt>الباقي</dt><dd>${money(m.remaining)}</dd>
                    ${sh.promo ? `<dt>كود خصم</dt><dd>${esc(sh.promo)}</dd>` : ''}${sh.source ? `<dt>جاي من</dt><dd>${esc(sh.source)}</dd>` : ''}</dl>
                ${payments.length ? `<div class="small">${payments.map(([, p]) => `✔ ${money(p.amount)} — ${esc(p.method || '')}${p.from ? ` من ${esc(p.from)}` : ''} <span class="muted">(${esc(fmtDate(p.at))})</span>`).join('<br>')}</div>` : ''}
                <details id="moneyEdit"><summary class="muted small" style="cursor:pointer">✏️ عدّل السعر / الشحن / العربون</summary>
                    <form data-form="money" class="grid2" style="margin-top:8px">
                        <div class="field"><label>الإجمالي</label><input class="input" name="price" inputmode="decimal" value="${m.items || ''}"></div>
                        <div class="field"><label>الشحن</label><input class="input" name="shipping" inputmode="decimal" value="${m.shipping != null ? m.shipping : ''}"></div>
                        <div class="field"><label>العربون المطلوب</label><input class="input" name="deposit" inputmode="decimal" value="${m.deposit || (sh.deposit || '')}"></div>
                        <div class="field" style="align-self:end"><button class="btn btn-gold" type="submit">حفظ</button></div>
                    </form></details>
            </div>
            ${before ? depositBoxHTML(id, o, sh, claim) : ''}
            <div class="box">
                <h3>رسالة للعميل على واتساب</h3>
                <select class="input" id="tpl">${O.TEMPLATES.map(t => `<option value="${t.id}" ${t.id === O.templateForStatus(st) ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>
                <button class="btn btn-green" type="button" data-act="send-template">💬 افتح الرسالة جاهزة</button>
            </div>
            <div class="box">
                <h3>الحالة</h3>
                <select class="input" id="statusSel">${O.STATUSES.concat([O.CANCELED]).map(s => `<option value="${s.id}" ${s.id === st ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
                <button class="btn" type="button" data-act="set-status">حفظ الحالة</button>
                ${w ? `<div class="field"><label>مسؤول الورشة</label><select class="input" id="assignSel"><option value="">— محدش —</option>${members.map(([uid, t]) => `<option value="${esc(uid)}" ${w.assignee === uid ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>`
                    : (before ? '' : '<button class="btn btn-sm" type="button" data-act="to-workshop">🛠 دخّله الورشة</button>')}
            </div>
            <div class="box">
                <h3>مهام الطلب ده</h3>
                ${tasks.length ? tasks.map(([tid, t]) => taskRow(tid, t)).join('') : '<span class="muted small">مفيش مهام</span>'}
                <button class="btn btn-sm" type="button" data-act="new-task" data-order="${esc(id)}">＋ مهمة على الطلب ده</button>
            </div>
            <div class="box"><h3>ورقة الطلب</h3>${docButtons('order')}</div>
        </div>`;
    }
    function depositBoxHTML(id, o, sh, claim) {
        const due = sh.money.depositDue || sh.deposit || '';
        const methods = O.depositMethods();
        return `<div class="box" style="border-color:#1f7a45">
            <h3>تأكيد العربون</h3>
            ${claim ? `<div class="note small">العميل كتب إنه حوّل ${esc(fmtDate(claim.at))}: «${esc(claim.note)}»</div>` : '<span class="muted small">العميل لسه مقالش إنه حوّل.</span>'}
            <form data-form="deposit" style="display:grid; gap:8px">
                <div class="grid2">
                    <div class="field"><label>المبلغ اللي وصل</label><input class="input" name="amount" inputmode="decimal" required value="${esc(due)}"></div>
                    <div class="field"><label>وصل على</label><select class="input" name="method">${(methods.length ? methods : [{ label: 'فودافون كاش' }, { label: 'إنستاباي' }]).map(mm => `<option>${esc(mm.label)}</option>`).join('')}</select></div>
                </div>
                <div class="field"><label>من رقم / اسم اللي حوّل</label><input class="input" name="from" inputmode="tel" placeholder="الرقم اللي ظاهر عندك في التحويل" required></div>
                <label class="check"><input type="checkbox" name="seen" required> شفت الفلوس دي بنفسي في تطبيق المحفظة أو البنك بتاعي، والمبلغ والرقم مطابقين (مش من صورة العميل)</label>
                <button class="btn btn-green" type="submit">✔ العربون وصل — دخّله الورشة</button>
            </form>
        </div>`;
    }

    function workSheetHTML(id) {
        const w = S.work[id]; if (!w) return '';
        const tasks = entries(S.tasks).filter(([, t]) => t.orderId === id && (isOwner() || t.assignee === S.uid));
        const steps = [['in_production', 'في التنفيذ'], ['ready', 'جاهز'], ['shipped', 'اتشحن']];
        return `${sheetTop(esc(w.ref || 'طلب'))}<div class="view">
            <div class="row">${statusPill(w.status)}<span class="muted small">${w.assigneeName ? `مع ${esc(w.assigneeName)} · ` : ''}${esc(fmtDate(w.activatedAt))}</span></div>
            <div class="box"><h3>الحالة</h3><div class="steps">${steps.map(([s, l]) => `<button class="btn btn-sm ${w.status === s ? 'on' : ''}" type="button" data-act="work-status" data-status="${s}">${l}</button>`).join('')}</div>
                ${w.updatedBy ? `<span class="muted small">آخر تعديل: ${esc(w.updatedBy)} ${esc(ago(w.updatedAt))}</span>` : ''}</div>
            ${itemsBox({ items: w.items || [], notes: w.notes })}
            ${customerBox(w, w.phone)}
            ${tasks.length ? `<div class="box"><h3>المهام</h3>${tasks.map(([tid, t]) => taskRow(tid, t)).join('')}</div>` : ''}
            <div class="box"><h3>ورقة الطلب</h3>${docButtons('work')}</div>
        </div>`;
    }

    // ---------- الكتابة في قاعدة البيانات ----------
    const nestPatch = (obj, patch) => {
        Object.keys(patch).forEach(k => {
            const parts = k.split('/'); let cur = obj;
            parts.slice(0, -1).forEach(p => { cur[p] = cur[p] && typeof cur[p] === 'object' ? cur[p] : {}; cur = cur[p]; });
            cur[parts[parts.length - 1]] = patch[k];
        });
        return obj;
    };
    // سجل التتبع اللي العميل بيشوفه (من غير اسم ولا موبايل) — نفس منطق لوحة الإدارة
    async function syncTracking(o, patch) {
        if (!O.isRef(o.orderRef)) return false;
        const ref = o.orderRef, existing = S.tracking[ref];
        patch = Object.assign({}, patch, { updatedAt: Date.now() });
        try {
            if (existing && existing.phoneHash) { await db.ref('tracking/' + ref).update(patch); return true; }
            const sh = O.orderSheet(o), m = sh.money, st = sh.status;
            const base = {
                ref, type: sh.type === 'other' ? 'cart' : sh.type, status: st, createdAt: sh.at || Date.now(),
                phoneHash: await O.phoneHash(sh.phone, ref),
                items: sh.items.map(i => ({ name: i.name, qty: i.qty })), total: m.items || null, estimate: !m.items, shippingFee: m.shipping, governorate: sh.governorate,
                depositAmount: m.deposit || null, paid: m.paid || 0, message: o.customerMessage || null,
                history: Object.assign({}, o.statusHistory || { [st]: sh.at || Date.now() })
            };
            await db.ref('tracking/' + ref).set(nestPatch(base, patch));
            return true;
        } catch (e) { console.warn('tracking', e); return false; }
    }
    async function ownerSetStatus(id, status) {
        const o = S.orders[id], now = Date.now(), up = {};
        Object.entries(O.statusUpdates(status, now)).forEach(([k, v]) => { up[`orders/${id}/${k}`] = v; });
        if (S.work[id]) { up[`work/${id}/status`] = status; up[`work/${id}/statusHistory/${status}`] = now; up[`work/${id}/updatedAt`] = now; up[`work/${id}/updatedBy`] = OWNER_NAME; }
        await db.ref().update(up);
        await syncTracking(Object.assign({}, o, { status }), { status, ['history/' + status]: now });
    }
    async function toWorkshop(id, extra) {
        const o = S.orders[id], now = Date.now();
        const cur = O.orderStatus(o), st = O.statusIndex(cur) < O.statusIndex('deposit_paid') ? 'deposit_paid' : cur;
        const next = Object.assign({}, o, extra || {}, { status: st });
        const up = {};
        if (st !== cur) Object.entries(O.statusUpdates(st, now)).forEach(([k, v]) => { up[`orders/${id}/${k}`] = v; });
        const hasTracking = await syncTracking(next, Object.assign({ status: st, ['history/' + st]: now }, extra && extra.paid != null ? { paid: extra.paid, depositClaim: null } : {}));
        if (!S.work[id]) up[`work/${id}`] = Object.assign(O.workEntry(next, now), { status: st, hasTracking });
        return up;
    }
    async function teamSetStatus(id, status) {
        const w = S.work[id], now = Date.now();
        const up = {
            [`work/${id}/status`]: status, [`work/${id}/statusHistory/${status}`]: now, [`work/${id}/updatedAt`]: now, [`work/${id}/updatedBy`]: S.me.name,
            [`orders/${id}/status`]: status, [`orders/${id}/statusHistory/${status}`]: now, [`orders/${id}/statusFlags`]: O.statusUpdates(status).statusFlags, [`orders/${id}/orderState`]: 'active'
        };
        if (w.ref && w.hasTracking) { up[`tracking/${w.ref}/status`] = status; up[`tracking/${w.ref}/history/${status}`] = now; up[`tracking/${w.ref}/updatedAt`] = now; }
        await db.ref().update(up);
    }

    // ---------- الأفعال ----------
    document.addEventListener('click', async e => {
        const t = e.target;
        const chip = t.closest('[data-filter]'); if (chip) { S.filter = chip.dataset.filter; render(); return; }
        const oc = t.closest('[data-open-order]'); if (oc) { openSheet({ kind: 'order', id: oc.dataset.openOrder }); return; }
        const wc = t.closest('[data-open-work]'); if (wc) { openSheet({ kind: 'work', id: wc.dataset.openWork }); return; }
        const tl = t.closest('[data-task-order]'); if (tl && !t.closest('input')) { e.preventDefault(); const id = tl.dataset.taskOrder; if (isOwner() && S.orders[id]) openSheet({ kind: 'order', id }); else if (S.work[id]) openSheet({ kind: 'work', id }); return; }
        const a = t.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act, open = S.open || {}, id = open.id;
        try {
            if (act === 'close') back();
            else if (act === 'print') printSheet();
            else if (act === 'share') { const txt = sheetText(false); share('طلب ' + (txt.ref || ''), txt.text); }
            else if (act === 'bosta') copy(O.bostaText(currentSheet(false)));
            else if (act === 'send-template') {
                const o = S.orders[id], tpl = O.TEMPLATES.find(x => x.id === $('#tpl').value); if (!o || !tpl) return;
                window.open(O.waLinkTo(O.orderSheet(o).phone, tpl.build(o)), '_blank', 'noopener');
                syncTracking(o, {});
                const st = O.orderStatus(o);
                if (tpl.status && O.statusIndex(tpl.status) > O.statusIndex(st) && tpl.status !== 'in_production' && confirm(`تغيّر حالة الطلب لـ "${O.statusById(tpl.status).label}"؟`)) await ownerSetStatus(id, tpl.status);
            }
            else if (act === 'set-status') {
                const st = $('#statusSel').value;
                if (st === 'canceled' && !confirm('متأكد إنك عايز تلغي الطلب؟')) return;
                await ownerSetStatus(id, st); toast('اتحفظت ✔');
            }
            else if (act === 'to-workshop') {
                if (!confirm('تدخّل الطلب ده الورشة؟')) return;
                await db.ref().update(await toWorkshop(id)); toast('دخل الورشة ✔');
            }
            else if (act === 'work-status') {
                const st = a.dataset.status;
                if (isOwner()) await ownerSetStatus(id, st); else await teamSetStatus(id, st);
                toast('اتحفظت ✔');
            }
            else if (act === 'new-task') openSheet({ kind: 'task-new', orderId: a.dataset.order || '' });
            else if (act === 'new-member') openSheet({ kind: 'member-new' });
            else if (act === 'new-link') openSheet({ kind: 'link-new' });
            else if (act === 'link-copy') copy(S.open.url);
            else if (act === 'link-share') share('طلب فكرة خشبة', linkMessage(S.open));
            else if (act === 'link-plain') { const url = O.orderLinkUrl(''); S.open = { kind: 'link-done', url, title: '' }; renderSheet(); }
            else if (act === 'del-task') { if (confirm('تمسح المهمة دي؟')) await db.ref('tasks/' + a.dataset.id).remove(); }
            else if (act === 'member-toggle') {
                const uid = a.dataset.uid, m = S.team[uid]; if (!m) return;
                if (m.active && !confirm(`تقفل حساب ${m.name}؟ مش هيقدر يدخل الأبلكيشن.`)) { render(); return; }
                await db.ref('team/' + uid + '/active').set(!m.active);
            }
        } catch (err) { console.warn(err); toast('ماتحفظش — اتأكد من النت وجرب تاني'); }
    });
    document.addEventListener('change', async e => {
        const t = e.target;
        if (t.id === 'assignSel' && S.open) {
            const uid = t.value, m = S.team[uid];
            await db.ref('work/' + S.open.id).update({ assignee: uid || null, assigneeName: m ? m.name : null }).then(() => toast('اتحفظت ✔'), () => toast('ماتحفظش'));
        }
        if (t.matches('[data-task-toggle]')) {
            const tid = t.dataset.taskToggle, done = t.checked;
            await db.ref('tasks/' + tid).update({ status: done ? 'done' : 'todo', doneAt: done ? Date.now() : null, doneBy: done ? S.me.name : null }).catch(() => { t.checked = !done; toast('ماتحفظش'); });
        }
        if (t.id === 'taskWho') { S.taskWho = t.value; render(); }
    });
    // لو بتكتب في فورم جوه شاشة الطلب، التحديثات اللي جاية من قاعدة البيانات متمسحش اللي كتبته
    document.addEventListener('input', e => { if (e.target.closest('#sheet form')) S.editing = true; });
    document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value.trim(); const pos = e.target.selectionStart; render(); const q = $('#q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (er) { } } } });
    document.addEventListener('toggle', e => { if (e.target.id === 'moneyEdit') S.editing = e.target.open; }, true);
    document.addEventListener('submit', async e => {
        const f = e.target.closest('[data-form]'); if (!f) return;
        e.preventDefault();
        const kind = f.dataset.form, d = Object.fromEntries(new FormData(f).entries()), id = S.open && S.open.id;
        const btn = f.querySelector('[type=submit]'); if (btn) btn.disabled = true;
        try {
            if (kind === 'money') {
                const o = S.orders[id], num = v => String(v || '').trim() === '' ? null : (parseFloat(String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x))) || 0);
                const up = { price: num(d.price), shippingFee: num(d.shipping), depositAmount: num(d.deposit) };
                await db.ref('orders/' + id).update(up);
                const m = O.orderMoney(Object.assign({}, o, up));
                await syncTracking(Object.assign({}, o, up), { total: m.items || null, estimate: !m.items, shippingFee: m.shipping, depositAmount: m.deposit || null });
                S.editing = false; toast('اتحفظت ✔'); renderSheet();
            } else if (kind === 'deposit') {
                const amount = parseFloat(String(d.amount).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x))) || 0;
                if (amount <= 0) { toast('اكتب المبلغ اللي وصل'); return; }
                if (!d.seen) { toast('علّم إنك شفت الفلوس بنفسك'); return; }
                const o = S.orders[id], now = Date.now(), paid = (O.orderMoney(o).paid || 0) + amount;
                const up = await toWorkshop(id, { paid });
                up[`orders/${id}/paid`] = paid;
                up[`orders/${id}/payments/${db.ref().push().key}`] = { amount, method: String(d.method || '').slice(0, 30), from: String(d.from || '').slice(0, 60), at: now, checkedBy: OWNER_NAME };
                await db.ref().update(up);
                S.editing = false; toast('العربون اتسجل والطلب دخل الورشة ✔', 3500); renderSheet();
            } else if (kind === 'task') {
                const title = String(d.title || '').trim(); if (!title) { toast('اكتب المهمة'); return; }
                const who = d.who === S.uid ? { name: OWNER_NAME } : S.team[d.who];
                const o = d.orderId && (S.orders[d.orderId] || S.work[d.orderId]);
                await db.ref('tasks').push({
                    title: title.slice(0, 140), details: String(d.details || '').trim().slice(0, 500) || null,
                    assignee: d.who, assigneeName: who ? who.name : '', due: d.due || null,
                    orderId: d.orderId || null, orderRef: o ? (o.orderRef || o.ref || null) : null,
                    status: 'todo', createdAt: Date.now(), createdBy: S.me.name
                });
                toast('المهمة اتضافت ✔'); back();
            } else if (kind === 'link') {
                const title = String(d.title || '').trim(); if (!title) { toast('اكتب اللي اتفقتوا عليه'); return; }
                const num = v => String(v || '').trim() === '' ? null : (parseFloat(String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x))) || null);
                const lid = O.makeLinkId();
                const entry = { title: title.slice(0, 120), details: String(d.details || '').trim().slice(0, 400) || null, qty: Math.max(1, parseInt(d.qty) || 1), price: num(d.price), createdAt: Date.now(), createdBy: S.me.name };
                await db.ref('orderLinks/' + lid).set(entry);
                S.editing = false; S.open = { kind: 'link-done', id: lid, url: O.orderLinkUrl(lid), title: entry.title }; renderSheet();
            } else if (kind === 'member') {
                await addMember(String(d.name || '').trim(), String(d.username || '').trim().toLowerCase(), String(d.password || ''));
                toast('الحساب اتعمل ✔ ابعتله الاسم والباسورد', 4000); back();
            }
        } catch (err) {
            console.warn(err);
            const code = (err && err.code) || '';
            toast(code === 'auth/email-already-in-use' ? 'اسم المستخدم ده موجود قبل كده' : code === 'auth/weak-password' ? 'الباسورد لازم 6 حروف أو أكتر' : code === 'auth/invalid-email' ? 'اسم المستخدم بالإنجليزي من غير مسافات' : 'ماتحفظش — اتأكد من النت وجرب تاني', 4000);
        } finally { if (btn) btn.disabled = false; }
    });
    // ---------- المهام ----------
    function taskRow(tid, t) {
        const overdue = t.status !== 'done' && t.due && new Date(t.due + 'T23:59:59') < new Date();
        const canToggle = isOwner() || t.assignee === S.uid;
        return `<div class="task ${t.status === 'done' ? 'done' : ''}">
            <input type="checkbox" data-task-toggle="${esc(tid)}" ${t.status === 'done' ? 'checked' : ''} ${canToggle ? '' : 'disabled'} aria-label="خلصت">
            <div class="grow">
                <div class="t-title">${esc(t.title)}</div>
                ${t.details ? `<div class="small">${esc(t.details)}</div>` : ''}
                <div class="muted small">👤 ${esc(t.assigneeName || '')}${t.due ? ` · <span style="${overdue ? 'color:var(--red);font-weight:800' : ''}">📅 ${esc(t.due)}${overdue ? ' (متأخرة)' : ''}</span>` : ''}${t.orderRef ? ` · <a href="#" data-task-order="${esc(t.orderId)}">${esc(t.orderRef)}</a>` : ''}</div>
                ${t.status === 'done' && t.doneBy ? `<div class="small" style="color:var(--green)">✔ خلصها ${esc(t.doneBy)} ${esc(ago(t.doneAt))}</div>` : ''}
            </div>
            ${isOwner() ? `<button class="x" type="button" data-act="del-task" data-id="${esc(tid)}" aria-label="امسح">🗑</button>` : ''}
        </div>`;
    }
    function tasksView() {
        let all = entries(S.tasks);
        if (!isOwner()) all = all.filter(([, t]) => t.assignee === S.uid);
        else if (S.taskWho !== 'all') all = all.filter(([, t]) => t.assignee === S.taskWho);
        const open = all.filter(([, t]) => t.status !== 'done').sort((a, b) => String(a[1].due || '9999').localeCompare(String(b[1].due || '9999')) || (a[1].createdAt || 0) - (b[1].createdAt || 0));
        const done = all.filter(([, t]) => t.status === 'done').sort((a, b) => (b[1].doneAt || 0) - (a[1].doneAt || 0)).slice(0, 50);
        const f = S.filter === 'done' ? 'done' : 'active';
        const chips = `<button type="button" class="chip ${f === 'active' ? 'on' : ''}" data-filter="active">لسه<i>${open.length}</i></button><button type="button" class="chip ${f === 'done' ? 'on' : ''}" data-filter="done">خلصت<i>${done.length}</i></button>`;
        const who = isOwner() ? `<select class="input" id="taskWho"><option value="all">كل الناس</option><option value="${esc(S.uid)}" ${S.taskWho === S.uid ? 'selected' : ''}>أنا</option>${entries(S.team).map(([uid, m]) => `<option value="${esc(uid)}" ${S.taskWho === uid ? 'selected' : ''}>${esc(m.name)}${m.active ? '' : ' (مقفول)'}</option>`).join('')}</select>` : '';
        const list = f === 'done' ? done : open;
        return `<div class="chips">${chips}</div>${who}
            ${S.loaded ? (list.length ? list.map(([tid, t]) => taskRow(tid, t)).join('') : `<div class="empty">${f === 'done' ? 'مفيش مهام خلصانة' : 'مفيش مهام — كله تمام 👌'}</div>`) : '<div class="empty">جاري التحميل…</div>'}
            ${isOwner() ? '<button class="btn btn-gold fab" type="button" data-act="new-task">＋ مهمة</button>' : ''}`;
    }
    function taskFormHTML(open) {
        const members = entries(S.team).filter(([, m]) => m.active);
        const orders = entries(S.orders).filter(([, o]) => !['delivered', 'canceled'].includes(O.orderStatus(o))).sort((a, b) => orderTime(b[0], b[1]) - orderTime(a[0], a[1])).slice(0, 80);
        return `${sheetTop('مهمة جديدة')}<div class="view"><form data-form="task" class="box">
            <div class="field"><label>المهمة</label><input class="input" name="title" required maxlength="140" placeholder="مثلًا: قص الأكريليك لطلب أحمد"></div>
            <div class="field"><label>تفاصيل (اختياري)</label><textarea class="input" name="details" maxlength="500"></textarea></div>
            <div class="field"><label>لمين</label><select class="input" name="who" required>${members.map(([uid, m]) => `<option value="${esc(uid)}">${esc(m.name)}</option>`).join('')}<option value="${esc(S.uid)}">أنا</option></select></div>
            <div class="field"><label>آخر ميعاد (اختياري)</label><input class="input" type="date" name="due"></div>
            <div class="field"><label>على طلب (اختياري)</label><select class="input" name="orderId"><option value="">— من غير طلب —</option>${orders.map(([id, o]) => `<option value="${esc(id)}" ${open.orderId === id ? 'selected' : ''}>${esc(o.orderRef || '')} — ${esc(o.customerName || o.name || '')}</option>`).join('')}</select></div>
            ${members.length ? '' : '<div class="note small">لسه مضفتش حد من الشباب — ضيفهم من تبويب "الفريق".</div>'}
            <button class="btn btn-gold" type="submit">ضيف المهمة</button>
        </form></div>`;
    }

    // ---------- لينك الطلب: العميل يكتب بياناته وعنوانه بنفسه ----------
    function linkFormHTML() {
        return `${sheetTop('لينك طلب لعميل')}<div class="view">
            <div class="note small">اكتب اللي اتفقت عليه مع العميل على واتساب، وابعتله اللينك. هو يكتب اسمه ورقمه وعنوانه، والطلب يوصلك هنا كامل من غير ما تكتب حاجة تاني.</div>
            <form data-form="link" class="box">
                <div class="field"><label>اتفقتوا على إيه</label><input class="input" name="title" required maxlength="120" placeholder="مثلًا: لوحة نيون باسم المحل 60×30"></div>
                <div class="field"><label>تفاصيل (اختياري)</label><textarea class="input" name="details" maxlength="400" placeholder="الكلام، الألوان، المقاس…"></textarea></div>
                <div class="grid2">
                    <div class="field"><label>الكمية</label><input class="input" name="qty" inputmode="numeric" value="1"></div>
                    <div class="field"><label>السعر (اختياري)</label><input class="input" name="price" inputmode="decimal" placeholder="من غير الشحن"></div>
                </div>
                <button class="btn btn-gold" type="submit">اعمل اللينك</button>
            </form>
            <button class="btn btn-sm" type="button" data-act="link-plain">أو لينك عام من غير تفاصيل (العميل يكتب طلبه بنفسه)</button>
        </div>`;
    }
    const linkMessage = l => `أهلًا! عشان نسجل طلبك${l.title ? ` (${l.title})` : ''}، اكتب اسمك ورقمك وعنوانك بالتفصيل من هنا:\n${l.url}`;
    function linkDoneHTML(l) {
        return `${sheetTop('اللينك جاهز')}<div class="view">
            <div class="box">
                ${l.title ? `<div class="name">${esc(l.title)}</div>` : '<div class="muted small">لينك عام: العميل يكتب طلبه وبياناته بنفسه.</div>'}
                <div class="input" dir="ltr" style="word-break:break-all; user-select:all">${esc(l.url)}</div>
                <div class="grid2">
                    <button class="btn" type="button" data-act="link-copy">📋 انسخ اللينك</button>
                    <button class="btn btn-green" type="button" data-act="link-share">💬 ابعته للعميل</button>
                </div>
                <div class="muted small">لما العميل يسجل، الطلب هيظهر في «مستني العربون» بعلامة «طلب من لينك».</div>
            </div>
            <button class="btn" type="button" data-act="close">رجوع</button>
        </div>`;
    }

    // ---------- الفريق ----------
    function teamView() {
        const members = entries(S.team).sort((a, b) => (a[1].createdAt || 0) - (b[1].createdAt || 0));
        return `<div class="note small">كل واحد من الشباب بيدخل باسم وباسورد بتوعه. بيشوف طلبات الورشة ومهامه بس، ومش بيشوف أي أسعار أو فلوس. لو حد ساب الشغل اقفل حسابه.</div>
            ${members.length ? members.map(([uid, m]) => {
                const open = entries(S.tasks).filter(([, t]) => t.assignee === uid && t.status !== 'done').length;
                return `<div class="box"><div class="row"><div class="grow"><div class="name">${esc(m.name)}</div><div class="muted small" dir="ltr" style="text-align:right">${esc(m.username || '')}</div></div>
                    <span class="pill ${m.active ? 'shipped' : 'canceled'}">${m.active ? 'شغال' : 'مقفول'}</span></div>
                    <div class="muted small">مهام مفتوحة: ${open}</div>
                    <button class="btn btn-sm ${m.active ? 'btn-red' : ''}" type="button" data-act="member-toggle" data-uid="${esc(uid)}">${m.active ? 'اقفل الحساب' : 'افتح الحساب تاني'}</button></div>`;
            }).join('') : '<div class="empty">لسه مفيش حد من الشباب</div>'}
            <button class="btn btn-gold fab" type="button" data-act="new-member">＋ ضيف حد</button>`;
    }
    const memberFormHTML = () => `${sheetTop('حساب جديد')}<div class="view"><form data-form="member" class="box" autocomplete="off">
        <div class="field"><label>الاسم</label><input class="input" name="name" required maxlength="40" placeholder="مثلًا: محمود"></div>
        <div class="field"><label>اسم المستخدم (إنجليزي من غير مسافات)</label><input class="input" name="username" required pattern="[A-Za-z0-9._-]{3,30}" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="mahmoud"></div>
        <div class="field"><label>الباسورد (6 حروف أو أكتر)</label><input class="input" name="password" required minlength="6" autocomplete="new-password" dir="ltr"></div>
        <div class="note small">بعد ما تعمل الحساب ابعتله الاسم والباسورد ولينك الأبلكيشن: ${esc(CFG.siteUrl)}/m</div>
        <button class="btn btn-gold" type="submit">اعمل الحساب</button>
    </form></div>`;
    // الحساب بيتعمل من نسخة تانية من Firebase عشان صاحب الشغل ميخرجش من حسابه
    async function addMember(name, username, password) {
        if (!name || !/^[a-z0-9._-]{3,30}$/.test(username)) { const e = new Error('bad'); e.code = 'auth/invalid-email'; throw e; }
        const app2 = firebase.initializeApp(CFG.firebase, 'team-maker-' + Date.now());
        try {
            try { await app2.auth().setPersistence(firebase.auth.Auth.Persistence.NONE); } catch (e) { }
            const cred = await app2.auth().createUserWithEmailAndPassword(username + '@fakret5shba.com', password);
            await db.ref('team/' + cred.user.uid).set({ name, username, active: true, createdAt: Date.now() });
            await app2.auth().signOut();
        } finally { app2.delete().catch(() => { }); }
    }

    // ---------- ورقة الطلب: طباعة / PDF / مشاركة / بوسطة ----------
    function currentSheet(withPrices) {
        const open = S.open || {};
        if (open.kind === 'order' && S.orders[open.id]) return O.orderSheet(S.orders[open.id], { prices: withPrices });
        const w = S.work[open.id] || {};
        return { ref: w.ref || '', typeLabel: w.typeLabel || 'طلب', at: w.createdAt, name: w.name || '', phone: w.phone || '', governorate: w.governorate || '', address: w.address || '', items: w.items || [], notes: w.notes || '', vip: !!w.vip, priced: false };
    }
    function sheetText(withPrices) {
        const sh = currentSheet(withPrices);
        const text = [
            `🧾 ${sh.typeLabel} ${sh.ref}${sh.vip ? ' ⚡ مستعجل' : ''}`,
            `👤 ${sh.name}`, `📞 ${sh.phone}`, `📍 ${sh.governorate}${sh.address ? ' — ' + sh.address : ''}`, '━━━━━━━━',
            sh.items.map(i => `• ${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}` + (i.details || []).map(d => `\n   ${d}`).join('')).join('\n'),
            sh.notes ? `📝 ${sh.notes}` : ''
        ].filter(Boolean).join('\n');
        return { ref: sh.ref, text };
    }
    function printSheet() {
        const withPrices = isOwner() && !!($('#printPrices') || {}).checked;
        const sh = currentSheet(withPrices), m = sh.money;
        $('#print').innerHTML = `<div class="row" style="display:flex;justify-content:space-between;align-items:baseline"><h2>فكرة خشبة — ${esc(sh.typeLabel)}</h2><div class="p-ref">${esc(sh.ref)}</div></div>
            <div>${esc(fmtDate(sh.at))}${sh.vip ? ' · <b>⚡ مستعجل VIP</b>' : ''}</div>
            <div class="p-box"><h3>العميل</h3><div class="p-big">${esc(sh.name)}</div><div dir="ltr" style="text-align:right">${esc(sh.phone)}</div><div>${esc(sh.governorate)}${sh.address ? ' — ' + esc(sh.address) : ''}</div></div>
            <div class="p-box"><h3>المطلوب</h3>${sh.items.map(i => `<div class="p-item"><b>${esc(i.name)}${i.qty > 1 ? ` × ${i.qty}` : ''}</b>${(i.details || []).map(d => `<small>${esc(d)}</small>`).join('')}</div>`).join('')}
                ${sh.notes ? `<div class="p-item"><b>ملاحظات:</b> ${esc(sh.notes)}</div>` : ''}</div>
            ${withPrices && sh.priced ? `<div class="p-box"><h3>الحساب</h3>الإجمالي: ${money(m.items)}${m.shipping != null ? ` · الشحن: ${money(m.shipping)}` : ''}<br>اندفع: ${money(m.paid)} · الباقي: ${money(m.remaining)}</div>` : ''}
            <div class="p-box"><h3>بيانات الشحن (بوسطة)</h3>${esc(O.bostaText(sh)).replace(/\n/g, '<br>')}</div>
            <div style="margin-top:14pt">اللي نفّذ: ____________ &nbsp; اتراجع: ____________</div>`;
        setTimeout(() => window.print(), 50);
    }

    // ---------- يشتغل زي أبلكيشن (يتثبت على الشاشة) ----------
    if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('/m-sw.js', { scope: '/m' }).catch(() => { }); });
})();
