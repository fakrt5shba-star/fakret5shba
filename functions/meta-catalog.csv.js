// /meta-catalog.csv لكتالوج ميتا (على Vercel كان rewrite لـ /api/meta-catalog)
import handler from '../api/meta-catalog.js';
import { vercel } from '../cf/adapter.mjs';
export const onRequest = vercel(handler);
