// Cloudflare Pages: نفس دالة Vercel اللي في api/notify-order.js من غير تغيير
import handler from '../../api/notify-order.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
