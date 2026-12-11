// Cloudflare Pages: نفس دالة Vercel اللي في api/store.js من غير تغيير
import handler from '../../api/store.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
