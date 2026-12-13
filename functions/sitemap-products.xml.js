// /sitemap-products.xml على Cloudflare Pages (على Vercel rewrite لـ /api/sitemap-products)
import handler from '../api/sitemap-products.js';
import { vercel } from '../cf/adapter.mjs';
export const onRequest = vercel(handler);
