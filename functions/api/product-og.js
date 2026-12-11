// Cloudflare Pages: نفس دالة Vercel اللي في api/product-og.js من غير تغيير
import handler from '../../api/product-og.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
