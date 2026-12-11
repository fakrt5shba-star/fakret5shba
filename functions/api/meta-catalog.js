// Cloudflare Pages: نفس دالة Vercel اللي في api/meta-catalog.js من غير تغيير
import handler from '../../api/meta-catalog.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
