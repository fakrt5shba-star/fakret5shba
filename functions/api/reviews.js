// Cloudflare Pages: نفس دالة Vercel اللي في api/reviews.js من غير تغيير
import handler from '../../api/reviews.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
