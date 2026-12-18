'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { run } = require('../deploy-firebase-rules.js');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'rules@fekra-store-1d289.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'fekra-store-1d289' });

function fakeFirebase(liveRules) {
    const calls = []; let live = liveRules;
    const fetchImpl = async (url, opts = {}) => {
        calls.push({ url, method: opts.method || 'GET', auth: (opts.headers || {}).Authorization });
        const resp = (status, body) => ({ ok: status < 300, status, json: async () => JSON.parse(body), text: async () => body });
        if (url.startsWith('https://oauth2.googleapis.com/token')) return resp(200, JSON.stringify({ access_token: 'tok' }));
        if (url.endsWith('/.settings/rules.json')) {
            if (opts.method === 'PUT') { live = opts.body; return resp(200, '{"status":"ok"}'); }
            return resp(200, live);
        }
        return resp(404, '{}');
    };
    return { fetchImpl, calls, live: () => live };
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rules-'));
const repoRules = fs.readFileSync(path.join(__dirname, '..', '..', 'database.rules.json'), 'utf8');

test('check reads and compares only, never writes', async () => {
    const fb = fakeFirebase('{"rules":{".read":false}}');
    const dir = tmp();
    const out = await run('check', { env: { FIREBASE_RULES_DEPLOYER: SA }, fetchImpl: fb.fetchImpl, backupDir: dir, log() {} });
    assert.deepStrictEqual(out, { changed: false, same: false });
    assert.ok(!fb.calls.some(c => c.method === 'PUT'));
    assert.strictEqual(fs.readFileSync(path.join(dir, 'live-rules-backup.json'), 'utf8'), '{"rules":{".read":false}}');
});

test('deploy backs up, writes the repo rules and verifies them', async () => {
    const fb = fakeFirebase('{"rules":{".read":false}}');
    const out = await run('deploy', { env: { FIREBASE_RULES_DEPLOYER: SA }, fetchImpl: fb.fetchImpl, backupDir: tmp(), log() {} });
    assert.strictEqual(out.changed, true);
    assert.strictEqual(JSON.stringify(JSON.parse(fb.live())), JSON.stringify(JSON.parse(repoRules)));
    assert.ok(fb.calls.filter(c => c.url.includes('.settings')).every(c => c.auth === 'Bearer tok'));
});

test('deploy does nothing when live rules already match', async () => {
    const fb = fakeFirebase(repoRules);
    const out = await run('deploy', { env: { FIREBASE_RULES_DEPLOYER: SA }, fetchImpl: fb.fetchImpl, backupDir: tmp(), log() {} });
    assert.deepStrictEqual(out, { changed: false, same: true });
    assert.ok(!fb.calls.some(c => c.method === 'PUT'));
});

test('missing or wrong-project secret stops before any network call', async () => {
    const fb = fakeFirebase('{}');
    await assert.rejects(run('deploy', { env: {}, fetchImpl: fb.fetchImpl, backupDir: tmp(), log() {} }));
    const other = JSON.stringify({ ...JSON.parse(SA), project_id: 'someone-else' });
    await assert.rejects(run('deploy', { env: { FIREBASE_RULES_DEPLOYER: other }, fetchImpl: fb.fetchImpl, backupDir: tmp(), log() {} }));
    assert.strictEqual(fb.calls.length, 0);
});

test('errors never print the key or token', async () => {
    const fb = fakeFirebase('{}');
    const bad = async (url, opts) => url.includes('oauth2') ? { ok: false, status: 400, json: async () => ({ error: 'invalid_grant' }), text: async () => '' } : fb.fetchImpl(url, opts);
    await assert.rejects(run('deploy', { env: { FIREBASE_RULES_DEPLOYER: SA }, fetchImpl: bad, backupDir: tmp(), log() {} }), e => !/PRIVATE KEY|tok/.test(e.message));
});

test('App Check starts only with a site key and only once', () => {
    const CFG = require('../../assets/js/config.js');
    let activated = 0;
    global.firebase = { appCheck: () => ({ activate: () => { activated++; } }) };
    try {
        CFG.appCheckSiteKey = '';
        assert.strictEqual(CFG.startAppCheck(), false);
        CFG.appCheckSiteKey = 'test-site-key';
        assert.strictEqual(CFG.startAppCheck(), true);
        assert.strictEqual(CFG.startAppCheck(), false);
        assert.strictEqual(activated, 1);
    } finally { delete global.firebase; CFG.appCheckSiteKey = ''; CFG._appCheckOn = false; }
});
