// حسابات الشباب: اسم مستخدم وباسورد دايمين لحد ما صاحب الشغل يقفل الحساب، أو لينك دخول مرة واحدة.
// إنشاء الحسابات من الموبايل مقفول في Firebase (Enable create = مقفول) عشان محدش غريب يعمل حساب،
// فالحسابات بتتعمل هنا على السيرفر بمفتاح الخدمة، وصاحب الشغل بس اللي يقدر يطلبها.
//
// متغير البيئة المطلوب في Vercel (Settings > Environment Variables):
//   FIREBASE_SERVICE_ACCOUNT — محتوى ملف JSON اللي بينزل من
//   Firebase Console > Project settings > Service accounts > Generate new private key
//
// الطلبات (POST JSON):
//   { action: 'create', name, username, password } — صاحب الشغل: حساب دايم (username@fakret5shba.com)
//   { action: 'password', uid, password }          — صاحب الشغل: باسورد جديد لحد نسي الباسورد
//   { action: 'invite', name, uid? }  — صاحب الشغل (Authorization: Bearer <idToken>)
//        من غير uid: بيعمل حساب جديد + team/<uid>. ومع uid: لينك دخول جديد لنفس الشخص.
//        بيرجّع { ok, uid, link } — اللينك صالح مرة واحدة لمدة 48 ساعة.
//   { action: 'join', code }          — الشاب بيفتح اللينك ← بيرجّع { ok, token } (custom token)
//   { action: 'delete', uid }         — صاحب الشغل: يمسح الحساب خالص (الدخول + team/<uid>)، وسجل اللي عمله بيفضل
const CFG = require('../assets/js/config.js');
const FB = CFG.firebase;
const INVITE_MS = 48 * 3600 * 1000;
const CODE_RE = /^[A-Za-z0-9]{24}$/;
const UID_RE = /^[A-Za-z0-9_-]{6,128}$/;

const json = (res, status, obj) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
const subtle = () => (globalThis.crypto && globalThis.crypto.subtle) || require('crypto').webcrypto.subtle;
const randomBytes = n => { const a = new Uint8Array(n); ((globalThis.crypto && globalThis.crypto.getRandomValues) ? globalThis.crypto : require('crypto').webcrypto).getRandomValues(a); return a; };
const b64url = bytes => Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlJson = obj => b64url(Buffer.from(JSON.stringify(obj)));
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const makeCode = () => Array.from(randomBytes(24), b => ALNUM[b % 62]).join('');

function serviceAccount() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT || '';
    if (!raw) return null;
    try {
        const sa = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'));
        if (!sa.client_email || !sa.private_key) return null;
        return sa;
    } catch (e) { return null; }
}

async function signJwt(sa, payload) {
    const pem = String(sa.private_key).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    const key = await subtle().importKey('pkcs8', Buffer.from(pem, 'base64'), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const head = b64urlJson({ alg: 'RS256', typ: 'JWT' }) + '.' + b64urlJson(payload);
    const sig = await subtle().sign('RSASSA-PKCS1-v1_5', key, Buffer.from(head));
    return head + '.' + b64url(new Uint8Array(sig));
}

let tokenCache = null;
async function accessToken(sa) {
    if (tokenCache && tokenCache.exp > Date.now() + 60000) return tokenCache.token;
    const now = Math.floor(Date.now() / 1000);
    const assertion = await signJwt(sa, {
        iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
        scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/identitytoolkit'
    });
    const r = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + encodeURIComponent(assertion)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error('oauth ' + r.status);
    tokenCache = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
    return tokenCache.token;
}

const dbUrl = (path, at) => `${FB.databaseURL}/${path}.json?access_token=${encodeURIComponent(at)}`;
async function dbGet(path, at) { const r = await fetch(dbUrl(path, at)); if (!r.ok) throw new Error('db ' + r.status); return r.json(); }
async function dbPut(path, at, val, method = 'PUT') { const r = await fetch(dbUrl(path, at), { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(val) }); if (!r.ok) throw new Error('db ' + r.status); return r.json(); }

// صاحب الشغل: توكن Firebase صحيح + admins/<uid> = true
async function ownerUid(req) {
    const m = /^Bearer\s+(\S{20,4096})$/.exec(String(req.headers.authorization || req.headers.Authorization || ''));
    if (!m) return null;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FB.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: m[1] }) });
    const j = await r.json().catch(() => ({}));
    const uid = r.ok && j.users && j.users[0] && j.users[0].localId;
    if (!uid) return null;
    const a = await fetch(`${FB.databaseURL}/admins/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(m[1])}`);
    return a.ok && (await a.json()) === true ? uid : null;
}

async function createUser(at, name) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FB.projectId}/accounts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + at },
        body: JSON.stringify({ displayName: name })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.localId) throw new Error('signup ' + r.status);
    return j.localId;
}

async function adminAuth(at, op, body) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FB.projectId}/accounts${op}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + at }, body: JSON.stringify(body)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error('auth ' + r.status); e.msg = String((j.error && j.error.message) || ''); throw e; }
    return j;
}
const USER_RE = /^[a-z0-9._-]{3,30}$/;

