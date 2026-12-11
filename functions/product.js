// /product: بوتات السوشيال بتاخد صفحة معاينة فيها صورة واسم وسعر المنتج،
// والناس بتاخد صفحة المنتج العادية (product.html = نسخة من product-page.html بيعملها cf/build.mjs)
import og from '../api/product-og.js';
import { vercel, isSocialBot } from '../cf/adapter.mjs';
const preview = vercel(og);
export async function onRequest(context) {
    if (isSocialBot(context.request.headers.get('user-agent'))) return preview(context);
    return context.next();
}
