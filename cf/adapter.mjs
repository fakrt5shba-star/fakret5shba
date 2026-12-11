// يشغّل دوال Vercel اللي في api/*.js على Cloudflare Pages Functions من غير ما نكتبها تاني:
// بيحوّل الطلب لشكل req/res بتاع Vercel، وبيعمل كاش على حافة Cloudflare بنفس معنى
// Cache-Control اللي الدالة بتبعته (s-maxage / stale-while-revalidate / stale-if-error)،
// عشان Cloudflare مش بيعمل كاش لرد الدوال لوحده زي Vercel.

// نفس قايمة البوتات اللي في vercel.json (rewrite بتاع /product)
export const SOCIAL_BOT = /(facebookexternalhit|Facebot|meta-externalagent|WhatsApp|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|Pinterest|SkypeUriPreview|Snapchat|redditbot|Viber)/;
export const isSocialBot = ua => SOCIAL_BOT.test(String(ua || ''));

const INTERNAL = ['x-fk-cached-at', 'x-fk-fresh', 'x-fk-stale'];

function setupEnv(env) {
    if (!env) return;
    if (typeof globalThis.process === 'undefined') globalThis.process = { env: {} };
    if (!globalThis.process.env) globalThis.process.env = {};
    for (const [k, v] of Object.entries(env)) if (typeof v === 'string') globalThis.process.env[k] = v;
    // للتجربة على الجهاز بس: نوجّه طلبات Firebase لسيرفر محلي
    if (env.FK_DB_URL && !globalThis.__fkFetchPatched) {
        const orig = globalThis.fetch.bind(globalThis);
        globalThis.fetch = (u, o) => {
            const s = typeof u === 'string' ? u : u && u.url;
            if (s && /^https:\/\/[^/]+(firebasedatabase\.app|firebaseio\.com)/.test(s)) return orig(s.replace(/^https:\/\/[^/]+/, env.FK_DB_URL), o);
            return orig(u, o);
        };
        globalThis.__fkFetchPatched = true;
    }
}

function parseCC(v) {
    const out = {};
    String(v || '').split(',').forEach(part => {
        const [k, val] = part.trim().toLowerCase().split('=');
        if (k) out[k] = val === undefined ? true : Number(val);
    });
    return out;
}

async function toReq(request) {
    const url = new URL(request.url);
    const headers = {};
    request.headers.forEach((v, k) => { headers[k] = v; });
    let body;
    if (!['GET', 'HEAD'].includes(request.method)) {
        const text = await request.text();
        body = text;
        if (/json/i.test(headers['content-type'] || '')) { try { body = JSON.parse(text); } catch (e) { body = text; } }
    }
    return { method: request.method, url: url.pathname + url.search, headers, query: Object.fromEntries(url.searchParams), body };
}

function makeRes() {
    return {
        statusCode: 200, _h: new Headers(), _body: null,
        setHeader(k, v) { this._h.set(k, String(v)); return this; },
        getHeader(k) { return this._h.get(k); },
        removeHeader(k) { this._h.delete(k); },
        status(n) { this.statusCode = n; return this; },
        send(b) {
            if (b != null && typeof b === 'object' && !(b instanceof Uint8Array) && !(b instanceof ArrayBuffer)) {
                if (!this._h.has('content-type')) this._h.set('content-type', 'application/json; charset=utf-8');
                b = JSON.stringify(b);
            }
            this._body = b; return this;
        },
        json(o) { this._h.set('content-type', 'application/json; charset=utf-8'); this._body = JSON.stringify(o); return this; },
        end(b) { if (b !== undefined) this._body = b; return this; },
        redirect(code, loc) { if (typeof code === 'string') { loc = code; code = 307; } this.statusCode = code; this._h.set('location', loc); return this; }
    };
}

async function runHandler(handler, request) {
    const req = await toReq(request);
    const res = makeRes();
    try { await handler(req, res); }
    catch (e) { return new Response('server error', { status: 500, headers: { 'cache-control': 'no-store' } }); }
    const noBody = [204, 304].includes(res.statusCode) || (res.statusCode >= 300 && res.statusCode < 400 && res._body == null);
    return new Response(noBody ? null : (res._body == null ? '' : res._body), { status: res.statusCode, headers: res._h });
}

// نسخة للمتصفح من غير العلامات الداخلية
function clientCopy(res, state) {
    const h = new Headers(res.headers);
    INTERNAL.forEach(k => h.delete(k));
    h.set('x-fk-cache', state);
    return new Response(res.body, { status: res.status, headers: h });
}

export function vercel(handler, opts = {}) {
    const now = opts.now || (() => Date.now());
    return async (context) => {
        const { request, env } = context;
        setupEnv(env);
        const cache = opts.cache !== undefined ? opts.cache : (typeof caches !== 'undefined' ? caches.default : null);
        const cacheable = !!cache && request.method === 'GET';
        const key = new Request(new URL(request.url).toString(), { method: 'GET' });

        // بنشغّل الدالة، ولو الرد ينفع يتخزن بنحطه في الكاش ونرجع نسخة للمتصفح
        const fresh = async () => {
            const res = await runHandler(handler, request);
            const cc = parseCC(res.headers.get('cache-control'));
            const sMax = Number(cc['s-maxage']) || 0;
            if (cacheable && res.status === 200 && sMax > 0 && !cc['no-store'] && !cc.private) {
                const keep = sMax + Math.max(Number(cc['stale-while-revalidate']) || 0, Number(cc['stale-if-error']) || 0);
                const stored = new Headers(res.headers);
                stored.set('cache-control', `public, max-age=${keep}`);
                stored.set('x-fk-cached-at', String(now()));
                stored.set('x-fk-fresh', String(sMax));
                stored.set('x-fk-client-cc', res.headers.get('cache-control') || '');
                const body = await res.arrayBuffer();
                await cache.put(key, new Response(body, { status: 200, headers: stored }));
                return { res: new Response(body, { status: 200, headers: res.headers }), ok: true };
            }
            return { res, ok: res.status < 500 };
        };

        if (cacheable) {
            const hit = await cache.match(key);
            if (hit) {
                const age = (now() - Number(hit.headers.get('x-fk-cached-at') || 0)) / 1000;
                const restore = r => { const h = new Headers(r.headers); const cc = h.get('x-fk-client-cc'); h.delete('x-fk-client-cc'); if (cc != null) h.set('cache-control', cc); return new Response(r.body, { status: r.status, headers: h }); };
                if (age < Number(hit.headers.get('x-fk-fresh') || 0)) return clientCopy(restore(hit), 'HIT');
                // قديمة: نرجعها على طول ونجدّدها في الخلفية (ولو التجديد فشل، القديمة بتفضل)
                const refresh = fresh().catch(() => null);
                if (context.waitUntil) context.waitUntil(refresh);
                return clientCopy(restore(hit), 'STALE');
            }
        }
        const { res } = await fresh();
        return clientCopy(res, cacheable ? 'MISS' : 'BYPASS');
    };
}

// قواعد headers من vercel.json لملف _headers بتاع Cloudflare
export function headersFile(rules) {
    const lines = [];
    for (const r of rules || []) {
        let sources = [r.source];
        const alt = r.source.match(/\(([^()*]+\|[^()*]+)\)/);
        if (alt) sources = alt[1].split('|').map(a => r.source.replace(alt[0], a));
        for (const s of sources) {
            lines.push(s.replace(/\(\.\*\)/g, '*'));
            for (const h of r.headers || []) lines.push(`  ${h.key}: ${h.value}`);
        }
    }
    return lines.join('\n') + '\n';
}
