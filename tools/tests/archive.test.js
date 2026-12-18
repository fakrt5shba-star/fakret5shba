const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const vm = require('vm');
const root = path.join(__dirname, '..', '..');
const A = require(path.join(root, 'assets/js/archive.js'));

// قاعدة بيانات وهمية بسيطة (ref/once/set/update) — بيانات تجريبية بس
function fakeDb(data) {
  const get = p => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), data);
  const put = (p, v) => {
    const ks = p.split('/').filter(Boolean); let o = data;
    ks.slice(0, -1).forEach(k => { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v));
  };
  return { data, ref: p => ({
    once: async () => ({ val: () => (get(p || '') === undefined ? null : JSON.parse(JSON.stringify(get(p || '')))) }),
    set: async v => put(p, v),
    update: async up => Object.entries(up).forEach(([k, v]) => put((p ? p + '/' : '') + k, v)),
  }) };
}
// درايف وهمي بيرجع البصمة من البايتات اللي وصلته فعلًا
function fakeDrive({ corrupt = false, fail = new Set() } = {}) {
  const files = [];
  const post = async (url, body) => {
    if (body.secret !== 'secret-secret-secret') return { ok: false, error: 'auth' };
    if (fail.has(body.name)) throw new Error('network');
    let bytes = Buffer.from(body.b64, 'base64');
    if (corrupt) bytes = Buffer.concat([bytes, Buffer.from('x')]);
    files.push({ folder: body.folder, name: body.name, bytes });
    return { ok: true, id: 'id' + files.length, url: 'https://drive.google.com/file/d/id' + files.length + '/view', size: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
  };
  return { files, post };
}
const jpg = n => Buffer.from('fake-jpeg-' + n).toString('base64');
function makeData(n) {
  const orders = {}, printFiles = {};
  for (let i = 0; i < n; i++) {
    const id = 'o' + String(i).padStart(3, '0');
    orders[id] = { orderRef: 'FK-TEST' + String(i).padStart(2, '0').slice(-2), timestamp: 1000 + i, customerName: 'تجربة' };
    if (i % 2 === 0) orders[id].paymentProof = { image: 'data:image/jpeg;base64,' + jpg('p' + i), amount: 200, method: 'InstaPay' };
    if (i % 3 === 0) {
      const key = 'k' + i + '-front';
      const b64 = Buffer.from(('fake-jpeg-print' + i).repeat(3)).toString('base64');
      printFiles[key] = { meta: { orderRef: orders[id].orderRef, chunks: 2, mime: 'image/jpeg', w: 1, h: 1, at: 1 }, c: [b64.slice(0, 10), b64.slice(10)] };
      orders[id].printFiles = [{ key, chunks: 2, w: 1, h: 1, label: 'وش' }];
    }
  }
  return { orders, printFiles };
}
const list = db => Object.entries(db.data.orders).map(([id, o]) => Object.assign({ id }, o));
const cfg = { url: 'https://script.google.com/macros/s/abc/exec', secret: 'secret-secret-secret' };

test('pickBatch waits for 100 and takes the oldest 100', () => {
  const db = fakeDb(makeData(99));
  assert.equal(A.pickBatch(list(db)).length, 0);
  assert.equal(A.pickBatch(list(db), 100, true).length, 99);
  const db2 = fakeDb(makeData(130));
  const b = A.pickBatch(list(db2).reverse());
  assert.equal(b.length, 100);
  assert.equal(b[0].id, 'o000');
  assert.equal(b[99].id, 'o099');
});

test('copyBatch copies, verifies and records links without deleting anything', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive();
  const before = JSON.stringify(db.data.printFiles);
  const r = await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)) });
  assert.equal(r.done, 100);
  assert.equal(r.failed.length, 0);
  assert.equal(r.files, 50 + 34);
  assert.ok(drive.files.some(f => f.name === 'orders.json'));
  const o0 = db.data.orders.o000;
  assert.equal(o0.archive.done, true);
  assert.match(o0.archive.proof.url, /^https:\/\/drive\.google\.com\//);
  assert.equal(o0.archive.proof.amount, 200);
  assert.ok(o0.paymentProof.image, 'نسخ بس، الصورة لسه موجودة');
  assert.equal(JSON.stringify(db.data.printFiles), before);
  // البايتات اللي وصلت درايف هي نفس الأصل
  const sent = drive.files.find(f => f.name === 'FK-TEST00-print-1-front.jpg');
  assert.equal(sent.bytes.toString(), 'fake-jpeg-print0'.repeat(3));
  const json = JSON.parse(drive.files.find(f => f.name === 'orders.json').bytes.toString());
  assert.equal(json.orders.length, 100);
  assert.equal(json.orders[0].paymentProof.image, undefined);
});

test('a mismatched copy is never marked done and never removed', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive({ corrupt: true });
  const r = await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)), removeAfter: true });
  assert.equal(r.removed, 0);
  assert.ok(r.failed.length > 0);
  assert.ok(db.data.orders.o000.paymentProof.image);
  assert.equal(db.data.orders.o000.archive, undefined);
  assert.ok(db.data.printFiles['k0-front']);
});

test('a failed upload leaves that order for next time; the rest go through', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive({ fail: new Set(['FK-TEST02-transfer.jpg']) });
  const r = await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)) });
  assert.equal(r.done, 99);
  assert.equal(r.failed[0].id, 'o002');
  assert.equal(A.pending(list(db)).map(o => o.id)[0], 'o002');
});