async function customToken(sa, uid) {
    const now = Math.floor(Date.now() / 1000);
    return signJwt(sa, { iss: sa.client_email, sub: sa.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid });
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method' });
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    body = body || {};
    const sa = serviceAccount();
    if (!sa) return json(res, 503, { ok: false, error: 'not-configured' });
    try {
        if (body.action === 'join') {
            const code = String(body.code || '');
            if (!CODE_RE.test(code)) return json(res, 400, { ok: false, error: 'bad-code' });
            const at = await accessToken(sa);
            const inv = await dbGet('teamInvites/' + code, at);
            if (!inv || !inv.uid || inv.usedAt || Number(inv.exp) < Date.now()) return json(res, 410, { ok: false, error: 'expired' });
            const member = await dbGet('team/' + inv.uid, at);
            if (!member || member.active !== true) return json(res, 403, { ok: false, error: 'inactive' });
            await dbPut('teamInvites/' + code, at, { usedAt: Date.now() }, 'PATCH');
            return json(res, 200, { ok: true, token: await customToken(sa, inv.uid), name: member.name || '' });
        }
        if (body.action === 'create' || body.action === 'password') {
            const owner = await ownerUid(req);
            if (!owner) return json(res, 401, { ok: false, error: 'not-owner' });
            const password = String(body.password || '');
            if (password.length < 6 || password.length > 64) return json(res, 400, { ok: false, error: 'weak-password' });
            const at = await accessToken(sa);
            if (body.action === 'password') {
                const uid = String(body.uid || '');
                if (!UID_RE.test(uid) || !(await dbGet('team/' + uid, at))) return json(res, 404, { ok: false, error: 'no-member' });
                await adminAuth(at, ':update', { localId: uid, password });
                return json(res, 200, { ok: true, uid });
            }
            const name = String(body.name || '').trim().slice(0, 40), username = String(body.username || '').trim().toLowerCase();
            if (!name) return json(res, 400, { ok: false, error: 'no-name' });
            if (!USER_RE.test(username)) return json(res, 400, { ok: false, error: 'bad-username' });
            let uid;
            try { uid = (await adminAuth(at, '', { email: username + '@fakret5shba.com', password, displayName: name })).localId; }
            catch (e) { if (/EMAIL_EXISTS/.test(e.msg)) return json(res, 409, { ok: false, error: 'username-taken' }); throw e; }
            await dbPut('team/' + uid, at, { name, username, active: true, createdAt: Date.now() });
            return json(res, 200, { ok: true, uid, username });
        }
        if (body.action === 'delete') {
            const owner = await ownerUid(req);
            if (!owner) return json(res, 401, { ok: false, error: 'not-owner' });
            const uid = String(body.uid || '');
            if (!UID_RE.test(uid)) return json(res, 400, { ok: false, error: 'bad-uid' });
            if (uid === owner) return json(res, 400, { ok: false, error: 'self' });
            const at = await accessToken(sa);
            if (!(await dbGet('team/' + uid, at))) return json(res, 404, { ok: false, error: 'no-member' });
            try { await adminAuth(at, ':delete', { localId: uid }); }
            catch (e) { if (!/USER_NOT_FOUND/.test(e.msg)) throw e; }
            const r = await fetch(dbUrl('team/' + uid, at), { method: 'DELETE' });
            if (!r.ok) throw new Error('db ' + r.status);
            return json(res, 200, { ok: true, uid });
        }
        if (body.action === 'invite') {
            const owner = await ownerUid(req);
            if (!owner) return json(res, 401, { ok: false, error: 'not-owner' });
            const at = await accessToken(sa);
            let uid = String(body.uid || '');
            const name = String(body.name || '').trim().slice(0, 40);
            if (uid) {
                if (!UID_RE.test(uid)) return json(res, 400, { ok: false, error: 'bad-uid' });
                const m = await dbGet('team/' + uid, at);
                if (!m) return json(res, 404, { ok: false, error: 'no-member' });
                if (m.active !== true) await dbPut('team/' + uid + '/active', at, true);
            } else {
                if (!name) return json(res, 400, { ok: false, error: 'no-name' });
                uid = await createUser(at, name);
                await dbPut('team/' + uid, at, { name, active: true, createdAt: Date.now(), via: 'link' });
            }
            const code = makeCode();
            await dbPut('teamInvites/' + code, at, { uid, exp: Date.now() + INVITE_MS, createdAt: Date.now(), by: owner });
            return json(res, 200, { ok: true, uid, link: `${CFG.siteUrl}/m?join=${code}` });
        }
        return json(res, 400, { ok: false, error: 'bad-action' });
    } catch (e) {
        return json(res, 502, { ok: false, error: 'server', detail: String(e && e.message || e).slice(0, 80) });
    }
};
module.exports._test = { signJwt, makeCode, serviceAccount, reset: () => { tokenCache = null; } };
