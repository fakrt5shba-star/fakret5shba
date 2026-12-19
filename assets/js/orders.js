// فكرة خشبة — حالات الطلب، العربون، الشحن، رسائل واتساب للعميل، وسجل تتبع الطلب
// مشترك بين الموقع (store.js) وصفحة "تابع طلبك" (track.html) ولوحة الإدارة (admin.html)
// القيم اللي بتتغير (نسبة العربون، طرق الدفع، الشحن، مدة التنفيذ) في config.js → orders
(function (root) {
    const CFG = root.FK_CONFIG || {};
    const OC = CFG.orders || {};
    const O = root.FK_ORDERS = {};

    const money = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ج.م';
    O.money = money;

    // ---------- حالات الطلب ----------
    O.STATUSES = [
        { id: 'new', label: 'طلب جديد', icon: 'fa-inbox', customer: 'استلمنا طلبك، وهنكلمك قريب نأكد التفاصيل والسعر.' },
        { id: 'confirmed', label: 'اتأكد', icon: 'fa-circle-check', customer: 'اتفقنا على التفاصيل والسعر. مستنيين العربون عشان نبدأ التنفيذ.' },
        { id: 'deposit_paid', label: 'العربون اتدفع', icon: 'fa-wallet', customer: 'وصلنا العربون، وطلبك داخل التنفيذ.' },
        { id: 'in_production', label: 'في التنفيذ', icon: 'fa-screwdriver-wrench', customer: 'طلبك بيتنفذ دلوقتي في الورشة.' },
        { id: 'ready', label: 'جاهز', icon: 'fa-camera', customer: 'طلبك جاهز، وهنبعتلك صورته قبل الشحن.' },
        { id: 'shipped', label: 'اتشحن', icon: 'fa-truck', customer: 'طلبك خرج للشحن وفي الطريق ليك.' },
        { id: 'delivered', label: 'اتسلم', icon: 'fa-house-circle-check', customer: 'طلبك اتسلم. نتمنى يعجبك!' }
    ];
    O.CANCELED = { id: 'canceled', label: 'اتلغى', icon: 'fa-ban', customer: 'الطلب ده اتلغى. لو ده حصل بالغلط كلمنا واتساب.' };
    O.statusById = id => O.STATUSES.find(s => s.id === id) || (id === 'canceled' ? O.CANCELED : O.STATUSES[0]);
    O.statusIndex = id => O.STATUSES.findIndex(s => s.id === id);
    // العميل بعت صورة تحويل وقال إنه حوّل: الطلب «قيد المراجعة» لحد ما صاحب الشغل يشوف الفلوس بنفسه
    // (الصورة لوحدها مش دليل إن الفلوس وصلت — مفيش أي تأكيد تلقائي)
    O.PAY_REVIEW = { id: 'pay_review', label: 'قيد المراجعة', icon: 'fa-hourglass-half', customer: 'استلمنا صورة التحويل. بنراجع إن الفلوس وصلت عندنا، وأول ما نأكدها طلبك يدخل التنفيذ.' };
    // t = سجل التتبع (tracking/<ref>): فيه بلاغ تحويل ولسه العربون متأكدش
    O.inPayReview = t => !!(t && t.depositClaim && t.status !== 'canceled' && O.statusIndex(t.status || 'new') < O.statusIndex('deposit_paid'));
    // نص بلاغ التحويل اللي بيتكتب في tracking/<ref>/depositClaim/note (القواعد: 300 حرف بالكتير)
    O.claimNote = ({ amount, method, from } = {}) => [
        'صورة تحويل مع الطلب',
        Number(amount) > 0 ? `المبلغ ${money(amount)}` : '',
        method ? `على ${String(method).slice(0, 30)}` : '',
        from ? `من ${String(from).slice(0, 40)}` : ''
    ].filter(Boolean).join(' — ').slice(0, 300);

    // ---------- الفلوس ----------
    O.depositPercent = () => { const p = Number(OC.depositPercent); return p > 0 && p <= 100 ? p : 0; };
    // العربون المقترح: نسبة من الإجمالي، مقربة لأقرب 10 جنيه لفوق
    O.suggestDeposit = total => { const p = O.depositPercent(); return p && total > 0 ? Math.ceil(total * p / 100 / 10) * 10 : 0; };
    // الشحن: null = بيتحدد في مكالمة التأكيد
    O.shippingFor = gov => {
        const s = OC.shippingFees;
        if (s == null || s === '') return null;
        if (typeof s === 'number') return s;
        if (typeof s === 'object' && gov && Object.prototype.hasOwnProperty.call(s, gov)) return Number(s[gov]) || 0;
        return null;
    };
    O.depositMethods = () => (Array.isArray(OC.depositMethods) ? OC.depositMethods : []).filter(m => m && m.value);
    O.productionTime = () => String(OC.productionTime || '').trim();
    O.methodsText = () => O.depositMethods().map(m => `• ${m.label}: ${m.value}`).join('\n');

    // إجماليات أي طلب (طلبات قديمة وجديدة): السعر النهائي + الشحن - المدفوع
    O.orderMoney = (o) => {
        const items = parseFloat(o.price || o.totalPrice || 0) || 0;
        const shipping = o.shippingFee != null && o.shippingFee !== '' ? (parseFloat(o.shippingFee) || 0) : null;
        const total = items + (shipping || 0);
        const paid = parseFloat(o.paid || 0) || 0;
        const deposit = parseFloat(o.depositAmount || 0) || 0;
        return { items, shipping, total, paid, deposit, remaining: Math.max(0, total - paid), depositDue: Math.max(0, deposit - paid) };
    };

    // ---------- رقم الطلب والتحقق ----------
    const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    O.makeRef = () => {
        const a = new Uint32Array(6);
        (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 1e9); });
        return 'FK-' + Array.from(a, n => REF_CHARS[n % REF_CHARS.length]).join('');
    };
    O.isRef = r => /^FK-[A-Z0-9]{6}$/.test(String(r || ''));
    O.cleanRef = r => String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^FK/, '').slice(0, 6).replace(/^/, 'FK-');
    O.sha256 = async (text) => {
        const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    };
    // رقم الموبايل بصيغة واحدة 01xxxxxxxxx (يقبل أرقام عربي و+20 و0020)
    O.normPhone = raw => {
        let p = String(raw || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
        if (p.startsWith('0020')) p = p.slice(4);
        if (p.startsWith('20') && p.length === 12) p = p.slice(2);
        if (p.length === 10 && p.startsWith('1')) p = '0' + p;
        return p;
    };
    // بصمة الموبايل: صفحة التتبع بتطلب رقم الطلب + الموبايل، والسجل العام مفيهوش الرقم نفسه
    O.phoneHash = (phone, ref) => O.sha256(O.normPhone(phone) + '|' + ref);
    // ---------- حد الطلبات: طلبين بالكتير في اليوم لنفس رقم الموبايل ----------
    // القاعدة الحقيقية في database.rules.json (orderQuota/<موبايل>/s1|s2): كل طلب بياخد خانة من الاتنين،
    // والخانة مبتتفضاش غير في يوم جديد. اليوم = يوم القاهرة بتوقيت +2 (في الصيف بيبدأ الساعة 1 بالليل).
    O.ORDER_LIMIT = 2;
    O.QUOTA_SLOTS = ['s1', 's2'];
    O.cairoDay = ms => Math.floor((Number(ms) + 7200000) / 86400000);
    O.quotaEntry = (orderKey, day) => ({ order: orderKey, day, at: { '.sv': 'timestamp' } });
    // عدد الطلبات اللي اتعملت من الجهاز ده النهارده (من أي رقم) ومن الرقم ده بالذات
    O.todayCounts = (mine, phone, nowMs) => {
        const day = O.cairoDay(nowMs), p = O.normPhone(phone);
        const today = (Array.isArray(mine) ? mine : []).filter(o => o && O.cairoDay(+o.at || 0) === day);
        return { device: today.length, phone: today.filter(o => O.normPhone(o.phone) === p).length };
    };
    O.LIMIT_MESSAGE = 'وصلنا طلبين منك النهارده، وده أقصى عدد طلبات من الموقع في اليوم لنفس الشخص. لو محتاج طلب تالت، ابعتلنا على واتساب وهنظبطهولك، أو اطلبه من بكرة.';

    O.trackUrl = ref => `${CFG.siteUrl || ''}/track?ref=${encodeURIComponent(ref)}`;

    // سجل التتبع العام (tracking/<ref>) — بدون اسم ولا موبايل ولا عنوان
    O.buildTracking = async ({ ref, phone, type, items, total, estimate, shippingFee, governorate }) => ({
        ref, type: type || 'cart', status: 'new',
        createdAt: Date.now(), updatedAt: Date.now(),
        phoneHash: await O.phoneHash(phone, ref),
        items: (items || []).slice(0, 30).map(i => ({ name: String(i.name || '').slice(0, 120), qty: Number(i.qty) || 1 })),
        total: estimate ? null : (Number(total) || 0),
        estimate: !!estimate,
        shippingFee: shippingFee == null ? null : Number(shippingFee),
        governorate: governorate || '',
        history: { new: Date.now() }
    });

    // ---------- رسائل واتساب للعميل (من لوحة الإدارة) ----------
    const firstName = o => String(o.customerName || o.name || '').trim().split(/\s+/)[0] || '';
    const itemsText = o => {
        if (o.cartItems && o.cartItems.length) return o.cartItems.map(i => `• ${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join('\n');
        if (o.baseDetails !== undefined) return `• لوحة 3D مفتوح/مغلق${o.qty > 1 ? ` × ${o.qty}` : ''}`;
        return o.productName ? `• ${o.productName}` : '';
    };
    const linkLine = o => O.isRef(o.orderRef) ? `\nتقدر تتابع طلبك من هنا:\n${O.trackUrl(o.orderRef)}` : '';
    const payLines = (amount) => {
        const m = O.methodsText();
        return m ? `\nتقدر تحوّل ${money(amount)} على:\n${m}\nوبعد التحويل ابعتلنا صورة التحويل هنا.` : '';
    };
    O.TEMPLATES = [
        {
            id: 'confirm', label: 'تأكيد الطلب وطلب العربون', status: 'confirmed',
            build: o => {
                const m = O.orderMoney(o), pt = O.productionTime();
                return `أهلًا ${firstName(o)}، معاك فكرة خشبة بخصوص طلبك رقم ${o.orderRef || ''}.\n${itemsText(o)}\n` +
                    (m.items ? `\nالإجمالي: ${money(m.items)}` + (m.shipping != null ? `\nالشحن: ${money(m.shipping)}\nالمطلوب كله: ${money(m.total)}` : '') : '') +
                    (m.deposit ? `\n\nعشان نبدأ التنفيذ محتاجين عربون ${money(m.deposit)}، والباقي قبل الشحن.` + payLines(m.depositDue || m.deposit) : '') +
                    (pt ? `\n\nمدة التنفيذ: ${pt}.` : '') + linkLine(o) + `\n\nلو فيه أي تعديل قولنا.`;
            }
        },
        {
            id: 'deposit_reminder', label: 'تذكير بالعربون', status: null,
            build: o => {
                const m = O.orderMoney(o);
                return `أهلًا ${firstName(o)}، طلبك رقم ${o.orderRef || ''} جاهز يدخل التنفيذ أول ما يوصلنا العربون${m.depositDue ? ` (${money(m.depositDue)})` : ''}.` + payLines(m.depositDue || m.deposit) + linkLine(o);
            }
        },
        {
            id: 'deposit_received', label: 'استلمنا العربون — بدأنا التنفيذ', status: 'in_production',
            build: o => {
                const m = O.orderMoney(o), pt = O.productionTime();
                return `وصلنا ${m.paid ? money(m.paid) : 'العربون'} لطلب ${o.orderRef || ''}، شكرًا يا ${firstName(o)}!\nطلبك دخل التنفيذ${pt ? ` وهيخلص خلال ${pt}` : ''}، وهنبعتلك صورته أول ما يجهز.` + linkLine(o);
            }
        },
        {
            id: 'ready', label: 'الطلب جاهز', status: 'ready',
            build: o => {
                const m = O.orderMoney(o);
                return `طلبك رقم ${o.orderRef || ''} جاهز يا ${firstName(o)}! هنبعتلك صورته دلوقتي.` + (m.remaining ? `\nالمتبقي ${money(m.remaining)} بتحوّله قبل ما نشحن.` + payLines(m.remaining) : '') + `\nلو العنوان اتغير ابعتهولنا.`;
            }
        },
        {
            id: 'shipped', label: 'الطلب اتشحن', status: 'shipped',
            build: o => {
                const m = O.orderMoney(o);
                return `طلبك رقم ${o.orderRef || ''} خرج للشحن وهيوصلك قريب.` + linkLine(o);
            }
        },
        {
            id: 'thanks', label: 'شكر بعد الاستلام وطلب رأي', status: 'delivered',
            build: o => `أهلًا ${firstName(o)}، طلبك رقم ${o.orderRef || ''} وصلك؟ نتمنى يكون عجبك!\nلو تقدر ابعتلنا صورته في مكانه أو رأيك في كلمتين، ده بيفرق معانا جدًا. ولو حبيت تطلب تاني إحنا موجودين.` + (O.REVIEW_URL ? `\n\nولو عندك دقيقة، رأيك على جوجل بيساعد ناس تانية تعرفنا:\n${O.REVIEW_URL}` : '')
        }
    ];
    // ---------- حالة الطلب (طلبات قديمة وجديدة) — نفس منطق لوحة الإدارة ----------
    O.orderStatus = o => {
        if (typeof o.status === 'string' && (O.statusIndex(o.status) >= 0 || o.status === 'canceled')) return o.status;
        if (o.orderState === 'canceled') return 'canceled';
        const f = o.statusFlags || (o.status && typeof o.status === 'object' ? o.status : {});
        if (f.truck) return 'shipped';
        if (f.camera || f.cam) return 'ready';
        if (f.pen) return 'in_production';
        return 'new';
    };
    // التحديثات اللي بتتكتب في orders/<id> لما الحالة تتغير
    O.statusUpdates = (status, now = Date.now()) => {
        const i = O.statusIndex(status);
        return {
            status, ['statusHistory/' + status]: now,
            statusFlags: { pen: i >= O.statusIndex('in_production'), camera: i >= O.statusIndex('ready'), truck: i >= O.statusIndex('shipped') },
            orderState: status === 'delivered' ? 'completed' : status === 'canceled' ? 'canceled' : 'active'
        };
    };

    // ---------- ورقة الطلب: كل التفاصيل في شكل واحد (واتساب، طباعة، PDF، بوسطة) ----------
    const str = (v, max = 300) => String(v == null ? '' : v).replace(/\s+\n/g, '\n').trim().slice(0, max);
    // صورة القطعة اللي تتعرض للشباب: لينك https أو صورة data صغيرة (أقل من ~250KB)
    O.imgOk = v => typeof v === 'string' && (/^https:\/\/[^\s"'<>]{4,600}$/.test(v) || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 260000));
    // صور القطعة (وش وظهر) بعناوينها، وتفاصيلها سطر سطر «البند: القيمة»
    const picList = pairs => pairs.filter(([src]) => O.imgOk(src)).map(([src, label]) => ({ src, label }));
    const specList = v => (Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []))
        .filter(x => x && (x.k || x.v)).slice(0, 16).map(x => `${str(x.k, 60)}: ${str(x.v, 220)}`);
    const q = t => `«${str(t, 80)}»`;
    // لوحة Open/Closed: كل حتة بلونها وكلامها بالظبط، الوش والظهر
    O.ocSpecLines = o => {
        const sp = o.ocSpec && typeof o.ocSpec === 'object' ? o.ocSpec : null, cn = o.colorNames || {};
        const light = `الإضاءة: ${o.isLight ? 'مضيئة' + (o.lightColor ? ` — لون الإضاءة ${str(o.lightColor, 30)}` : '') : 'من غير إضاءة'}`;
        if (!sp) return [
            `القاعدة: ${str(o.baseDetails, 80)}${cn.base ? ` — أرضيتها ${cn.base}، لون الكلام ${cn.baseText || ''}` : ''}`,
            `الباب: ${str(o.doorDetails, 80)}${cn.door ? ` — أرضيته ${cn.door}، لون الكلام ${cn.doorText || ''}` : ''}`, light
        ];
        const f = sp.front || {}, b = sp.back || {}, lines = (Array.isArray(sp.doorLines) ? sp.doorLines : Object.values(sp.doorLines || {})).map(t => str(t, 60)).filter(Boolean);
        const doorText = (kind, ls) => kind === 'none' || !ls.length ? 'من غير كلام'
            : kind === 'custom' ? `كلام مخصص بكونتور — ${ls.map((t, n) => `السطر ${n + 1}: ${q(t)}`).join(' · ')}`
            : q(ls.join(' / '));
        const door = doorText(sp.doorKind, lines);
        // الطلبات الجديدة فيها كلام الباب من جوّه (الضهر) لوحده
        const hasBack = sp.doorBackLines !== undefined || sp.doorBackKind !== undefined;
        const bLines = hasBack ? (Array.isArray(sp.doorBackLines) ? sp.doorBackLines : Object.values(sp.doorBackLines || {})).map(t => str(t, 60)).filter(Boolean) : [];
        const back = hasBack ? doorText(sp.doorBackKind, bLines) : '';
        const sameBoth = hasBack && lines.join('/') === bLines.join('/');
        return [
            `الوش (من برّه): يمين ${q(f.right)} — شمال ${q(f.left)}`,
            `الظهر (من جوّه): يمين ${q(b.right)} — شمال ${q(b.left)}`,
            `لون أرضية القاعدة: ${str(sp.baseColor, 30)}`,
            `لون كلام القاعدة: ${str(sp.baseText, 30)}`,
            ...(hasBack ? [
                `كلام الباب من برّه (الوش): ${door}`,
                `كلام الباب من جوّه (الظهر): ${back}${sameBoth && lines.length ? ' (نفس الكلام على الناحيتين، العميل اختاره كده)' : ''}`,
                sp.reviewedBothSides ? 'العميل راجع صورة الوش والظهر قبل ما يأكد الطلب' : ''
            ] : [`كلام الباب: ${door}${lines.length ? ' (نفس الكلام على الوش والظهر)' : ''}`]),
            `لون أرضية الباب: ${str(sp.doorColor, 30)}`,
            `لون كلام الباب: ${str(sp.doorText, 30)}`,
            `الحوامل اللي على الجنبين: ${str(sp.baseColor, 30)} (نفس لون القاعدة)`,
            light,
            sp.font ? `الخط: ${str(sp.font, 80)}` : ''
        ].filter(Boolean);
    };
    O.orderSheet = (o, { prices = true } = {}) => {
        const gov = str(o.governorate, 60);
        let address = str(o.address, 300);
        if (gov && address.startsWith(gov)) address = address.slice(gov.length).replace(/^\s*[—-]\s*/, '');
        const type = o.orderType === 'quote' ? 'quote' : o.orderType === 'link' ? 'link' : (o.baseDetails !== undefined || o.doorDetails !== undefined) ? 'studio' : (o.cartItems ? 'cart' : 'other');
        const cn = o.colorNames || {};
        let items;
        if (type === 'studio') {
            const images = picList([[o.previewImage, 'الوش — من برّه'], [o.previewBack, 'الظهر — من جوّه']]);
            items = [{
                name: 'لوحة 3D مفتوح/مغلق', qty: parseInt(o.qty || o.quantity) || 1, image: images.length ? images[0].src : null, images,
                details: O.ocSpecLines(o)
            }];
        } else if (Array.isArray(o.cartItems) || (o.cartItems && typeof o.cartItems === 'object')) {
            items = (Array.isArray(o.cartItems) ? o.cartItems : Object.values(o.cartItems)).filter(Boolean).slice(0, 30).map((i, n, all) => {
                // نسخة الورشة من غير أسعار، حتى لو الاستوديو كاتب السعر وسط المواصفات
                const specs = specList(i.specs).filter(s => prices || !/^السعر/.test(s));
                const images = picList([[i.image, str(i.imageLabel, 60) || (all.length > 1 ? `القطعة ${n + 1}` : 'شكل القطعة')], [i.imageBack, str(i.imageBackLabel, 60) || 'الظهر']]);
                const price = prices && i.priceText ? `السعر: ${/^\d+(\.\d+)?$/.test(String(i.priceText)) ? money(i.priceText) : str(i.priceText, 40)}` : '';
                return {
                    name: str(i.name, 120), qty: Number(i.qty) || 1, image: images.length ? images[0].src : null, images,
                    details: (specs.length ? specs : [i.option ? `الاختيار: ${str(i.option, 80)}` : '', str(i.note, 200)]).concat(price).filter(Boolean)
                };
            });
        } else if (type === 'link') {
            // طلب من لينك الطلب: اللي اتفقنا عليه على واتساب + اللي العميل كتبه بنفسه
            items = [{ name: str(o.productName || 'طلب', 120), qty: parseInt(o.qty || o.quantity) || 1, details: [str(o.itemDetails, 400)].filter(Boolean) }];
        } else {
            items = [{ name: str(o.productName || 'طلب', 120), qty: parseInt(o.qty || o.quantity) || 1, details: [] }];
        }
        const m = O.orderMoney(o);
        const deposit = m.deposit || O.suggestDeposit(m.items);
        const src = o.trafficSource || {};
        return {
            ref: str(o.orderRef, 12), type, typeLabel: { cart: 'طلب من السلة', quote: 'طلب عرض سعر', studio: 'طلب من الاستوديو', link: 'طلب من لينك' }[type] || 'طلب',
            at: Number(o.timestamp) || Number(o.id) || null,
            name: str(o.customerName || o.name, 80), phone: O.normPhone(o.customerPhone || o.phone), governorate: gov, address,
            items, money: m, priced: m.items > 0, deposit, depositPercent: O.depositPercent(),
            notes: str(o.note || o.notes, 600).replace(/^لا توجد تفاصيل إضافية$/, ''), vip: !!o.vip,
            promo: o.promoCode ? `${str(o.promoCode, 30)}${o.promoDiscount ? ` (−${money(o.promoDiscount)})` : ''}` : '',
            source: src.source && src.source !== 'direct' ? [src.source, src.campaign].filter(Boolean).map(x => str(x, 40)).join(' / ') : '',
            status: O.orderStatus(o)
        };
    };
    // نسخة الورشة من الطلب (work/<id>): كل اللي الشباب محتاجينه من غير أي أسعار أو فلوس
    O.workEntry = (o, now = Date.now()) => {
        const sh = O.orderSheet(o, { prices: false });
        return {
            ref: sh.ref || null, typeLabel: sh.typeLabel, name: sh.name, phone: sh.phone, governorate: sh.governorate, address: sh.address,
            items: sh.items.map((i, n) => (n < 8 ? Object.assign({}, i, { images: (i.images || []).slice(0, 2) }) : Object.assign({}, i, { image: null, images: [] }))), notes: sh.notes.replace(/\s*·\s*المصدر:.*$/, ''), vip: sh.vip, status: sh.status, createdAt: sh.at || now, activatedAt: now
        };
    };
    // المحتوى اللي بيتكتب في بوليصة بوسطة
    O.bostaText = sh => [
        `الاسم: ${sh.name}`, `الموبايل: ${sh.phone}`, `المحافظة: ${sh.governorate}`, `العنوان: ${sh.address || sh.governorate}`,
        `المحتوى: ${sh.items.map(i => i.name + (i.qty > 1 ? ` × ${i.qty}` : '')).join(' + ').slice(0, 150)}`,
        `رقم الطلب: ${sh.ref}`, 'التحصيل: 0 (مدفوع مقدمًا)'
    ].join('\n');
    // نص الطلب كامل (رسالة واتساب لصاحب الشغل / مشاركة مع الشباب)
    O.orderText = (o, { link } = {}) => {
        const sh = O.orderSheet(o), m = sh.money;
        const itemLines = sh.items.map(i => `• ${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}` + i.details.map(d => `\n   ${d}`).join('')).join('\n');
        const moneyLines = sh.priced
            ? [`💰 الإجمالي: ${money(m.items)}${m.shipping != null ? ` + شحن ${money(m.shipping)}` : ' (من غير الشحن)'}`, sh.deposit ? `💳 العربون${sh.depositPercent ? ` ${sh.depositPercent}%` : ''}: ${money(sh.deposit)}` : '']
            : ['💰 السعر: بيتحدد في مكالمة التأكيد'];
        return [
            `🛎 ${sh.typeLabel} جديد ${sh.ref}${sh.vip ? ' ⚡ VIP' : ''}`,
            `👤 ${sh.name}`, `📞 ${sh.phone}  wa.me/${O.waPhone(sh.phone)}`,
            `📍 ${sh.governorate}${sh.address ? ' — ' + sh.address : ''}`,
            '━━━━━━━━', '🧾 الطلب:', itemLines,
            ...moneyLines,
            sh.promo ? `🏷 كود الخصم: ${sh.promo}` : '',
            sh.notes ? `📝 ملاحظات: ${sh.notes}` : '',
            sh.source ? `📣 جاي من: ${sh.source}` : '',
            '━━━━━━━━', '📦 لبوسطة:', O.bostaText(sh),
            link ? `━━━━━━━━\n🖨 ورقة الطلب (طباعة / PDF):\n${link}` : ''
        ].filter(Boolean).join('\n');
    };
    // لينك الطلب اللي صاحب الشغل بيبعته للعميل على واتساب (/order?l=...)
    // الرقم عشوائي 16 حرف عشان محدش يخمّن لينكات غيره
    O.makeLinkId = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', a = new Uint32Array(16);
        root.crypto.getRandomValues(a);
        return Array.from(a, n => chars[n % chars.length]).join('');
    };
    O.isLinkId = id => /^[A-Za-z0-9]{16}$/.test(String(id || ''));
    O.orderLinkUrl = id => `${CFG.siteUrl || ''}/order${id ? '?l=' + encodeURIComponent(id) : ''}`;
    O.sheetUrl = key => `${CFG.siteUrl || ''}/m?o=${encodeURIComponent(key)}`;

    // صفحة فكرة خشبه على خرايط جوجل (فيها زرار «كتابة مراجعة»)
    O.REVIEW_URL = 'https://www.google.com/maps?cid=2075125352633000389';
    O.templateForStatus = status => ({ new: 'confirm', confirmed: 'deposit_reminder', deposit_paid: 'deposit_received', in_production: 'ready', ready: 'shipped', shipped: 'thanks', delivered: 'thanks' }[status] || 'confirm');
    O.waPhone = raw => { let p = String(raw || '').replace(/\D/g, '').replace(/^0+/, ''); if (!p.startsWith('20')) p = '20' + p; return p; };
    O.waLinkTo = (phone, text) => `https://wa.me/${O.waPhone(phone)}?text=${encodeURIComponent(text)}`;
})(typeof window !== 'undefined' ? window : globalThis);
