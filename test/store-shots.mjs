/**
 * لقطات المتجر من بناء الديمو — `node test/store-shots.mjs <المقاس>`.
 *
 * المقاسات: iphone69 (آبل، آيفون ٦٫٩" = 1290×2796) · ipad13 (آبل، آيباد ١٣"
 * = 2064×2752) · android (بلاي = 1080×1920).
 *
 * 🔴 **شاشة «الخدمات» مستثناة عن قصد:** بناء الديمو محفظته شغّالة (هو عرض
 * المنتج)، والإنتاج مكتوب عليه **«قريبًا»** — فلقطة بمحفظة شغّالة وفواتير
 * مفتوحة **تحريف لميزة مش متاحة**، وده بالظبط اللي المتاجر بترفض عليه.
 *
 * ⚠️ **ولازم بناء الديمو مش وضع الـAPI**: اللقطة لازم تبقى من بيانات تجريبية.
 * لقطات بلاي المنشورة قبل ٢ ديسمبر ٢٠٢٦ كان فيها **رقم موبايل حقيقي وأسماء
 * وكلام ناس حقيقيين** — وده سبب استبدال مستقل عن إن الواجهة اتغيّرت.
 *
 * التشغيل محتاج `npm ci` جوه `test/`، وبيستخدم كروم النظام (`channel: "chrome"`)
 * لأن تنزيل متصفحات Playwright محجوب في بيئة Claude.
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

/** المقاس المنطقي × التكبير = البكسل اللي المتجر بيطلبه. */
const SIZES = {
  // 🔴 تبويب الآيفون في App Store Connect بقى **«iPhone with Dynamic Island
  // (medium display)»** وبيقبل 1206×2622 أو 1179×2556 — **مش** 1290×2796.
  // ده المقاس اللي بيترفع فعلًا من الصفحة (آيفون ١٦ برو: 402×874 نقطة ×3).
  iphone63: { width: 402, height: 874, scale: 3, mobile: true },
  // آيفون ١٦ برو ماكس (1290×2796) — من Media Manager، مش من التبويب الأساسي
  iphone69: { width: 430, height: 932, scale: 3, mobile: true },
  // آيباد برو ١٣" — مطلوب **بس لو** التطبيق معلن إنه بيدعم الآيباد
  ipad13: { width: 1032, height: 1376, scale: 2, mobile: true },
  // بلاي
  android: { width: 540, height: 960, scale: 2, mobile: true },
};

const key = process.argv[2];
const size = SIZES[key];
if (!size) {
  console.error(`المقاس لازم يكون واحدًا من: ${Object.keys(SIZES).join(" · ")}`);
  process.exit(2);
}

const INDEX = path.join(ROOT, "dist-single", "index.html");
if (!fs.existsSync(INDEX)) {
  console.error("مفيش dist-single — شغّلي: npx vite build -c vite.single.config.ts");
  process.exit(2);
}

const OUT = path.join(ROOT, `store-shots-${key}`);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({
  viewport: { width: size.width, height: size.height },
  deviceScaleFactor: size.scale,
  locale: "ar-EG",
  isMobile: size.mobile,
  hasTouch: size.mobile,
});
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));

/** الإعلان البيني بيغطّي الشاشة **وبيمنع أي ضغطة**، والبانرات بتاكل اللقطة. */
async function clearOverlays() {
  for (let i = 0; i < 12; i++) {
    const b = page.getByRole("button", { name: /إغلاق الإعلان/ });
    if (await b.count()) { await b.first().click().catch(() => {}); await page.waitForTimeout(400); break; }
    await page.waitForTimeout(500);
  }
  for (let i = 0; i < 6; i++) {
    const h = page.getByRole("button", { name: /إخفاء الإعلان/ });
    if (!(await h.count())) break;
    await h.first().click().catch(() => {});
    await page.waitForTimeout(250);
  }
}

async function load() {
  await page.goto("file://" + INDEX);
  await page.waitForTimeout(1500);
  const demo = page.getByRole("button", { name: /ادخل بالحساب التجريبي/ });
  if (await demo.count()) { await demo.click(); await page.waitForTimeout(2000); }
  // شيت جهات الاتصال بيفتح لوحده على الويب
  for (const re of [/ليس الآن/, /لاحقًا|لاحقا|تخطّ|تخطي|مش دلوقتي/]) {
    const b = page.getByRole("button", { name: re });
    if (await b.count()) { await b.first().click().catch(() => {}); await page.waitForTimeout(600); }
  }
  await clearOverlays();
}

/**
 * 🔴 بيخفي **محادثة اختبار التخطيط** (`t5` في `src/store/seed.ts`) من اللقطة.
 * اسمها `nsw-bity& : ḥmt nswt 👑 : مجموعة باسم طويل جدًا للاختبار` ومعمول بالشكل
 * ده **عن قصد** عشان يكسر التخطيط لو فيه عطل — فهي لازم تفضل في بيانات الديمو،
 * إنما في لقطة متجر بتتقرا كأنها **بيانات مكسورة** وبتبوّظ أول انطباع.
 *
 * الإخفاء في المتصفح وقت اللقطة بس — مابيلمسش التطبيق ولا بيانات الديمو.
 */
async function hideLayoutFixture() {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("*")) {
      if (el.children.length) continue;                 // الورقة اللي فيها النصّ
      if (!/nsw-bity/.test(el.textContent || "")) continue;
      const row = el.closest("li,a,button") || el.parentElement;
      if (row) row.style.display = "none";
    }
  }).catch(() => {});
}

const taken = [];
async function shot(name) {
  await clearOverlays();
  await hideLayoutFixture();
  await page.waitForTimeout(500);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  taken.push(name);
  console.log("shot", name);
}

async function tab(label) {
  await clearOverlays();
  await page.getByRole("link", { name: label, exact: true }).first().click();
  await page.waitForTimeout(1000);
}

await load();
await shot("01-chats");

await clearOverlays();
await page.getByText("مريم عبد الله").first().click();
await page.waitForTimeout(1400);
await shot("02-chat");

await page.getByRole("button", { name: /^إيموجي$/ }).first().click();
await page.waitForTimeout(500);
await page.getByRole("tab", { name: /فرعوني/ }).click();
await page.waitForTimeout(700);
await shot("03-stickers");

await load(); // الرجوع للجذر بدل ما نمشي بالـback في شيت مفتوح
for (const [label, name] of [["المجموعات", "04-groups"], ["الغرف", "05-rooms"], ["الحساب", "06-account"]]) {
  await tab(label);
  await shot(name);
}

console.log(`\nالمقاس: ${size.width * size.scale}×${size.height * size.scale} — ${taken.length} لقطة في ${OUT}`);
console.log("pageerrors=", errs.length, errs.slice(0, 2).join(" | "));
await browser.close();
if (errs.length) process.exit(1);
