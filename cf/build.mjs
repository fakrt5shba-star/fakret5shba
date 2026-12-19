// بناء نسخة Cloudflare Pages في dist/: ملفات الموقع العامة بس + _headers + _routes.json
// (Vercel مش بيستخدم الملف ده؛ هو بيقرا vercel.json زي ما هو)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { headersFile } from './adapter.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
// حاجات داخلية مش للزوار
const SKIP = new Set(['.git', '.github', '.vercel', '.wrangler', 'node_modules', 'dist', 'tools', 'functions', 'cf', 'api', 'docs', 'data',
    '_old-backup', 'reports', 'security.js', 'wrangler.toml', 'vercel.json', '.vercelignore', '.gitignore', 'database.rules.json', 'package.json', 'package-lock.json']);
const skipFile = name => SKIP.has(name) || /\.md$/i.test(name);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
let files = 0;
for (const name of fs.readdirSync(ROOT)) {
    if (skipFile(name)) continue;
    fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true, filter: src => !/(^|\/)(\.DS_Store|node_modules)$/.test(src) });
}
// /product للناس = صفحة المنتج (لو حصة الدوال خلصت، الصفحة بتفضل شغالة كملف عادي)
fs.copyFileSync(path.join(ROOT, 'product-page.html'), path.join(OUT, 'product.html'));

const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
fs.writeFileSync(path.join(OUT, '_headers'), headersFile(vercel.headers));
// الدوال بتشتغل على المسارات دي بس؛ أي حاجة تانية ملف عادي ببلاش ومن غير حد
fs.writeFileSync(path.join(OUT, '_routes.json'), JSON.stringify({ version: 1, include: ['/api/*', '/product', '/meta-catalog.csv'], exclude: [] }, null, 2) + '\n');

const walk = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0);
files = walk(OUT);
if (files > 19000) throw new Error(`too many files for Cloudflare Pages: ${files}`);
console.log(`dist ready: ${files} files`);
