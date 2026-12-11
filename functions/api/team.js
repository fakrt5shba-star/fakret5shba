// Cloudflare Pages: نفس دالة Vercel اللي في api/team.js
import handler from '../../api/team.js';
import { vercel } from '../../cf/adapter.mjs';
export const onRequest = vercel(handler);