test('wrong secret stops without marking anything', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive();
  const r = await A.copyBatch({ db, post: drive.post, cfg: { url: cfg.url, secret: 'nope-nope-nope-nope' }, orders: A.pickBatch(list(db)).slice(0, 4) });
  assert.equal(r.done, 1); // o001 مالوش صور، فمفيش رفع
  assert.equal(r.failed.length, 3);
  assert.equal(r.failed[0].error, 'auth');
});

test('removeCopied removes only verified copies and keeps the order record', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive();
  await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)) });
  const used = A.estimateBytes(list(db));
  assert.equal(A.removable(list(db)).length, 67);
  const n = await A.removeCopied({ db, orders: list(db) });
  assert.equal(n, 67);
  const o0 = db.data.orders.o000;
  assert.equal(o0.paymentProof, undefined);
  assert.equal(db.data.printFiles['k0-front'], undefined);
  assert.equal(o0.customerName, 'تجربة');
  assert.ok(o0.archive.proof.url && o0.archive.print['k0-front'].url && o0.archive.removedAt);
  assert.ok(A.estimateBytes(list(db)) < used);
  assert.equal(A.estimateBytes(list(db)), 0);
  assert.equal(A.removable(list(db)).length, 0);
});

test('removeAfter runs removal right after a verified copy', async () => {
  const db = fakeDb(makeData(100)), drive = fakeDrive();
  const r = await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)), removeAfter: true });
  assert.equal(r.removed, 67);
  assert.deepEqual(db.data.printFiles, {});
});

test('a missing print file is noted and does not block the order', async () => {
  const data = makeData(100); delete data.printFiles['k3-front'];
  const db = fakeDb(data), drive = fakeDrive();
  const r = await A.copyBatch({ db, post: drive.post, cfg, orders: A.pickBatch(list(db)) });
  assert.equal(r.done, 100);
  assert.equal(db.data.orders.o003.archive.print['k3-front'].missing, true);
});

test('validUrl only takes an Apps Script web app link', () => {
  assert.ok(A.validUrl('https://script.google.com/macros/s/AKfy-cb_123/exec'));
  assert.ok(!A.validUrl('https://evil.example/macros/s/x/exec'));
  assert.ok(!A.validUrl('http://script.google.com/macros/s/x/exec'));
});

// Code.gs بخدمات جوجل وهمية
function loadGs(secret) {
  const store = {};
  const mkFolder = name => ({ name, kids: {}, files: [], getUrl: () => 'https://drive.google.com/drive/folders/' + name,
    getFoldersByName(n) { const f = this.kids[n]; return { hasNext: () => !!f, next: () => f }; },
    createFolder(n) { return (this.kids[n] = mkFolder(n)); },
    createFile(blob) { const id = 'f' + Object.keys(store).length; store[id] = blob; this.files.push(blob.name); return { getId: () => id, getUrl: () => 'https://drive.google.com/file/d/' + id + '/view' }; } });
  const rootF = mkFolder('root');
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => secret }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    DriveApp: { getRootFolder: () => rootF, getFileById: id => ({ getBlob: () => ({ getBytes: () => store[id].bytes }) }) },
    Utilities: { base64Decode: b => Array.from(Buffer.from(b, 'base64'), x => (x > 127 ? x - 256 : x)),
      newBlob: (bytes, mime, name) => ({ bytes, mime, name }), DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (alg, bytes) => Array.from(crypto.createHash('sha256').update(Buffer.from(bytes.map(x => (x + 256) % 256))).digest(), x => (x > 127 ? x - 256 : x)) },
    ContentService: { createTextOutput: t => ({ text: t, setMimeType() { return JSON.parse(t); } }), MimeType: { JSON: 'json' } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'tools/drive-archive/Code.gs'), 'utf8'), ctx);
  return { ctx, rootF };
}
test('Code.gs saves into the archive folder and returns a matching fingerprint', () => {
  const S = 'abcdefghijklmnopqrstu';
  const { ctx, rootF } = loadGs(S);
  const call = b => ctx.doPost({ postData: { contents: JSON.stringify(b) } });
  assert.deepEqual(call({ action: 'ping', secret: 'wrong' }), { ok: false, error: 'auth' });
  const b64 = Buffer.from([0, 1, 2, 250, 255]).toString('base64');
  const r = call({ action: 'save', secret: S, folder: ['دفعة 1', 'FK/../X'], name: 'a.jpg', mime: 'image/jpeg', b64 });
  assert.equal(r.ok, true);
  assert.equal(r.size, 5);
  assert.equal(r.sha256, crypto.createHash('sha256').update(Buffer.from([0, 1, 2, 250, 255])).digest('hex'));
  const top = rootF.kids['فكرة خشبة - أرشيف الطلبات'];
  assert.ok(top.kids['دفعة 1'].kids['FK-..-X'].files.includes('a.jpg'));
  assert.equal(call({ action: 'save', secret: S, name: 'x.exe', mime: 'application/x-msdownload', b64 }).error, 'mime');
  assert.equal(loadGs('short').ctx.doPost({ postData: { contents: JSON.stringify({ action: 'ping', secret: 'short' }) } }).error, 'auth');
});
