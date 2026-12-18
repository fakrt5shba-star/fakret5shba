// أبلكيشن طلبات فكرة خشبة (/m) — بيتثبت على الموبايل زي أي أبلكيشن
// صاحب الشغل: كل الطلبات بالأسعار، تأكيد العربون، الفريق، المهام
// الشباب: طلبات الورشة بس (work/) من غير أي أسعار، وتغيير الحالة، ومهامهم
// الحماية الحقيقية في قواعد قاعدة البيانات (database.rules.json): الشباب ميقدروش يقروا orders/ ولا الفلوس أصلًا
(function () {
    'use strict';
    const CFG = window.FK_CONFIG, O = window.FK_ORDERS, AC = window.FK_AUTH_CHECK;
    if (!firebase.apps.length) firebase.initializeApp(CFG.firebase);
    CFG.startAppCheck && CFG.startAppCheck();
    const auth = firebase.auth(), db = firebase.database();
    window.FK_APP_STARTED = true;

    const $ = s => document.querySelector(s);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = O.money;
    const OWNER_NAME = 'صاحب الشغل';
    const S = { role: null, uid: null, me: null, orders: {}, work: {}, tasks: {}, team: {}, activity: {}, tracking: {}, tab: null, filter: null, q: '', taskFilter: 'todo', taskWho: 'all', open: null, editing: false, known: null, workKnown: null, taskKnown: null, claimKnown: null, loaded: false };

    // ---------- أدوات صغيرة ----------
    const toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms); };
    // ---------- التنبيهات: رنة + اهتزاز + إشعار على الموبايل ----------
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const AL = { sound: LS.get('fk_sound') !== '0', wake: LS.get('fk_wake') === '1', ctx: null, lock: null, unread: 0 };
    const APP_TITLE = document.title;
    function audioCtx() {
        try {
            AL.ctx = AL.ctx || new (window.AudioContext || window.webkitAudioContext)();
            if (AL.ctx.state === 'suspended') AL.ctx.resume().catch(() => { });
        } catch (e) { AL.ctx = null; }
        return AL.ctx;
    }
    const soundReady = () => !!(AL.ctx && AL.ctx.state === 'running');
    function updateSoundHint() { const h = $('#soundHint'); if (h) h.hidden = !(S.role && AL.sound && !soundReady()); }
    // أول لمسة في الصفحة بتفتح الصوت (المتصفحات مش بتسمح بصوت قبل كده)
    ['pointerdown', 'keydown', 'touchend'].forEach(ev => document.addEventListener(ev, () => {
        if (!AL.sound) return;
        const c = audioCtx(); if (!c) return;
        try { const o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.03); } catch (e) { }
        setTimeout(updateSoundHint, 150);
    }, { passive: true }));
    // رنة جرس 3 نغمات مرتين — من غير ملف صوت
    function chime() {
        if (!AL.sound) return false;
        const c = audioCtx(); if (!c || c.state !== 'running') return false;
        const t0 = c.currentTime + 0.02;
        [0, 0.85].forEach(off => [[988, 0], [1319, 0.15], [1760, 0.3]].forEach(([f, d]) => {
            const o = c.createOscillator(), g = c.createGain(), t = t0 + off + d;
            o.type = 'sine'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
            o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.55);
        }));
        return true;
    }
    const notifOk = () => 'Notification' in window && Notification.permission === 'granted';
    function alertNew(title, body, tag, orderId) {
        const played = chime();
        try { navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 300]); } catch (e) { }
        toast(`${title}${body ? ' — ' + body : ''}`, 6000);
        if (document.visibilityState !== 'visible') { AL.unread++; document.title = `(${AL.unread}) ${title}`; }
        if (notifOk() && (document.visibilityState !== 'visible' || !played) && navigator.serviceWorker) {
            navigator.serviceWorker.ready.then(r => r.showNotification(title, {
                body: body || '', tag: tag || 'fk', renotify: true, icon: '/assets/img/brand/logo-192.png', badge: '/assets/img/brand/logo-96.png',
                vibrate: [300, 120, 300], data: { url: '/m' + (orderId ? '?o=' + encodeURIComponent(orderId) : '') }
            })).catch(() => { });
        }
        updateSoundHint();
    }
    async function keepAwake() {
        if (!AL.wake || !('wakeLock' in navigator)) return false;
        try { AL.lock = await navigator.wakeLock.request('screen'); return true; } catch (e) { return false; }
    }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { AL.unread = 0; document.title = APP_TITLE; keepAwake(); } });
    const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let installEvt = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (S.role) render(); });
    window.addEventListener('appinstalled', () => { installEvt = null; toast('الأبلكيشن اتنزل على الشاشة ✔', 4000); if (S.role) render(); });
    const installCard = () => isStandalone() || LS.get('fk_inst_hide') === '1' ? '' : `<div class="install"><span class="grow"><b>📲 نزّل الأبلكيشن على موبايلك</b><br><span class="muted small">يفتح من أيقونة على الشاشة زي أي أبلكيشن، ويرن على الطلبات.</span></span><button class="btn btn-gold btn-sm" type="button" data-act="install">نزّله</button><button class="x" type="button" data-act="install-hide" aria-label="اخفي">×</button></div>`;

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
    const show = id => ['#boot', '#login', '#main', '#pending'].forEach(s => { $(s).hidden = s !== id; });
    // ---------- حساب جديد للشباب (بيعمله بنفسه وصاحب الشغل يوافق) ----------
    $('#regToggle').addEventListener('click', () => { $('#loginForm').hidden = true; $('#regForm').hidden = false; $('#rName').focus(); });
    $('#regBack').addEventListener('click', () => { $('#regForm').hidden = true; $('#loginForm').hidden = false; });
    let regName = '';
    $('#regForm').addEventListener('submit', async e => {
        e.preventDefault();
        const name = $('#rName').value.trim(), un = $('#rUser').value.trim().toLowerCase(), pw = $('#rPass').value;
        const fail = m => { $('#rMsg').textContent = m; $('#rMsg').hidden = false; };
        $('#rMsg').hidden = true;
        if (name.length < 2) return fail('اكتب اسمك');
        if (!/^[a-z0-9._-]{3,30}$/.test(un)) return fail('اسم المستخدم بالإنجليزي من غير مسافات (3 حروف أو أكتر)');
        if (pw.length < 6) return fail('الباسورد لازم 6 حروف أو أكتر');
        $('#rBtn').disabled = true; regName = name;
        try {
            const cred = await auth.createUserWithEmailAndPassword(un + '@fakret5shba.com', pw);
            await db.ref('teamRequests/' + cred.user.uid).set({ name, username: un, at: Date.now() });
            showPending();
        } catch (err) {
            const code = (err && err.code) || '';
            fail(code === 'auth/email-already-in-use' ? 'اسم المستخدم ده موجود. لو ده حسابك ارجع وادخل بيه، أو اختار اسم تاني.'
                : code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation' ? 'عمل الحسابات لسه مقفول. قول لصاحب الورشة يفعّله.'
                : code === 'auth/network-request-failed' ? 'مفيش إنترنت. اتأكد من النت وجرب تاني.' : `الحساب ماتعملش (${code || 'خطأ'}). جرّب تاني.`);
        }
        $('#rBtn').disabled = false;
    });
    // شاشة الانتظار: بتستنى صاحب الشغل يوافق، وأول ما يوافق بتدخل لوحدها
    let pendingOn = false;
    function showPending() {
        show('#pending');
        if (pendingOn || !auth.currentUser) return; pendingOn = true;
        const uid = auth.currentUser.uid;
        db.ref('team/' + uid).on('value', snap => { const t = snap.val(); if (t && t.active === true) location.reload(); }, () => { });
        db.ref('teamRequests/' + uid).on('value', snap => {
            const has = snap.exists();
            $('#pAsk').hidden = has; $('#pMsg').textContent = has ? 'طلبك وصل. أول ما صاحب الورشة يوافق، هتدخل على طول. سيب الصفحة مفتوحة أو ارجعلها بعدين.' : 'حسابك لسه مش مفعّل. اكتب اسمك وابعت طلب لصاحب الورشة.';
            if (!has && regName) $('#pName').value = regName;
        }, () => { $('#pAsk').hidden = false; });
    }
    $('#pSend').addEventListener('click', async () => {
        const name = $('#pName').value.trim(); if (name.length < 2) { toast('اكتب اسمك'); return; }
        const u = auth.currentUser; if (!u) return;
        try { await db.ref('teamRequests/' + u.uid).set({ name, username: String(u.email || '').split('@')[0].slice(0, 30), at: Date.now() }); toast('الطلب اتبعت ✔'); }
        catch (e) { toast('الطلب ماتبعتش — جرّب تاني'); }
    });
    $('#pOut').addEventListener('click', () => auth.signOut().then(() => location.reload()));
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
    $('#bellBtn').addEventListener('click', () => openSheet({ kind: 'alerts' }));
    $('#helpBtn').addEventListener('click', () => openSheet({ kind: 'help' }));
    $('#soundHint').addEventListener('click', () => { audioCtx(); setTimeout(() => { chime(); updateSoundHint(); }, 150); });
    $('#logout').addEventListener('click',() => { if (confirm('تخرج من الحساب؟')) auth.signOut().then(() => location.reload()); });

    // الشباب بيدخلوا بلينك من صاحب الشغل (?join=...) من غير اسم مستخدم ولا باسورد
    const JOIN = (new URLSearchParams(location.search).get('join') || '').trim();
    let joining = /^[A-Za-z0-9]{24}$/.test(JOIN);
    if (joining) (async () => {
        try {
            const r = await fetch('/api/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'join', code: JOIN }) });
            const j = await r.json().catch(() => ({}));
            if (!r.ok || !j.token) { const e = new Error('join'); e.code = j.error || String(r.status); throw e; }
            if (auth.currentUser) await auth.signOut();
            await auth.signInWithCustomToken(j.token);
            setTimeout(() => toast(`أهلًا ${j.name || ''} 👋 دخلت، ومش هتحتاج تدخل تاني`, 4500), 800);
        } catch (e) {
            show('#login');
            $('#lMsg').textContent = e.code === 'expired' ? 'اللينك ده خلص أو اتستخدم قبل كده. اطلب لينك جديد من صاحب الشغل.' : e.code === 'inactive' ? 'حسابك مقفول. كلم صاحب الشغل.' : 'الدخول باللينك مانفعش. اتأكد من النت وافتح اللينك تاني.';
            $('#lMsg').hidden = false;
        } finally { joining = false; try { history.replaceState(null, '', '/m'); } catch (e) { } }
    })();
    setTimeout(() => { if (!$('#boot').hidden && !joining) show('#login'); }, 9000);
    auth.onAuthStateChanged(async user => {
        if (!user) {
            if (joining) return;
            show('#login');
            AC.canPersist().then(ok => { if (!ok) { $('#persistWarn').textContent = AC.MESSAGE; $('#persistWarn').hidden = false; } });
            return;
        }
        S.uid = user.uid;
        const role = await detectRole(user);
        if (!role) { showPending(); return; }
        S.role = role.role; S.me = role.me;
        S.tab = isOwner() ? 'dash' : 'work';
        S.filter = isOwner() ? 'waiting' : 'mine';
        $('#who').textContent = S.me.name;
        show('#main'); renderTabs(); render(); startListeners();
        logActivity('دخل الأبلكيشن');
        if (AL.sound) audioCtx(); updateSoundHint(); keepAwake();
        if (LS.get('fk_guide_' + S.role) !== '1') { LS.set('fk_guide_' + S.role, '1'); setTimeout(() => openSheet({ kind: 'help' }), 700); }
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
                if (S.known) Object.keys(next).filter(k => !S.known.has(k)).forEach(k => { const sh = O.orderSheet(next[k]); alertNew('🛎 طلب جديد', [sh.ref, sh.name, (sh.items[0] || {}).name].filter(Boolean).join(' · '), 'order-' + k, k); });
                S.known = new Set(Object.keys(next)); S.orders = next; rerender(); openDeepLink();
            }, onErr);
            db.ref('tracking').on('value', snap => {
                S.tracking = snap.val() || {};
                const claims = new Set(Object.keys(S.tracking).filter(r => S.tracking[r] && S.tracking[r].depositClaim && O.statusIndex(S.tracking[r].status) < O.statusIndex('deposit_paid')));
                if (S.claimKnown) [...claims].filter(r => !S.claimKnown.has(r)).forEach(r => alertNew('💸 عميل قال إنه حوّل العربون', r + ' — اتأكد من الفلوس', 'claim-' + r));
                S.claimKnown = claims; rerender();
            }, onErr);
            db.ref('team').on('value', snap => { S.team = snap.val() || {}; rerender(); }, onErr);
            db.ref('teamRequests').on('value', snap => {
                const next = snap.val() || {};
                if (S.reqKnown) Object.keys(next).filter(k => !S.reqKnown.has(k)).forEach(k => alertNew('👋 طلب انضمام من الشباب', (next[k] || {}).name || '', 'req-' + k));
                S.reqKnown = new Set(Object.keys(next)); S.requests = next; rerender();
            }, onErr);
            db.ref('activity').limitToLast(500).on('value', snap => { S.activity = snap.val() || {}; rerender(); }, onErr);
        }
        db.ref('work').on('value', snap => {
            const next = snap.val() || {};
            if (!isOwner() && S.workKnown) Object.keys(next).filter(k => !S.workKnown.has(k)).forEach(k => { const w = next[k] || {}; alertNew('🛠 شغل جديد دخل الورشة', [w.ref, w.name, ((w.items || [])[0] || {}).name].filter(Boolean).join(' · '), 'work-' + k, k); });
            S.workKnown = new Set(Object.keys(next)); S.work = next; rerender(); if (!isOwner()) openDeepLink();
        }, onErr);
        db.ref('tasks').on('value', snap => {
            const next = snap.val() || {};
            if (S.taskKnown) Object.keys(next).filter(k => !S.taskKnown.has(k)).forEach(k => { const t = next[k] || {}; if (t.assignee === S.uid && t.createdBy !== S.me.name) alertNew('✅ مهمة جديدة ليك', t.title || '', 'task-' + k); });
            S.taskKnown = new Set(Object.keys(next)); S.tasks = next; rerender();
        }, onErr);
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
            ? [{ id: 'dash', icon: '📊', label: 'الداشبورد' }, { id: 'orders', icon: '🧾', label: 'الطلبات' }, { id: 'tasks', icon: '✅', label: 'المهام' }, { id: 'team', icon: '👥', label: 'الفريق' }]
            : [{ id: 'work', icon: '🛠', label: 'الشغل' }, { id: 'tasks', icon: '✅', label: 'مهامي' }];
    }
    function renderTabs() {
        const waiting = isOwner() ? entries(S.orders).filter(([, o]) => O.orderStatus(o) === 'new').length : 0;
        const myTasks = entries(S.tasks).filter(([, t]) => t.assignee === S.uid && t.status !== 'done').length;
        $('#tabs').innerHTML = tabsFor().map(t => {
            const n = t.id === 'orders' ? waiting : t.id === 'tasks' ? myTasks : t.id === 'team' ? Object.keys(S.requests || {}).length : 0;
            return `<button type="button" data-tab="${t.id}" class="${S.tab === t.id ? 'on' : ''}"><b>${t.icon}</b>${t.label}${n ? `<span class="badge">${n}</span>` : ''}</button>`;
        }).join('');
    }
    $('#tabs').addEventListener('click', e => {
        const b = e.target.closest('[data-tab]'); if (!b) return;
        S.tab = b.dataset.tab; S.filter = S.tab === 'orders' ? 'waiting' : S.tab === 'work' ? 'mine' : 'active'; S.q = '';
        renderTabs(); render(); window.scrollTo(0, 0);
    });

    function render() {
        if (!S.role) return;
        renderTabs();
        const t = tabsFor().find(x => x.id === S.tab) || tabsFor()[0];
        $('#title').textContent = t.label;
        const v = $('#view');
        if (S.tab === 'dash') v.innerHTML = dashView();
        else if (S.tab === 'orders') v.innerHTML = ordersView();
        else if (S.tab === 'work') v.innerHTML = workView();
        else if (S.tab === 'tasks') v.innerHTML = tasksView();
        else if (S.tab === 'team') v.innerHTML = teamView();
        const q = $('#q'); if (q) { q.value = S.q; }
    }

    // ---------- الداشبورد (صاحب الشغل) ----------
    const SOURCES = { 'web-v2-studio': 'استوديو Open / Closed', 'web-v2-lightbox': 'استوديو اللايت بوكس', 'web-v2-signs': 'صفحة اللوحة الإرشادية', 'web-v2': 'المتجر (السلة)', 'web-v2-quote': 'طلب عرض سعر', 'web-v2-wall': 'استوديو الحروف على الحيطة' };
    const DAY = 864e5;
    function dashView() {
        if (!S.loaded) return '<div class="empty">جاري التحميل…</div>';
        const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const live = entries(S.orders).map(([id, o]) => ({ id, o, at: orderTime(id, o), st: O.orderStatus(o), m: O.orderMoney(o) })).filter(x => x.st !== 'canceled');
        const since = from => live.filter(x => x.at >= from).length;
        const by = sts => live.filter(x => sts.includes(x.st));
        const paidUp = x => O.statusIndex(x.st) >= O.statusIndex('deposit_paid');
        const waiting = by(['new', 'confirmed']), workshop = by(['deposit_paid', 'in_production']), ready = by(['ready']), shipped = by(['shipped']);
        const claims = waiting.filter(x => claimFor(x.o)).length;
        const month = live.filter(x => x.at >= m0 && paidUp(x));
        const sales = month.reduce((a, x) => a + x.m.items, 0), paidM = month.reduce((a, x) => a + x.m.paid, 0);
        const remaining = live.filter(x => paidUp(x) && x.st !== 'delivered').reduce((a, x) => a + x.m.remaining, 0);
        const depDue = waiting.reduce((a, x) => a + (x.m.depositDue || 0), 0);
        const days = Array.from({ length: 7 }, (_, i) => { const a = t0 - (6 - i) * DAY; return { n: live.filter(x => x.at >= a && x.at < a + DAY).length, label: i === 6 ? 'النهارده' : new Date(a).toLocaleDateString('ar-EG', { weekday: 'short' }) }; });
        const maxD = Math.max(1, ...days.map(d => d.n));
        const src = {}; live.filter(x => x.at >= t0 - 29 * DAY).forEach(x => { const k = x.o.orderType === 'link' ? 'لينك واتساب' : (SOURCES[x.o.source] || 'تاني'); src[k] = (src[k] || 0) + 1; });
        const late = entries(S.work).filter(([, w]) => ['deposit_paid', 'in_production'].includes(w.status) && w.activatedAt && Date.now() - w.activatedAt > 5 * DAY);
        const tasksOpen = entries(S.tasks).filter(([, t]) => t.status !== 'done');
        const overdue = tasksOpen.filter(([, t]) => t.due && new Date(t.due + 'T23:59:59') < new Date());
        const team = entries(S.team).filter(([, m]) => m.active).map(([uid, m]) => ({
            m, open: tasksOpen.filter(([, t]) => t.assignee === uid).length,
            done: entries(S.tasks).filter(([, t]) => t.assignee === uid && t.status === 'done' && (t.doneAt || 0) > Date.now() - 7 * DAY).length,
            work: entries(S.work).filter(([, w]) => w.assignee === uid && ['deposit_paid', 'in_production', 'ready'].includes(w.status)).length
        }));
        const stat = (go, num, label, cls) => `<button type="button" class="stat ${cls || ''}" data-go="${go}"><b>${num}</b><span>${label}</span></button>`;
        return `${installCard()}
            <button class="btn btn-gold btn-block" type="button" data-act="new-manual" style="margin-bottom:10px">➕ سجّل أوردر جديد (من الورشة أو التليفون)</button>
            <div class="stats">${stat('orders:all', since(t0), 'طلبات النهارده')}${stat('orders:all', since(t0 - 6 * DAY), 'آخر 7 أيام')}${stat('orders:all', since(m0), 'الشهر ده')}</div>
            <div class="box"><h3>الطلبات دلوقتي</h3>
                <div class="stats">${stat('orders:waiting', waiting.length, 'مستني العربون', waiting.length ? 'warn-s' : '')}${stat('orders:workshop', workshop.length, 'في الورشة')}${stat('orders:workshop', ready.length, 'جاهز للشحن', ready.length ? 'ok-s' : '')}${stat('orders:shipped', shipped.length, 'في الطريق')}</div>
                ${claims ? `<button type="button" class="note small linkish" data-go="orders:waiting">💸 ${claims} ${claims > 1 ? 'عملاء قالوا' : 'عميل قال'} إنه حوّل العربون — اتأكد من الفلوس ودخّل الطلب الورشة</button>` : ''}
            </div>
            <div class="box"><h3>الفلوس</h3><dl class="kv">
                <dt>مبيعات الشهر ده (بعد العربون)</dt><dd class="money">${money(sales)}</dd>
                <dt>اندفع منها</dt><dd>${money(paidM)}</dd>
                <dt>باقي على العملاء</dt><dd>${money(remaining)}</dd>
                <dt>عربون مستنيه</dt><dd>${money(depDue)}</dd></dl></div>
            <div class="box"><h3>الطلبات في آخر 7 أيام</h3><div class="bars">${days.map(d => `<div class="bar"><i style="height:${Math.round(d.n / maxD * 100)}%"></i><b>${d.n}</b><span>${esc(d.label)}</span></div>`).join('')}</div></div>
            <div class="box"><h3>الطلبات جاية منين (آخر 30 يوم)</h3>${Object.keys(src).length ? Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row small"><span class="grow">${esc(k)}</span><b>${v}</b></div>`).join('') : '<div class="muted small">لسه مفيش طلبات</div>'}</div>
            <div class="box"><h3>الفريق</h3>
                ${team.length ? team.map(x => `<div class="row small"><b class="grow">${esc(x.m.name)}</b><span class="muted">معاه ${x.work} شغل · ${x.open} مهام لسه · خلّص ${x.done} الأسبوع ده</span></div>`).join('') : '<button type="button" class="note small linkish" data-go="team:">لسه مضفتش حد من الشباب — دوس هنا وضيفهم</button>'}
                ${overdue.length ? `<button type="button" class="note small linkish" data-go="tasks:active">⏰ ${overdue.length} مهمة متأخرة</button>` : ''}
            </div>
            ${late.length ? `<div class="box"><h3>⚠️ متأخر في الورشة (أكتر من 5 أيام)</h3>${late.map(([id, w]) => S.orders[id] ? orderCard(id, S.orders[id]) : workCard(id, w)).join('')}</div>` : ''}`;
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
            <button class="btn btn-gold fab" type="button" data-act="new-manual">➕ أوردر جديد</button>
            <button class="btn fab fab2" type="button" data-act="new-link">🔗 لينك طلب</button>`;
    }
    function orderCard(id, o) {
        const sh = O.orderSheet(o), st = sh.status, claim = claimFor(o), m = sh.money;
        const items = sh.items.map(i => esc(i.name) + (i.qty > 1 ? ` × ${i.qty}` : '')).join('، ');
        return `<div class="card" data-open-order="${esc(id)}">
            <div class="row"><span class="ref">${esc(sh.ref || '—')}</span><span class="muted small grow">${esc(ago(orderTime(id, o)))}</span>${claim && O.statusIndex(st) < O.statusIndex('deposit_paid') ? `<span class="pill claim">${claim.proof ? '⏳ قيد المراجعة' : 'قال إنه حوّل'}</span>` : ''}${statusPill(st)}</div>
            <div class="name">${esc(sh.name || 'بدون اسم')}${sh.vip ? ' ⚡' : ''}</div>
            <div class="muted small">${esc(sh.governorate)}${S.work[id] && S.work[id].assigneeName ? ` · مع ${esc(S.work[id].assigneeName)}` : ''}</div>
            <div class="small">${items}</div>
            <div class="row small"><span class="money">${sh.priced ? money(m.items) : 'السعر لسه'}</span>${sh.priced && sh.deposit ? `<span class="muted">· العربون ${money(sh.deposit)}</span>` : ''}${m.paid ? `<span class="muted">· اندفع ${money(m.paid)}</span>` : ''}</div>
        </div>`;
    }

    async function teamApi(body) {
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const r = await fetch('/api/team', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) { const e = new Error('team'); e.code = j.error || ('http-' + r.status); throw e; }
        return j;
    }

    // ---------- صور الطلب ----------
    const imgOk = v => O.imgOk ? O.imgOk(v) : typeof v === 'string' && /^(https:|data:image\/)/.test(v);
    // صور القطعة بعناوينها (الوش والظهر، أو القطعة 1، 2…) + الصورة اللي صاحب الشغل رفعها
    const picsOf = i => { if (!i) return []; const l = Array.isArray(i.images) ? i.images : (i.images && typeof i.images === 'object' ? Object.values(i.images) : []); return l.length ? l : [{ src: i.image }]; };
    const imagesOf = (items, photo) => [photo ? { src: photo, label: 'صورة من صاحب الشغل' } : null, ...(items || []).flatMap(picsOf)].filter(x => x && imgOk(x.src)).slice(0, 8);
    const thumb = src => src ? `<span class="thumb"><img src="${esc(src)}" alt="" loading="lazy"></span>` : '<span class="thumb none">🖼</span>';
    const gallery = (imgs, title) => imgs.length ? `<div class="box"><h3>${title || 'شكل القطعة'}</h3><div class="gallery">${imgs.map(im => `<a href="${esc(im.src)}" target="_blank" rel="noopener" data-img><img src="${esc(im.src)}" alt="${esc(im.label || 'صورة القطعة المطلوبة')}">${im.label ? `<span class="cap">${esc(im.label)}</span>` : ''}</a>`).join('')}</div><div class="muted small">دوس على الصورة تكبر</div></div>` : '';
    async function photoFromFile(file) {
        const url = URL.createObjectURL(file);
        try {
            const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
            const k = Math.min(1, 1100 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
            c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
            let q = .82, out = c.toDataURL('image/jpeg', q);
            while (out.length > 250000 && q > .4) { q -= .1; out = c.toDataURL('image/jpeg', q); }
            return out;
        } finally { URL.revokeObjectURL(url); }
    }

    // ---------- الورشة (الشباب) ----------
    const WORK_FILTERS = [
        { id: 'mine', label: 'شغلي', st: ['deposit_paid', 'in_production', 'ready'], mine: true },
        { id: 'active', label: 'كل الورشة', st: ['deposit_paid', 'in_production', 'ready'] },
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
        const mineN = all.filter(([, w]) => ['deposit_paid', 'in_production', 'ready'].includes(w.status) && w.assignee === S.uid).length;
        const myTasks = entries(S.tasks).filter(([, t]) => t.assignee === S.uid && t.status !== 'done').length;
        const hello = isOwner() ? '' : `<div class="hello"><b>أهلًا ${esc(S.me.name)} 👋</b><span>معاك ${mineN} ${mineN === 1 ? 'شغلانة' : 'شغلانات'} و${myTasks} ${myTasks === 1 ? 'مهمة' : 'مهام'}</span></div>`;
        const emptyMine = S.filter === 'mine' && !list.length ? '<div class="note small">مفيش شغل متسجل باسمك دلوقتي. شوف «كل الورشة»، أو استنى صاحب الشغل يوزّع.</div>' : '';
        return `${installCard()}${hello}<div class="chips">${chips}</div>
            <input class="input" id="q" type="search" placeholder="دوّر بالاسم أو رقم الطلب" autocomplete="off">${emptyMine}
            ${S.loaded ? (list.length ? list.map(([id, w]) => workCard(id, w)).join('') : (emptyMine ? '' : '<div class="empty">مفيش شغل هنا</div>')) : '<div class="empty">جاري التحميل…</div>'}`;
    }
    function workCard(id, w) {
        const items = (w.items || []).map(i => esc(i.name) + (i.qty > 1 ? ` × ${i.qty}` : '')).join('، ');
        return `<div class="card with-thumb" data-open-work="${esc(id)}">${thumb((imagesOf(w.items, w.photo)[0] || {}).src)}<div class="grow">
            <div class="row"><span class="ref">${esc(w.ref || '—')}</span><span class="muted small grow">${esc(ago(w.activatedAt))}</span>${statusPill(w.status)}</div>
            <div class="name">${esc(w.name)}${w.vip ? ' ⚡ مستعجل' : ''}</div>
            <div class="small">${items}</div>
            <div class="muted small">${esc(w.governorate)}${w.assigneeName ? ` · مع ${esc(w.assigneeName)}` : ''}</div>
        </div></div>`;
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
        else if (o.kind === 'alerts') html = alertsHTML();
        else if (o.kind === 'help') html = helpHTML();
        else if (o.kind === 'install') html = installHTML();
        else if (o.kind === 'member-done') html = memberDoneHTML(o);
        else if (o.kind === 'member-link') html = memberLinkHTML(o);
        else if (o.kind === 'team-setup') html = teamSetupHTML();
        else if (o.kind === 'order-new') html = manualOrderHTML();
        else if (o.kind === 'mo-done') html = moDoneHTML(o);
        else if (o.kind === 'member-activity') html = memberActivityHTML(o.uid);
        $('#sheet').innerHTML = html || '<div class="center"><div>الطلب ده مش موجود<br><button class="btn" data-act="close">رجوع</button></div></div>';
    }
    const sheetTop = title => `<header class="top"><button class="x" type="button" data-act="close" aria-label="رجوع">→</button><h1>${title}</h1><span></span></header>`;
    const customerBox = (sh, phone) => `<div class="box">
        <h3>العميل</h3>
        <div class="name">${esc(sh.name)}${sh.vip ? ' ⚡ VIP مستعجل' : ''}</div>
        <dl class="kv"><dt>الموبايل</dt><dd dir="ltr" style="text-align:right">${esc(phone)}</dd><dt>المحافظة</dt><dd>${esc(sh.governorate)}</dd><dt>العنوان</dt><dd>${esc(sh.address || '—')}</dd></dl>
        <div class="grid2"><a class="btn btn-sm" href="tel:${esc(phone)}">📞 اتصال</a><a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(O.waPhone(phone))}">💬 واتساب</a></div>
    </div>`;
    // كل تفصيلة في سطر: البند يمين والقيمة جنبه (لون الأرضية: أبيض، لون الكلام: أسود…)
    const specHTML = d => { d = String(d || ''); const k = d.indexOf(': '); return k > 0 && k < 45 ? `<div class="spec"><span>${esc(d.slice(0, k))}</span><b>${esc(d.slice(k + 2))}</b></div>` : `<small>${esc(d)}</small>`; };
    const itemsBox = sh => `<div class="box"><h3>الطلب بالتفصيل</h3>${sh.items.map(i => `<div class="item"><b>${esc(i.name)}${i.qty > 1 ? ` × ${i.qty}` : ''}</b>${(i.details || []).map(specHTML).join('')}</div>`).join('')}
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
        const imgs = imagesOf(sh.items, w && w.photo);
        const photoBox = w ? `<div class="box"><h3>صورة للشباب في الورشة</h3><div class="muted small">لو العميل بعتلك التصميم أو صورة على واتساب، ارفعها هنا والشباب هيشوفوها في الطلب.</div><label class="btn btn-sm">📷 ${w.photo ? 'غيّر الصورة' : 'ارفع صورة'}<input type="file" accept="image/*" id="workPhoto" hidden></label>${w.photo ? '<button class="btn btn-sm btn-red" type="button" data-act="photo-del">امسح الصورة</button>' : ''}</div>` : '';
        return `${sheetTop(esc(sh.ref || 'طلب'))}<div class="view">${gallery(imgs)}${photoBox}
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
            ${claim ? `<div class="note small">${claim.proof ? '⏳ قيد المراجعة — ' : ''}العميل كتب إنه حوّل ${esc(fmtDate(claim.at))}: «${esc(claim.note)}»</div>` : '<span class="muted small">العميل لسه مقالش إنه حوّل.</span>'}
            ${proofHTML(o)}
            <form data-form="deposit" style="display:grid; gap:8px">
                <div class="grid2">
                    <div class="field"><label>المبلغ اللي وصل</label><input class="input" name="amount" inputmode="decimal" required value="${esc(due)}"></div>
                    <div class="field"><label>وصل على</label><select class="input" name="method">${[...new Set(methods.map(mm => mm.label).concat(['فودافون كاش', 'إنستاباي']))].map(l => `<option>${esc(l)}</option>`).join('')}</select></div>
                </div>
                <div class="field"><label>من رقم / اسم اللي حوّل</label><input class="input" name="from" inputmode="tel" placeholder="الرقم اللي ظاهر عندك في التحويل" required></div>
                <label class="check"><input type="checkbox" name="seen" required> شفت الفلوس دي بنفسي في تطبيق المحفظة أو البنك بتاعي، والمبلغ والرقم مطابقين (مش من صورة العميل)</label>
                <button class="btn btn-green" type="submit">✔ العربون وصل — دخّله الورشة</button>
            </form>
            ${claim || (o.paymentProof && !o.paymentProof.rejectedAt) ? '<button class="btn btn-sm btn-red" type="button" data-act="proof-reject">✖ مالقيتش التحويل ده</button>' : ''}
        </div>`;
    }
    // صورة التحويل اللي العميل رفعها مع الطلب (صاحب الشغل بس اللي بيشوفها — مش دليل لوحدها)
    function proofHTML(o) {
        const arc = o.archive && o.archive.proof && /^https:\/\/drive\.google\.com\//.test(o.archive.proof.url || '') ? o.archive.proof : null;
        const drive = arc ? `<a class="small" href="${esc(arc.url)}" target="_blank" rel="noopener">صورة التحويل على جوجل درايف</a>` : '';
        const p = o.paymentProof || arc;
        if (!p || typeof p !== 'object') return '';
        const img = imgOk(p.image) ? `<div class="gallery"><a href="${esc(p.image)}" target="_blank" rel="noopener" data-img><img src="${esc(p.image)}" alt="صورة التحويل اللي العميل بعتها"><span class="cap">صورة التحويل من العميل</span></a></div>` : '';
        const line = [Number(p.amount) > 0 ? `قال إنه حوّل ${money(p.amount)}` : '', p.method ? `على ${esc(p.method)}` : '', p.from ? `من ${esc(p.from)}` : ''].filter(Boolean).join(' · ');
        return `<div style="display:grid; gap:6px">${img}${drive}${line ? `<div class="small">${line}</div>` : ''}
            ${p.rejectedAt ? `<div class="small" style="color:#ff8a80">✖ اتعلّم «مالقيتش التحويل» ${esc(fmtDate(p.rejectedAt))}</div>` : ''}
            <div class="muted small">الصورة لوحدها مش دليل. افتح المحفظة أو البنك بتوعك واتأكد إن المبلغ وصل فعلًا.</div></div>`;
    }

    function workSheetHTML(id) {
        const w = S.work[id]; if (!w) return '';
        const tasks = entries(S.tasks).filter(([, t]) => t.orderId === id && (isOwner() || t.assignee === S.uid));
        const steps = [['in_production', 'في التنفيذ'], ['ready', 'جاهز'], ['shipped', 'اتشحن']];
        return `${sheetTop(esc(w.ref || 'طلب'))}<div class="view">
            <div class="row">${statusPill(w.status)}<span class="muted small">${w.assigneeName ? `مع ${esc(w.assigneeName)} · ` : ''}${esc(fmtDate(w.activatedAt))}</span></div>
            ${gallery(imagesOf(w.items, w.photo))}
            <div class="box"><h3>الحالة</h3><div class="steps big">${steps.map(([s, l]) => `<button class="btn btn-sm ${w.status === s ? 'on' : ''}" type="button" data-act="work-status" data-status="${s}">${l}</button>`).join('')}</div>
                ${w.updatedBy ? `<span class="muted small">آخر تعديل: ${esc(w.updatedBy)} ${esc(ago(w.updatedAt))}</span>` : ''}</div>
            ${itemsBox({ items: w.items || [], notes: w.notes })}
            ${customerBox(w, w.phone)}
            ${tasks.length ? `<div class="box"><h3>المهام</h3>${tasks.map(([tid, t]) => taskRow(tid, t)).join('')}</div>` : ''}
            <div class="box"><h3>ورقة الطلب</h3>${docButtons('work')}</div>
        </div>`;
    }

    // ---------- التنبيهات والدليل والتنزيل ----------
    function alertsHTML() {
        const perm = 'Notification' in window ? Notification.permission : 'unsupported';
        return `${sheetTop('🔔 التنبيهات')}<div class="view">
            <div class="box"><h3>الرنة</h3>
                <div class="small">${isOwner() ? 'لما طلب جديد ييجي من الموقع أو من لينك، أو عميل يقول إنه حوّل العربون' : 'لما شغل جديد يدخل الورشة، أو صاحب الشغل يعملك مهمة'}، الموبايل هيرن ويهتز.</div>
                <div class="grid2"><button class="btn ${AL.sound ? 'btn-green' : ''}" type="button" data-act="sound-toggle">${AL.sound ? '🔊 الرنة شغالة' : '🔇 الرنة مقفولة'}</button><button class="btn" type="button" data-act="sound-test">▶️ جرّب الرنة</button></div>
                <div class="muted small">لو مش سامع حاجة: علّي صوت الموبايل، واتأكد إنه مش على الصامت.</div></div>
            <div class="box"><h3>إشعار على الموبايل</h3>
                ${perm === 'granted' ? '<div class="small" style="color:var(--green)">✔ الإشعارات شغالة</div>'
                : perm === 'denied' ? '<div class="warn">الإشعارات مقفولة للأبلكيشن ده. افتحها من إعدادات الموبايل ← التطبيقات ← المتصفح أو الأبلكيشن ← الإشعارات.</div>'
                : perm === 'unsupported' ? `<div class="muted small">${isIOS() && !isStandalone() ? 'على الآيفون: نزّل الأبلكيشن على الشاشة الرئيسية الأول، وافتحه من الأيقونة، وبعدين شغّل الإشعارات من هنا.' : 'المتصفح ده مش بيدعم الإشعارات.'}</div>`
                : '<button class="btn btn-gold btn-block" type="button" data-act="notif-on">🔔 شغّل الإشعارات</button>'}
                <div class="muted small">الإشعار بيظهر فوق في الموبايل لما الأبلكيشن شغال في الخلفية.</div></div>
            <div class="box"><h3>موبايل الورشة</h3>
                <div class="small">لو عندكم موبايل أو تابلت ثابت في الورشة: سيبه فاتح على الأبلكيشن وشغّل ده، الشاشة مش هتقفل وهيرن على كل طلب.</div>
                <button class="btn ${AL.wake ? 'btn-green' : ''}" type="button" data-act="wake-toggle">${AL.wake ? '☀️ الشاشة صاحية' : '🌙 خلّي الشاشة صاحية'}</button></div>
            <div class="note small">مهم: لو الأبلكيشن اتقفل خالص (اتشال من الخلفية)، الموبايل مش هيرن. خلّوه مفتوح، أو سيبوا موبايل الورشة فاتح عليه.</div>
        </div>`;
    }
    const step = (n, t, d) => `<div class="hstep"><span class="hn">${n}</span><div><b>${t}</b>${d ? `<div class="small muted">${d}</div>` : ''}</div></div>`;
    function helpHTML() {
        const steps = isOwner() ? [
            ['الطلب بيوصلك هنا ويرن', 'من الموقع (السلة، Open/Closed، اللايت بوكس، اللوحة الإرشادية) أو من لينك طلب بتبعته للعميل. بيظهر في «مستني العربون».'],
            ['اتفق مع العميل واطلب العربون', 'افتح الطلب ← اكتب السعر والعربون ← «ابعت رسالة» هتفتح واتساب برسالة جاهزة.'],
            ['اتأكد من العربون بنفسك', 'افتح فودافون كاش أو إنستاباي بتاعك وشوف الفلوس وصلت، مش صورة العميل. بعدين سجّل المبلغ، والطلب يدخل الورشة لوحده ويرن عند الشباب.'],
            ['وزّع الشغل', 'في الطلب اختار «مسؤول الورشة»، ومن «المهام» اعمل مهمة لأي حد بميعاد.'],
            ['تابع من الداشبورد', 'الشباب بيغيروا الحالة: في التنفيذ ← جاهز ← اتشحن، وإنت شايف كل حاجة والفلوس والمتأخر.'],
            ['الشحن', 'من شاشة الطلب: «نسخ لبوسطة» أو «طباعة / PDF» لورقة الطلب.']
        ] : [
            ['الشغل الجديد بيرن عندك', 'أي طلب صاحب الشغل يدخّله الورشة بيظهر في «الشغل». شغّل الرنة من 🔔.'],
            ['افتح الطلب واقرا كويس', 'المطلوب والمقاسات والألوان والملاحظات. لو فيه صورة تصميم هتلاقيها في الطلب.'],
            ['لما تبدأ', 'دوس «في التنفيذ».'],
            ['لما يخلص', 'دوس «جاهز» وصوّره وابعت الصورة لصاحب الشغل.'],
            ['لما يتسلم لبوسطة', 'دوس «اتشحن». ورقة الطلب وبيانات بوسطة موجودين في الطلب.'],
            ['مهامك', 'في «مهامي». علّم على المهمة لما تخلصها.']
        ];
        return `${sheetTop('إزاي الشغل ماشي')}<div class="view">
            <div class="box">${steps.map(([t, d], i) => step(i + 1, t, d)).join('')}</div>
            ${isOwner() ? '' : '<div class="note small">الأبلكيشن مش بيوريك أسعار ولا فلوس، ده طبيعي.</div>'}
            <div class="grid2"><button class="btn" type="button" data-act="open-alerts">🔔 شغّل الرنة</button>${isStandalone() ? '<button class="btn" type="button" data-act="close">تمام</button>' : '<button class="btn btn-gold" type="button" data-act="install">📲 نزّل الأبلكيشن</button>'}</div>
        </div>`;
    }
    function installHTML() {
        return `${sheetTop('📲 نزّل الأبلكيشن')}<div class="view">
            <div class="box"><h3>${isIOS() ? 'على الآيفون (من سفاري)' : 'على أندرويد (من كروم)'}</h3>
                ${isIOS() ? step(1, 'افتح www.fakret5shba.com/m من سفاري', 'لازم سفاري، مش كروم.') + step(2, 'دوس زرار المشاركة', 'المربع اللي طالع منه سهم ↑ تحت الشاشة.') + step(3, 'اختار «إضافة إلى الشاشة الرئيسية»', 'وبعدين «إضافة».') + step(4, 'افتح الأبلكيشن من الأيقونة', 'وادخل مرة واحدة، وشغّل الرنة من 🔔.')
                : step(1, 'افتح www.fakret5shba.com/m من كروم', '') + step(2, 'دوس ⋮ فوق على الشمال', '') + step(3, 'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»', '') + step(4, 'افتح الأبلكيشن من الأيقونة', 'وادخل مرة واحدة، وشغّل الرنة من 🔔.')}
            </div>
            <div class="muted small">${isIOS() ? 'على أندرويد: من كروم ← ⋮ ← «تثبيت التطبيق».' : 'على الآيفون: من سفاري ← زرار المشاركة ← «إضافة إلى الشاشة الرئيسية».'}</div>
        </div>`;
    }
    const memberMsg = m => `أهلًا ${m.name}! ده أبلكيشن الشغل بتاع فكرة خشبة:\n${CFG.siteUrl}/m\n\nاسم المستخدم: ${m.username}\nالباسورد: ${m.password}\n\n1) افتح اللينك من كروم (أندرويد) أو سفاري (آيفون) وادخل.\n2) نزّله على الشاشة الرئيسية (الأبلكيشن هيقولك إزاي).\n3) شغّل الرنة من 🔔 عشان الموبايل يرن لما شغل جديد يدخل الورشة.`;
    const linkMsg = m => `أهلًا ${m.name}! ده لينك دخولك على أبلكيشن الشغل بتاع فكرة خشبة:\n${m.link}\n\nافتحه من موبايلك مرة واحدة وهيدخلك على طول من غير باسورد، وبعدين نزّل الأبلكيشن على الشاشة الرئيسية وشغّل الرنة من 🔔.`;
    function memberLinkHTML(m) {
        return `${sheetTop('لينك دخول ✔')}<div class="view">
            <div class="box"><div class="name">${esc(m.name)}</div>
                <div class="input" dir="ltr" style="word-break:break-all">${esc(m.link)}</div>
                <div class="muted small">اللينك بيدخّله مرة واحدة على موبايل واحد (صالح 48 ساعة لو ما اتفتحش). الحساب نفسه دايم لحد ما إنت تقفله.</div>
                <div class="grid2"><button class="btn btn-green" type="button" data-act="link-share-member">💬 ابعتهوله</button><button class="btn" type="button" data-act="link-copy-member">📋 انسخ</button></div></div>
            <button class="btn" type="button" data-act="close">تمام</button></div>`;
    }
    function teamSetupHTML() {
        return `${sheetTop('عمل الحسابات لسه مقفول')}<div class="view">
            <div class="note small">عمل حسابات جديدة مقفول في إعدادات Firebase. لما يتفتح، الشباب يعملوا حساباتهم بنفسهم من <b dir="ltr">fakret5shba.com/app</b> وإنت توافق عليهم من «الفريق».</div>
            <div class="box">${step(1, 'قول لـ Claude: «فعّل حسابات الشباب»', 'وافتح اللابتوب على أبلكيشن Claude، وهو يفعّلها من غير ما تعمل حاجة.')}
                ${step(2, 'ابعت للشباب لينك الأبلكيشن', 'كل واحد يعمل حسابه، وتوصلك رنة توافق عليه.')}</div>
            <button class="btn" type="button" data-act="close">تمام</button></div>`;
    }
    function memberDoneHTML(m) {
        return `${sheetTop('الحساب جاهز ✔')}<div class="view">
            <div class="box"><div class="name">${esc(m.name)}</div><dl class="kv"><dt>اسم المستخدم</dt><dd dir="ltr" style="text-align:right">${esc(m.username)}</dd><dt>الباسورد</dt><dd dir="ltr" style="text-align:right">${esc(m.password)}</dd></dl>
                <div class="muted small">ابعتله الرسالة دي على واتساب، فيها اللينك والدخول وإزاي ينزّل الأبلكيشن.</div>
                <div class="grid2"><button class="btn btn-green" type="button" data-act="member-share">💬 ابعتله الرسالة</button><button class="btn" type="button" data-act="member-copy">📋 انسخ الرسالة</button></div></div>
            <button class="btn" type="button" data-act="close">تمام</button>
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
    // سجل اللي الشباب بيعملوه (صاحب الشغل بس اللي يقراه). لو فشل مايوقفش الشغل.
    function logActivity(what, ref) {
        if (isOwner() || !S.uid || !S.me) return;
        const entry = { uid: S.uid, name: String(S.me.name || '').slice(0, 40), what: String(what).slice(0, 140), at: Date.now() };
        if (ref) entry.ref = String(ref).slice(0, 40);
        try { db.ref('activity').push(entry).catch(() => { }); } catch (e) { }
    }
    async function teamSetStatus(id, status) {
        const w = S.work[id], now = Date.now();
        const up = {
            [`work/${id}/status`]: status, [`work/${id}/statusHistory/${status}`]: now, [`work/${id}/updatedAt`]: now, [`work/${id}/updatedBy`]: S.me.name,
            [`orders/${id}/status`]: status, [`orders/${id}/statusHistory/${status}`]: now, [`orders/${id}/statusFlags`]: O.statusUpdates(status).statusFlags, [`orders/${id}/orderState`]: 'active'
        };
        if (w.ref && w.hasTracking) { up[`tracking/${w.ref}/status`] = status; up[`tracking/${w.ref}/history/${status}`] = now; up[`tracking/${w.ref}/updatedAt`] = now; }
        await db.ref().update(up);
        logActivity('غيّر حالة الطلب لـ «' + ((O.statusById(status) || {}).label || status) + '»', w.ref);
    }

    // ---------- الأفعال ----------
    document.addEventListener('click', async e => {
        const t = e.target;
        const chip = t.closest('[data-filter]'); if (chip) { S.filter = chip.dataset.filter; render(); return; }
        const oc = t.closest('[data-open-order]'); if (oc) { openSheet({ kind: 'order', id: oc.dataset.openOrder }); return; }
        const wc = t.closest('[data-open-work]'); if (wc) { openSheet({ kind: 'work', id: wc.dataset.openWork }); return; }
        const tl = t.closest('[data-task-order]'); if (tl && !t.closest('input')) { e.preventDefault(); const id = tl.dataset.taskOrder; if (isOwner() && S.orders[id]) openSheet({ kind: 'order', id }); else if (S.work[id]) openSheet({ kind: 'work', id }); return; }
        const go = t.closest('[data-go]'); if (go) { e.preventDefault(); const [tab, f] = go.dataset.go.split(':'); S.tab = tab; S.filter = f || (tab === 'orders' ? 'waiting' : 'active'); S.q = ''; render(); window.scrollTo(0, 0); return; }
        const a = t.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act, open = S.open || {}, id = open.id;
        try {
            if (act === 'close') back();
            else if (act === 'sound-toggle') { AL.sound = !AL.sound; LS.set('fk_sound', AL.sound ? '1' : '0'); if (AL.sound) { audioCtx(); setTimeout(chime, 120); } renderSheet(); updateSoundHint(); }
            else if (act === 'sound-test') { if (!AL.sound) { AL.sound = true; LS.set('fk_sound', '1'); } audioCtx(); setTimeout(() => { if (!chime()) toast('الصوت لسه مش شغال — دوس تاني', 3000); updateSoundHint(); }, 150); try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (er) { } renderSheet(); }
            else if (act === 'notif-on') {
                const p = await Notification.requestPermission();
                if (p === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('فكرة خشبة', { body: 'الإشعارات شغالة ✔', icon: '/assets/img/brand/logo-192.png', tag: 'fk-test' })).catch(() => { });
                renderSheet();
            }
            else if (act === 'wake-toggle') { AL.wake = !AL.wake; LS.set('fk_wake', AL.wake ? '1' : '0'); if (AL.wake) { if (!(await keepAwake())) toast('الموبايل ده مش بيسمح — خلّي قفل الشاشة على «أبدًا» من الإعدادات', 5000); } else if (AL.lock) { AL.lock.release().catch(() => { }); AL.lock = null; } renderSheet(); }
            else if (act === 'open-alerts') { S.open = { kind: 'alerts' }; renderSheet(); }
            else if (act === 'install') {
                if (installEvt) { installEvt.prompt(); const ch = await installEvt.userChoice.catch(() => null); installEvt = null; if (ch && ch.outcome === 'accepted') toast('بيتنزل ✔'); render(); }
                else if (S.open) { S.open = { kind: 'install' }; renderSheet(); } else openSheet({ kind: 'install' });
            }
            else if (act === 'proof-reject') {
                const o = S.orders[id]; if (!o) return;
                if (!confirm('مالقيتش التحويل ده في المحفظة؟ العميل هيشوف إننا مالقيناش الفلوس ويكلمنا.')) return;
                const msg = 'مالقيناش التحويل بالبيانات اللي بعتها. كلمنا واتساب ومعاك صورة التحويل ورقم الطلب.';
                const up = { [`orders/${id}/customerMessage`]: msg };
                if (o.paymentProof) up[`orders/${id}/paymentProof/rejectedAt`] = Date.now();
                await db.ref().update(up);
                await syncTracking(Object.assign({}, o, { customerMessage: msg }), { depositClaim: null, message: msg });
                toast('اتعلّم إن التحويل ماوصلش، والعميل هيشوف رسالة يكلمك', 3500); renderSheet();
            }
            else if (act === 'photo-del') { if (confirm('تمسح صورة الورشة؟')) { await db.ref('work/' + id + '/photo').remove(); toast('اتمسحت'); } }
            else if (act === 'install-hide') { LS.set('fk_inst_hide', '1'); render(); }
            else if (act === 'member-share') window.open('https://wa.me/?text=' + encodeURIComponent(memberMsg(S.open)), '_blank', 'noopener');
            else if (act === 'member-copy') copy(memberMsg(S.open));
            else if (act === 'member-pass') {
                const uid = a.dataset.uid, m = S.team[uid]; if (!m) return;
                const pw = prompt(`الباسورد الجديد لـ ${m.name} (6 حروف أو أكتر):`); if (pw == null) return;
                if (pw.trim().length < 6) { toast('الباسورد لازم 6 حروف أو أكتر'); return; }
                try { await teamApi({ action: 'password', uid, password: pw.trim() }); }
                catch (er) { if (er.code === 'not-configured') { openSheet({ kind: 'team-setup' }); return; } throw er; }
                openSheet({ kind: 'member-done', name: m.name, username: m.username, password: pw.trim() });
            }
            else if (act === 'member-link') {
                const uid = a.dataset.uid, m = S.team[uid]; if (!m) return;
                let r; try { r = await teamApi({ action: 'invite', uid }); }
                catch (er) { if (er.code === 'not-configured') { openSheet({ kind: 'team-setup' }); return; } throw er; }
                openSheet({ kind: 'member-link', name: m.name, link: r.link });
            }
            else if (act === 'link-share-member') window.open('https://wa.me/?text=' + encodeURIComponent(linkMsg(S.open)), '_blank', 'noopener');
            else if (act === 'link-copy-member') copy(linkMsg(S.open));
            else if (act === 'req-ok') {
                const uid = a.dataset.uid, r = (S.requests || {})[uid]; if (!r) return;
                await db.ref().update({ ['team/' + uid]: { name: String(r.name || 'فريق').slice(0, 40), username: String(r.username || '').slice(0, 30), active: true, createdAt: Date.now() }, ['teamRequests/' + uid]: null });
                toast(`${r.name} بقى معاك في الأبلكيشن ✔`, 3500);
            }
            else if (act === 'req-no') {
                const uid = a.dataset.uid, r = (S.requests || {})[uid]; if (!r) return;
                if (!confirm(`ترفض طلب ${r.name}؟`)) return;
                await db.ref('teamRequests/' + uid).remove(); toast('اترفض');
            }
            else if (act === 'app-share') window.open('https://wa.me/?text=' + encodeURIComponent('ده لينك أبلكيشن الشغل بتاع فكرة خشبة:\nhttps://fakret5shba.com/app\n\nافتحه من موبايلك ودوس «من الشباب وأول مرة؟ اعمل حسابك»، وأنا هوافق عليك. وبعدها نزّله على الشاشة الرئيسية من قايمة المتصفح ← «تثبيت التطبيق».'), '_blank', 'noopener');
            else if (act === 'app-copy') copy('https://fakret5shba.com/app');
            else if (act === 'new-manual') { S.mo = { n: 1, photos: {} }; openSheet({ kind: 'order-new' }); }
            else if (act === 'mo-add-item') {
                const box = $('#moItems'); if (!box) return;
                const i = S.mo.n++; box.insertAdjacentHTML('beforeend', moItemHTML(i));
                const el = box.querySelector(`[data-mo-item="${i}"] input`); if (el) el.focus();
            }
            else if (act === 'mo-del-item') { const el = document.querySelector(`[data-mo-item="${a.dataset.i}"]`); if (el) { el.remove(); delete S.mo.photos[a.dataset.i]; moTotals(); } }
            else if (act === 'mo-photo-del') { const i = a.dataset.i, k = Number(a.dataset.k); (S.mo.photos[i] || []).splice(k, 1); moThumbs(i); }
            else if (act === 'mo-wa') { const d = S.open; window.open(O.waLinkTo(d.phone, moCustomerMsg(d)), '_blank', 'noopener'); }
            else if (act === 'mo-open') { const d = S.open; S.open = { kind: 'order', id: d.id }; renderSheet(); }
            else if (act === 'mo-again') { S.mo = { n: 1, photos: {} }; S.open = { kind: 'order-new' }; renderSheet(); }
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
            else if (act === 'member-activity') { const uid = a.dataset.uid; if (S.team[uid]) openSheet({ kind: 'member-activity', uid }); }
            else if (act === 'member-delete') {
                const uid = a.dataset.uid, m = S.team[uid]; if (!m) return;
                if (!confirm(`تمسح حساب ${m.name} خالص؟ مش هيقدر يدخل تاني، والحساب مش هيرجع. لو عايز توقفه بس، دوس «اقفل الحساب».`)) return;
                try { await teamApi({ action: 'delete', uid }); }
                catch (er) { if (er.code === 'not-configured') { openSheet({ kind: 'team-setup' }); return; } throw er; }
                toast(`حساب ${m.name} اتمسح ✔`, 3500);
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
            const task = S.tasks[tid] || {};
            await db.ref('tasks/' + tid).update({ status: done ? 'done' : 'todo', doneAt: done ? Date.now() : null, doneBy: done ? S.me.name : null })
                .then(() => logActivity((done ? 'خلّص المهمة: ' : 'رجّع المهمة لسه: ') + (task.title || ''), task.orderRef), () => { t.checked = !done; toast('ماتحفظش'); });
        }
        if (t.id === 'taskWho') { S.taskWho = t.value; render(); }
        if (t.matches('[data-mo-photo]') && t.files && t.files.length && S.mo) {
            const i = t.dataset.moPhoto, list = S.mo.photos[i] = S.mo.photos[i] || [];
            const files = [...t.files].slice(0, Math.max(0, 2 - list.length)); t.value = '';
            if (!files.length) { toast('صورتين بالكتير لكل قطعة'); return; }
            toast('بنجهز الصور…', 1500);
            for (const f of files) { try { list.push(await photoFromFile(f)); } catch (er) { toast('صورة منهم مانفعتش'); } }
            moThumbs(i);
        }
        if (t.name === 'delivery' && $('#moShip')) $('#moShip').hidden = t.value !== 'ship';
        if (t.id === 'workPhoto' && S.open && t.files && t.files[0]) {
            const id = S.open.id; toast('بنجهز الصورة…');
            try { const url = await photoFromFile(t.files[0]); await db.ref('work/' + id + '/photo').set(url); toast('الصورة وصلت للورشة ✔'); }
            catch (er) { console.warn(er); toast('الصورة ماترفعتش — جرّب صورة تانية'); }
        }
    });
    // لو بتكتب في فورم جوه شاشة الطلب، التحديثات اللي جاية من قاعدة البيانات متمسحش اللي كتبته
    document.addEventListener('input', e => { if (e.target.closest('#sheet form')) S.editing = true; if (e.target.closest('[data-form="manual-order"]')) moTotals(); });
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
            } else if (kind === 'manual-order') {
                await saveManualOrder(f);
            } else if (kind === 'member') {
                const nm = String(d.name || '').trim(), un = String(d.username || '').trim().toLowerCase(), pw = String(d.password || '');
                try { await teamApi({ action: 'create', name: nm, username: un, password: pw }); }
                catch (er) { if (er.code === 'not-configured') await addMember(nm, un, pw); else throw er; }
                S.editing = false; S.open = { kind: 'member-done', name: nm, username: un, password: pw }; renderSheet();
            }
        } catch (err) {
            console.warn(err);
            const code = (err && err.code) || '';
            if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') { S.editing = false; S.open = { kind: 'team-setup' }; renderSheet(); return; }
            toast(code === 'auth/email-already-in-use' || code === 'username-taken' ? 'اسم المستخدم ده موجود قبل كده — اختار اسم تاني'
                : code === 'auth/weak-password' || code === 'weak-password' ? 'الباسورد لازم 6 حروف أو أكتر'
                : code === 'auth/invalid-email' || code === 'bad-username' ? 'اسم المستخدم بالإنجليزي من غير مسافات (3 حروف أو أكتر)'
                : code === 'auth/network-request-failed' ? 'مفيش إنترنت — اتأكد من النت وجرب تاني'
                : code === 'not-owner' ? 'الحساب ده مش حساب صاحب الشغل' : `ماتحفظش (${code || 'خطأ'}) — جرّب تاني`, 4500);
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
    // ---------- أوردر جديد من الورشة / التليفون / الواتساب ----------
    const CHANNELS = ['الورشة', 'واتساب', 'تليفون', 'فيسبوك', 'إنستجرام', 'تاني'];
    const GOVS = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الشرقية', 'الدقهلية', 'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح', 'شمال سيناء', 'جنوب سيناء'];
    const numOf = v => { const n = parseFloat(String(v || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };
    function moItemHTML(i) {
        return `<div class="box mo-item" data-mo-item="${i}">
            <div class="row"><b class="grow">القطعة ${i + 1}</b>${i ? `<button class="btn btn-sm" type="button" data-act="mo-del-item" data-i="${i}" aria-label="امسح القطعة">✕</button>` : ''}</div>
            <div class="field"><label>إيه المطلوب؟ *</label><input class="input" name="it_desc_${i}" maxlength="120" placeholder="مثلًا: لوحة Open/Closed، يافطة نيون، لوجو 3D"></div>
            <div class="grid2"><div class="field"><label>العدد</label><input class="input" name="it_qty_${i}" type="number" inputmode="numeric" min="1" value="1"></div>
                <div class="field"><label>سعر القطعة</label><input class="input" name="it_price_${i}" inputmode="decimal" placeholder="ج.م"></div></div>
            <div class="grid2"><div class="field"><label>المقاس</label><input class="input" name="it_size_${i}" maxlength="60" placeholder="مثلًا 60×20 سم"></div>
                <div class="field"><label>الخامة واللون</label><input class="input" name="it_mat_${i}" maxlength="80" placeholder="أكريليك أسود، كتابة دهبي"></div></div>
            <div class="field"><label>الكلام بالظبط وكل التفاصيل</label><textarea class="input" name="it_det_${i}" rows="3" maxlength="600" placeholder="الكلام اللي هيتكتب بالظبط، الخط، الإضاءة، التثبيت، أي حاجة"></textarea></div>
            <div class="field"><label>صور القطعة (لحد صورتين)</label><label class="btn btn-sm" style="justify-self:start">📷 صوّر أو اختار من المعرض<input type="file" accept="image/*" data-mo-photo="${i}" multiple hidden></label><div class="mo-thumbs" id="moThumbs${i}"></div></div>
        </div>`;
    }
    function moThumbs(i) {
        const el = $('#moThumbs' + i); if (!el) return;
        el.innerHTML = (S.mo.photos[i] || []).map((src, k) => `<span style="position:relative"><img src="${esc(src)}" alt=""><button class="btn btn-sm" type="button" data-act="mo-photo-del" data-i="${i}" data-k="${k}" style="position:absolute;top:2px;left:2px;padding:0 6px">✕</button></span>`).join('');
    }
    function moItems(f) {
        return [...f.querySelectorAll('[data-mo-item]')].map(el => {
            const i = el.dataset.moItem, g = n => (f.elements[`it_${n}_${i}`] || {}).value || '';
            return { i, desc: g('desc').trim(), qty: Math.max(1, parseInt(g('qty')) || 1), price: numOf(g('price')), size: g('size').trim(), mat: g('mat').trim(), det: g('det').trim(), photos: (S.mo.photos[i] || []).slice(0, 2) };
        });
    }
    function moTotals() {
        const f = document.querySelector('[data-form="manual-order"]'); if (!f || !S.mo) return;
        const sum = moItems(f).reduce((a, x) => a + x.qty * x.price, 0);
        const total = numOf(f.elements.total.value) || sum, ship = f.elements.delivery.value === 'ship' ? numOf(f.elements.shipping.value) : 0, dep = numOf(f.elements.deposit.value);
        $('#moSum').textContent = money(sum);
        $('#moRest').textContent = total ? `الإجمالي ${money(total + ship)} · اندفع ${money(dep)} · الباقي ${money(Math.max(0, total + ship - dep))}` : '';
    }
    function manualOrderHTML() {
        S.mo = S.mo || { n: 1, photos: {} };
        const team = entries(S.team).filter(([, m]) => m.active);
        return `${sheetTop('أوردر جديد')}<div class="view"><form data-form="manual-order" autocomplete="off" novalidate>
            <div class="note small">للأوردرات اللي جاتلك من الورشة أو التليفون أو الواتساب. هيبقى زي أوردرات الموقع بالظبط: يوصل للشباب بالصور والتفاصيل، والعميل يقدر يتابعه.</div>
            <div class="box"><h3>العميل</h3>
                <div class="field"><label>الاسم *</label><input class="input" name="name" maxlength="80"></div>
                <div class="field"><label>الموبايل *</label><input class="input" name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"></div>
                <div class="field"><label>الطلب جه منين؟</label><select class="input" name="channel">${CHANNELS.map(c => `<option>${c}</option>`).join('')}</select></div></div>
            <div id="moItems">${moItemHTML(0)}</div>
            <button class="btn btn-block" type="button" data-act="mo-add-item">＋ قطعة كمان</button>
            <div class="box"><h3>التسليم</h3>
                <label class="check"><input type="radio" name="delivery" value="pickup" checked> <span>استلام من الورشة</span></label>
                <label class="check"><input type="radio" name="delivery" value="ship"> <span>شحن مع بوسطة</span></label>
                <div id="moShip" hidden style="display:grid;gap:8px;margin-top:8px">
                    <div class="field"><label>المحافظة</label><select class="input" name="gov"><option value="">اختار</option>${GOVS.map(g => `<option>${g}</option>`).join('')}</select></div>
                    <div class="field"><label>العنوان بالتفصيل</label><input class="input" name="addr" maxlength="200" placeholder="المنطقة، الشارع، العمارة والدور"></div>
                    <div class="field"><label>مصاريف الشحن</label><input class="input" name="shipping" inputmode="decimal" placeholder="ج.م"></div></div>
                <div class="field" style="margin-top:8px"><label>محتاجها يوم</label><input class="input" type="date" name="needBy"></div></div>
            <div class="box"><h3>الحساب</h3>
                <dl class="kv"><dt>إجمالي القطع</dt><dd id="moSum">0 ج.م</dd></dl>
                <div class="field"><label>الإجمالي المتفق عليه (لو مختلف)</label><input class="input" name="total" inputmode="decimal" placeholder="سيبها فاضية = إجمالي القطع"></div>
                <div class="grid2"><div class="field"><label>العربون اللي اندفع</label><input class="input" name="deposit" inputmode="decimal" placeholder="0"></div>
                    <div class="field"><label>اتدفع إزاي</label><select class="input" name="method"><option>كاش</option><option>فودافون كاش</option><option>إنستاباي</option></select></div></div>
                <div class="muted small" id="moRest"></div>
                <div class="muted small">لو كتبت عربون، الأوردر هيدخل الورشة على طول.</div></div>
            ${team.length ? `<div class="box"><h3>مين هيشتغل عليه؟</h3><select class="input" name="who"><option value="">بعدين</option>${team.map(([uid, m]) => `<option value="${esc(uid)}">${esc(m.name)}</option>`).join('')}</select></div>` : ''}
            <div class="box"><div class="field"><label>ملاحظات</label><textarea class="input" name="notes" rows="2" maxlength="400" placeholder="أي حاجة الشباب لازم يعرفوها"></textarea></div></div>
            <button class="btn btn-gold btn-block" type="submit">✔ سجّل الأوردر</button>
        </form></div>`;
    }
    async function saveManualOrder(f) {
        const v = n => String((f.elements[n] || {}).value || '').trim();
        const name = v('name'), phone = O.normPhone(v('phone'));
        if (name.length < 2) { toast('اكتب اسم العميل'); f.elements.name.focus(); return; }
        if (!/^01[0125]\d{8}$/.test(phone)) { toast('اكتب موبايل العميل صح (11 رقم)'); f.elements.phone.focus(); return; }
        const items = moItems(f).filter(x => x.desc || x.det || x.photos.length);
        if (!items.length || items.some(x => !x.desc)) { toast('اكتب المطلوب في كل قطعة'); return; }
        const ship = v('delivery') === 'ship';
        if (ship && (!v('gov') || v('addr').length < 4)) { toast('اكتب المحافظة والعنوان للشحن'); return; }
        const sum = items.reduce((a, x) => a + x.qty * x.price, 0), total = numOf(v('total')) || sum, dep = numOf(v('deposit'));
        const now = Date.now(), ref = O.makeRef(), id = db.ref('orders').push().key;
        const cartItems = items.map((x, n) => ({
            name: x.desc.slice(0, 120), qty: x.qty,
            image: x.photos[0] || null, imageLabel: items.length > 1 ? `القطعة ${n + 1}` : 'صورة القطعة', imageBack: x.photos[1] || null, imageBackLabel: 'صورة تانية',
            specs: [x.size ? { k: 'المقاس', v: x.size } : null, x.mat ? { k: 'الخامة واللون', v: x.mat } : null, x.det ? { k: 'التفاصيل', v: x.det } : null, x.price ? { k: 'سعر القطعة', v: money(x.price) } : null].filter(Boolean),
            priceText: x.price ? String(x.price * x.qty) : '', finalPrice: x.price * x.qty
        }));
        const who = v('who'), m = who ? S.team[who] : null;
        let order = {
            orderRef: ref, customerName: name.slice(0, 80), customerPhone: phone,
            governorate: ship ? v('gov') : 'استلام من الورشة', address: ship ? `${v('gov')} — ${v('addr').slice(0, 200)}` : 'استلام من الورشة',
            cartItems, totalPrice: total || 0, subTotal: total || 0, shippingFee: ship && v('shipping') ? numOf(v('shipping')) : null,
            note: [v('notes'), v('needBy') ? `محتاجها يوم: ${v('needBy')}` : '', `الطلب جه من: ${v('channel')}`].filter(Boolean).join(' — ').slice(0, 600),
            needBy: v('needBy') || null, channel: v('channel'), delivery: ship ? 'ship' : 'pickup',
            timestamp: now, orderState: 'active', status: 'new', statusHistory: { new: now }, source: 'workshop-manual', createdBy: OWNER_NAME
        };
        const st = dep > 0 ? 'deposit_paid' : 'new';
        if (dep > 0) {
            order = nestPatch(order, O.statusUpdates(st, now));
            order.paid = dep; order.depositAmount = dep;
            order.payments = { [db.ref().push().key]: { amount: dep, method: v('method').slice(0, 30), from: 'في الورشة', at: now, checkedBy: OWNER_NAME } };
        }
        const up = { ['orders/' + id]: order };
        const hasTracking = await syncTracking(order, {});
        if (dep > 0) up['work/' + id] = Object.assign(O.workEntry(order, now), { status: st, hasTracking, assignee: who || null, assigneeName: m ? m.name : null });
        await db.ref().update(up);
        S.editing = false; S.mo = null;
        S.open = { kind: 'mo-done', id, ref, name, phone, total: total + (order.shippingFee || 0), dep, st };
        renderSheet(); toast('الأوردر اتسجل ✔');
    }
    const moCustomerMsg = d => `أهلًا ${d.name} 👋\nطلبك اتسجل عند فكرة خشبة ✔\nرقم الطلب: ${d.ref}${d.total ? `\nالإجمالي: ${money(d.total)}` : ''}${d.dep ? `\nاندفع: ${money(d.dep)}\nالباقي: ${money(Math.max(0, d.total - d.dep))}` : ''}\n\nتابع طلبك من هنا:\n${CFG.siteUrl || 'https://fakret5shba.com'}/track?ref=${d.ref}`;
    function moDoneHTML(d) {
        return `${sheetTop('الأوردر اتسجل ✔')}<div class="view">
            <div class="box"><div class="name">${esc(d.name)}</div><dl class="kv"><dt>رقم الطلب</dt><dd dir="ltr" style="text-align:right">${esc(d.ref)}</dd>${d.total ? `<dt>الإجمالي</dt><dd>${money(d.total)}</dd>` : ''}<dt>العربون</dt><dd>${money(d.dep || 0)}</dd><dt>الحالة</dt><dd>${d.st === 'deposit_paid' ? 'دخل الورشة' : 'مستني العربون'}</dd></dl>
                <div class="muted small">ابعت للعميل رقم الطلب ولينك المتابعة على واتساب.</div>
                <button class="btn btn-green btn-block" type="button" data-act="mo-wa">💬 ابعت للعميل على واتساب</button></div>
            <div class="grid2"><button class="btn" type="button" data-act="mo-open">🧾 افتح الأوردر</button><button class="btn" type="button" data-act="mo-again">➕ أوردر تاني</button></div>
            <button class="btn" type="button" data-act="close">تمام</button></div>`;
    }

    function teamView() {
        const members = entries(S.team).sort((a, b) => (a[1].createdAt || 0) - (b[1].createdAt || 0));
        const reqs = entries(S.requests || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
        return `${reqs.length ? `<div class="box"><h3>👋 طلبات انضمام (${reqs.length})</h3>${reqs.map(([uid, r]) => `<div class="req"><div class="grow"><b>${esc(r.name || '')}</b><div class="muted small" dir="ltr" style="text-align:right">${esc(r.username || '')}</div></div><button class="btn btn-sm btn-green" type="button" data-act="req-ok" data-uid="${esc(uid)}">✔ وافق</button><button class="btn btn-sm" type="button" data-act="req-no" data-uid="${esc(uid)}">ارفض</button></div>`).join('')}</div>` : ''}
            <div class="box"><h3>إزاي تضيف حد من الشباب؟</h3><div class="small">ابعتله اللينك ده: <b dir="ltr">fakret5shba.com/app</b><br>يفتحه من موبايله ويدوس «من الشباب وأول مرة؟ اعمل حسابك»، وبعدين توافق عليه من هنا. أو دوس «＋ ضيف حد» وتعمله الحساب بنفسك.</div>
                <div class="grid2" style="margin-top:8px"><button class="btn btn-green btn-sm" type="button" data-act="app-share">💬 ابعت اللينك</button><button class="btn btn-sm" type="button" data-act="app-copy">📋 انسخ</button></div></div>
            <div class="note small">كل واحد من الشباب ليه حساب دايم باسمه. بيشوف طلبات الورشة ومهامه بس، ومش بيشوف أي أسعار أو فلوس. لو حد ساب الشغل اقفل حسابه، وبيتقفل في نفس اللحظة.</div>
            ${members.length ? members.map(([uid, m]) => {
                const open = entries(S.tasks).filter(([, t]) => t.assignee === uid && t.status !== 'done').length;
                return `<div class="box"><div class="row"><div class="grow"><div class="name">${esc(m.name)}</div><div class="muted small" dir="ltr" style="text-align:right">${esc(m.username || '')}</div></div>
                    <span class="pill ${m.active ? 'shipped' : 'canceled'}">${m.active ? 'شغال' : 'مقفول'}</span></div>
                    <div class="muted small">مهام مفتوحة: ${open}</div>
                    <div class="actions">${m.username ? `<button class="btn btn-sm" type="button" data-act="member-pass" data-uid="${esc(uid)}">🔑 باسورد جديد</button>` : ''}<button class="btn btn-sm" type="button" data-act="member-link" data-uid="${esc(uid)}">📩 لينك دخول</button>
                    <button class="btn btn-sm" type="button" data-act="member-activity" data-uid="${esc(uid)}">📋 اللي عمله</button>
                    <button class="btn btn-sm full ${m.active ? 'btn-red' : ''}" type="button" data-act="member-toggle" data-uid="${esc(uid)}">${m.active ? 'اقفل الحساب' : 'افتح الحساب تاني'}</button>
                    <button class="btn btn-sm full" type="button" data-act="member-delete" data-uid="${esc(uid)}">🗑 امسح الحساب خالص</button></div></div>`;
            }).join('') : '<div class="empty">لسه مفيش حد من الشباب</div>'}
            <button class="btn btn-gold fab" type="button" data-act="new-member">＋ ضيف حد</button>`;
    }
    function memberActivityHTML(uid) {
        const m = S.team[uid] || {};
        const list = entries(S.activity).filter(([, a]) => a && a.uid === uid).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 80);
        return `${sheetTop('اللي عمله ' + esc(m.name || ''))}<div class="view">
            <div class="note small">هنا كل اللي ${esc(m.name || 'الشاب')} عمله في الأبلكيشن: دخوله، وتغيير حالة الطلبات، والمهام اللي خلّصها. الباسورد نفسه محدش يقدر يشوفه، بس تقدر تعمله باسورد جديد.</div>
            ${list.length ? list.map(([, a]) => `<div class="box"><div class="row"><span class="grow">${esc(a.what)}</span>${a.ref ? `<span class="ref">${esc(a.ref)}</span>` : ''}</div><div class="muted small">${esc(ago(a.at))}</div></div>`).join('') : '<div class="empty">لسه مفيش حاجة متسجلة. السجل بيبدأ من أول مرة يدخل بعد التحديث ده.</div>'}
            <button class="btn" type="button" data-act="close">رجوع</button></div>`;
    }
    const memberFormHTML = () => `${sheetTop('حساب جديد')}<div class="view"><form data-form="member" class="box" autocomplete="off">
        <div class="field"><label>الاسم</label><input class="input" name="name" required maxlength="40" placeholder="مثلًا: محمود"></div>
        <div class="field"><label>اسم المستخدم (إنجليزي من غير مسافات)</label><input class="input" name="username" required pattern="[A-Za-z0-9._-]{3,30}" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="mahmoud"></div>
        <div class="field"><label>الباسورد (6 حروف أو أكتر)</label><input class="input" name="password" required minlength="6" autocomplete="new-password" dir="ltr"></div>
        <div class="note small">الحساب دايم لحد ما إنت تقفله من هنا. بعد ما تعمله هيطلعلك رسالة جاهزة تبعتهاله واتساب فيها كل حاجة.</div>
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
            <div class="p-box"><h3>المطلوب</h3>${sh.items.map(i => `<div class="p-item"><b>${esc(i.name)}${i.qty > 1 ? ` × ${i.qty}` : ''}</b>${(() => { const ims = picsOf(i).filter(x => x && imgOk(x.src)).slice(0, 2); return ims.length ? `<div class="p-imgs">${ims.map(im => `<figure class="p-img"><img src="${esc(im.src)}" alt="">${im.label ? `<figcaption>${esc(im.label)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''; })()}${(i.details || []).map(d => { d = String(d || ''); const k = d.indexOf(': '); return k > 0 && k < 45 ? `<div class="p-spec"><span>${esc(d.slice(0, k))}:</span> <b>${esc(d.slice(k + 2))}</b></div>` : `<small>${esc(d)}</small>`; }).join('')}</div>`).join('')}
                ${sh.notes ? `<div class="p-item"><b>ملاحظات:</b> ${esc(sh.notes)}</div>` : ''}</div>
            ${withPrices && sh.priced ? `<div class="p-box"><h3>الحساب</h3>الإجمالي: ${money(m.items)}${m.shipping != null ? ` · الشحن: ${money(m.shipping)}` : ''}<br>اندفع: ${money(m.paid)} · الباقي: ${money(m.remaining)}</div>` : ''}
            <div class="p-box"><h3>بيانات الشحن (بوسطة)</h3>${esc(O.bostaText(sh)).replace(/\n/g, '<br>')}</div>
            <div style="margin-top:14pt">اللي نفّذ: ____________ &nbsp; اتراجع: ____________</div>`;
        setTimeout(() => window.print(), 50);
    }

    // ---------- يشتغل زي أبلكيشن (يتثبت على الشاشة) ----------
    if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('/m-sw.js', { scope: '/m' }).catch(() => { }); });
})();
