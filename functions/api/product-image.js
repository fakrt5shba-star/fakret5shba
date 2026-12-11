// Cloudflare Pages: نفس دالة Vercel اللي في api/product-image.js من غير تغيير
import handler from '../../api/product-image.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
