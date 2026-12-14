/**
 * أرشيف صور الطلبات على جوجل درايف — فكرة خشبة
 * ده سكريبت بيتحط في script.google.com على حساب جوجل بتاعك، وبيحفظ الملفات في فولدر
 * «فكرة خشبة - أرشيف الطلبات» على درايف بتاعك. لوحة الإدارة بتبعتله الصور، وهو بيرجّع
 * رابط الملف وبصمته (SHA-256) بعد ما يقرا الملف تاني من درايف، عشان نتأكد إن النسخة سليمة.
 *
 * الإعداد: Project Settings > Script properties > SECRET = الكلمة السرية اللي لوحة الإدارة عملتها.
 * النشر: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * الملفات بتفضل خاصة على درايف بتاعك (مش بتتشارك مع حد).
 */
var ROOT_NAME = 'فكرة خشبة - أرشيف الطلبات';
var MIMES = { 'image/jpeg': true, 'image/png': true, 'image/webp': true, 'application/json': true };
var MAX_B64 = 30000000;

function doPost(e) {
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
    if (secret.length < 16 || typeof req.secret !== 'string' || req.secret !== secret) return out_({ ok: false, error: 'auth' });
    if (req.action === 'ping') return out_({ ok: true, root: root_().getUrl() });
    if (req.action !== 'save') return out_({ ok: false, error: 'action' });
    if (!MIMES[req.mime]) return out_({ ok: false, error: 'mime' });
    if (typeof req.b64 !== 'string' || !req.b64 || req.b64.length > MAX_B64) return out_({ ok: false, error: 'size' });
    var name = clean_(req.name) || 'file';
    var path = (Array.isArray(req.folder) ? req.folder : []).slice(0, 3).map(clean_).filter(String);
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    var folder;
    try {
      folder = root_();
      for (var i = 0; i < path.length; i++) folder = child_(folder, path[i]);
    } finally { lock.releaseLock(); }
    var bytes = Utilities.base64Decode(req.b64);
    var file = folder.createFile(Utilities.newBlob(bytes, req.mime, name));
    // نقرا الملف تاني من درايف ونحسب بصمته، عشان اللوحة تقارنها باللي عندها قبل أي مسح
    var back = DriveApp.getFileById(file.getId()).getBlob().getBytes();
    return out_({ ok: true, id: file.getId(), url: file.getUrl(), size: back.length, sha256: hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, back)) });
  } catch (err) {
    return out_({ ok: false, error: String((err && err.message) || err).slice(0, 200) });
  }
}

function doGet() { return out_({ ok: true, service: 'fekra-archive' }); }

function root_() {
  var it = DriveApp.getRootFolder().getFoldersByName(ROOT_NAME);
  return it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(ROOT_NAME);
}
function child_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function clean_(s) { return String(s == null ? '' : s).replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^\.+/, '').trim().slice(0, 80); }
function hex_(bytes) {
  var h = '';
  for (var i = 0; i < bytes.length; i++) { var b = (bytes[i] + 256) % 256; h += (b < 16 ? '0' : '') + b.toString(16); }
  return h;
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
