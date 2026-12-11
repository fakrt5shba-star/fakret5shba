// تنبيه لصاحب المتجر على الواتساب و/أو تيليجرام أول ما ييجي طلب جديد
// كل قناة بتشتغل لوحدها لو متغيرات البيئة بتاعتها متظبطة في Vercel (Settings > Environment Variables):
//   واتساب (CallMeBot — مجاني، بيبعت لرقمك انت بس):
//     CALLMEBOT_PHONE   — رقم الواتساب بتاعك بكود الدولة، مثلًا +2010xxxxxxxx
//     CALLMEBOT_APIKEY  — المفتاح اللي البوت بيبعتهولك
//   تيليجرام:
//     TELEGRAM_BOT_TOKEN  — من @BotFather
//     TELEGRAM_CHAT_ID    — رقم المحادثة اللي هيوصلها التنبيه
// الموقع بيبعت تفاصيل الطلب مع رقمه. بنبعت الاسم والموبايل والعنوان وبيانات بوسطة بس لو
// الموبايل مطابق لبصمة الطلب الحقيقي في tracking/<رقم الطلب>، غير كده رسالة قصيرة من غير بيانات شخصية.
const CFG = require('../assets/js/config.js');
globalThis.FK_CONFIG = globalThis.FK_CONFIG || CFG;
globalThis.crypto = globalThis.crypto || require('crypto').webcrypto; // بصمة الموبايل (SHA-256) على أي نسخة Node
require('../assets/js/orders.js');
const O = globalThis.FK_ORDERS;

const REF_RE = /^FK-[A-Z0-9]{6}$/;
const recent = new Map(); // منع تكرار نفس التنبيه من نفس النسخة

const json = (res, obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };

async function sendWhatsApp(text) {
    const phone = process.env.CALLMEBOT_PHONE, apikey = process.env.CALLMEBOT_APIKEY;
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apikey)}`;
    const r = await fetch(url);
    return !!r.ok;
}
async function sendTelegram(text) {
    const tg = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
    });
    return !!tg.ok;
}

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('method not allowed'); }

    const hasWa = !!(process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY);
    const hasTg = !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    const ref = String((body && body.ref) || '');
    if (!REF_RE.test(ref)) { res.statusCode = 400; return res.end('bad ref'); }
    if (!hasWa && !hasTg) return json(res, { ok: true, sent: false, reason: 'not configured' });
    if (recent.has(ref)) return json(res, { ok: true, sent: false, reason: 'duplicate' });

    try {
        // نتأكد إن الطلب موجود فعلًا ولسه جديد (آخر 15 دقيقة) قبل ما نبعت
        const r = await fetch(`${CFG.firebase.databaseURL}/tracking/${ref}.json`);
        const t = r.ok ? await r.json() : null;
        if (!t || !t.createdAt || Date.now() - Number(t.createdAt) > 15 * 60 * 1000) {
            return json(res, { ok: true, sent: false, reason: 'not found or old' });
        }
        recent.set(ref, Date.now());
        if (recent.size > 500) recent.delete(recent.keys().next().value);

        // التفاصيل كاملة لو الموبايل اللي جاي مع الطلب هو نفسه اللي في الطلب الحقيقي
        const order = body.order && typeof body.order === 'object' ? body.order : null;
        const key = String(body.key || '').slice(0, 40);
        let full = '';
        if (order && t.phoneHash && order.orderRef === ref) {
            const phone = order.customerPhone || order.phone || '';
            if (await O.phoneHash(phone, ref) === t.phoneHash) {
                try { full = O.orderText(order, { link: /^[\w-]+$/.test(key) ? O.sheetUrl(key) : '' }).slice(0, 1500); } catch (e) { full = ''; }
            }
        }

        const type = { cart: 'طلب من السلة', quote: 'طلب عرض سعر', studio: 'طلب من الاستوديو' }[t.type] || 'طلب';
        const items = (Array.isArray(t.items) ? t.items : Object.values(t.items || {})).slice(0, 10)
            .map(i => `• ${String(i.name || '').slice(0, 80)}${Number(i.qty) > 1 ? ` × ${Number(i.qty)}` : ''}`).join('\n');
        const total = t.total ? `${Number(t.total).toLocaleString('en-US')} ج.م` : 'السعر بيتحدد';
        const text = full || `🛎 ${type} جديد ${ref}\n${items}\nالإجمالي: ${total}${t.governorate ? `\nالمحافظة: ${t.governorate}` : ''}\n\nافتح الطلبات: ${CFG.siteUrl}/m`;

        // القناتين مع بعض، ولو واحدة فشلت التانية بتكمّل
        const [wa, tg] = await Promise.all([
            hasWa ? sendWhatsApp(text).catch(() => false) : Promise.resolve(null),
            hasTg ? sendTelegram(text).catch(() => false) : Promise.resolve(null)
        ]);
        json(res, { ok: true, sent: { whatsapp: wa, telegram: tg } });
    } catch (e) {
        res.statusCode = 502;
        json(res, { ok: false });
    }
};
