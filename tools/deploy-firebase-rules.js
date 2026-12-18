#!/usr/bin/env node
// بينزّل قواعد قاعدة البيانات (database.rules.json) على Firebase من GitHub Actions
// المفتاح بييجي من سر GitHub اسمه FIREBASE_RULES_DEPLOYER (حساب خدمة دوره Firebase Realtime Database Admin بس)
// ومفيش أي مفتاح أو توكن بيتطبع في السجل
// node tools/deploy-firebase-rules.js check  → بيقرا القواعد اللي شغالة ويقارنها بس (من غير ما يغيّر حاجة)
// node tools/deploy-firebase-rules.js deploy → بياخد نسخة احتياطي من القديمة، وينزّل الجديدة، ويتأكد إنها اتحفظت
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CFG = require('../assets/js/config.js');

const b64url = buf => Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

function readServiceAccount(raw) {
    let sa;
    try { sa = JSON.parse(raw || ''); } catch (e) { throw new Error('السر FIREBASE_RULES_DEPLOYER مش ملف JSON سليم'); }
    if (!sa || !sa.client_email || !sa.private_key) throw new Error('السر FIREBASE_RULES_DEPLOYER ناقص client_email أو private_key');
    if (sa.project_id && sa.project_id !== CFG.firebase.projectId) throw new Error('حساب الخدمة تبع مشروع تاني مش ' + CFG.firebase.projectId);
    return sa;
}

function signJwt(sa, payload) {
    const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64url(JSON.stringify(payload));
    const sig = crypto.createSign('RSA-SHA256').update(head).sign(String(sa.private_key).replace(/\\n/g, '\n'));
    return head + '.' + b64url(sig);
}

async function accessToken(sa, fetchImpl) {
    const now = Math.floor(Date.now() / 1000);
    const assertion = signJwt(sa, {
        iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600,
        scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'
    });
    const r = await fetchImpl('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString()
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error('جوجل رفضت حساب الخدمة (' + r.status + ')');
    return j.access_token;
}

const rulesUrl = () => `${CFG.firebase.databaseURL}/.settings/rules.json`;
const norm = text => JSON.stringify(JSON.parse(text));

async function getLive(token, fetchImpl) {
    const r = await fetchImpl(rulesUrl(), { headers: { Authorization: 'Bearer ' + token } });
    const text = await r.text();
    if (!r.ok) throw new Error('مقدرتش أقرا القواعد الحالية (' + r.status + ') — اتأكد إن دور حساب الخدمة Firebase Realtime Database Admin');
    return text;
}

async function run(mode, { env = process.env, fetchImpl = fetch, rulesFile = path.join(__dirname, '..', 'database.rules.json'), backupDir = process.cwd(), log = console.log } = {}) {
    if (mode !== 'check' && mode !== 'deploy') throw new Error('الاستخدام: check أو deploy');
    const next = fs.readFileSync(rulesFile, 'utf8');
    norm(next); // لو الملف فيه غلط في الـ JSON بيقف هنا قبل أي حاجة
    const sa = readServiceAccount(env.FIREBASE_RULES_DEPLOYER);
    const token = await accessToken(sa, fetchImpl);
    const live = await getLive(token, fetchImpl);
    fs.writeFileSync(path.join(backupDir, 'live-rules-backup.json'), live);
    const same = norm(live) === norm(next);
    log(same ? 'القواعد اللي شغالة هي نفس database.rules.json' : 'القواعد اللي شغالة مختلفة عن database.rules.json');
    if (mode === 'check' || same) return { changed: false, same };
    const put = await fetchImpl(rulesUrl(), { method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: next });
    const putText = await put.text();
    if (!put.ok) throw new Error('Firebase رفض القواعد الجديدة (' + put.status + '): ' + putText.slice(0, 300));
    const after = await getLive(token, fetchImpl);
    if (norm(after) !== norm(next)) throw new Error('القواعد اتبعتت بس اللي اتحفظ مختلف — راجع Firebase');
    log('القواعد الجديدة نزلت واتأكدت. النسخة القديمة محفوظة في live-rules-backup.json');
    return { changed: true, same: false };
}

module.exports = { run, readServiceAccount, signJwt };
if (require.main === module) {
    run(process.argv[2]).catch(e => { console.error(e.message); process.exit(1); });
}
