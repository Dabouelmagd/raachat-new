/**
 * لقطتا الموقع التعريفي — `node test/site-shot.mjs`.
 *
 * بتطلّع **لقطتين** من نفس البناء ونفس الحساب:
 *   - `site/app-chats.png` — الهاتف، **780×1452** (390×726 نقطة × 2).
 *   - `site/app-tablet.png` — الجهاز اللوحي، **2048×1536** (1024×768 × 2).
 * والمقاسات دي مكتوبة في `width`/`height` بتاع كل `<img>` في `site/index.html` —
 * لو اتغيّرت، السمتان لازم يتغيّروا معاها وإلا المتصفح يحجز مكانًا بنسبة غلط.
 *
 * ⚠️ **ولازم بناء الديمو مش وضع الـAPI**: الموقع بيقول إن اللقطة «من بناء
 * التطبيق ببيانات تجريبية»، واللقطة من وضع الـAPI فيها بيانات ناس حقيقيين —
 * نفس سبب استبدال لقطات بلاي في ٢ ديسمبر ٢٠٢٦.
 *
 * 🔴 **والبانر بيفضل ظاهر عن قصد** — على عكس لقطات المتجر: نصّ الموقع نفسه
 * بيقول «والبانر اللي في النص ده مكان إعلان حقيقي»، فإخفاؤه بيخلّي الكلام
 * بيشاور على حاجة مش في الصورة. اللي بيتقفل هو **الإعلان البيني** وحده،
 * لأنه بيغطّي الشاشة بالكامل.
 *
 * 🔴 **ولقطة الجهاز اللوحي لازم تكون ومحادثة مفتوحة.** التطبيق على الشاشة
 * الكبيرة بيعرض عمودين، والعمود التاني قبل أي اختيار بيقول «اختر محادثة من
 * القائمة للبدء» — يعني **نصّ الصفحة هيقول «عمودان» والصورة نصّها فاضي**،
 * وهو بالظبط عطل «اللقطة بتكذّب النصّ» بتاع ٢٧ ديسمبر. فالسكربت بيفتح محادثة
 * **وبيتأكد إن نصّ الحالة الفاضية اختفى** قبل الحفظ.
 *
 * التشغيل محتاج `npm ci` جوه `test/`، وبيستخدم كروم النظام (`channel: "chrome"`)
 * لأن تنزيل متصفحات Playwright محجوب في بيئة Claude.
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const INDEX = path.join(ROOT, "dist-single", "index.html");

/** لازم تطابق `width`/`height` بتاع كل `<img>` في `site/index.html`. */
export const SHOTS = {
  phone: { width: 390, height: 726, scale: 2, out: "app-chats.png", mobile: true },
  tablet: { width: 1024, height: 768, scale: 2, out: "app-tablet.png", mobile: false },
};

if (!fs.existsSync(INDEX)) {
  console.error("مفيش dist-single — شغّلي: npx vite build -c vite.single.config.ts");
  process.exit(2);
}

const browser = await chromium.launch({ channel: "chrome" });
const fail = [];

/** الإعلان البيني بيغطّي الشاشة **وبيمنع أي ضغطة**. البانر بيفضل. */
async function closeInterstitial(page) {
  for (let i = 0; i < 12; i++) {
    const b = page.getByRole("button", { name: /إغلاق الإعلان/ });
    if (await b.count()) { await b.first().click().catch(() => {}); await page.waitForTimeout(400); return; }
    await page.waitForTimeout(500);
  }
}

/**
 * 🔴 بيخفي **محادثة اختبار التخطيط** (`t5` في `src/store/seed.ts`) من اللقطة.
 * اسمها معمول **عن قصد** عشان يكسر التخطيط لو فيه عطل، فهي لازم تفضل في بيانات
 * الديمو — إنما في لقطة منشورة بتتقرا كأنها بيانات مكسورة.
 */
async function hideLayoutFixture(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("*")) {
      if (el.children.length) continue;
      if (!/nsw-bity/.test(el.textContent || "")) continue;
      const row = el.closest("li,a,button") || el.parentElement;
      if (row) row.style.display = "none";
    }
  }).catch(() => {});
}

/** بيفتح الديمو ويقفل الشيتات والإعلان البيني ويخفي محادثة اختبار التخطيط. */
async function openDemo(page) {
  await page.goto("file://" + INDEX);
  await page.waitForTimeout(1500);
  const demo = page.getByRole("button", { name: /ادخل بالحساب التجريبي/ });
  if (await demo.count()) { await demo.click(); await page.waitForTimeout(2000); }
  // شيت جهات الاتصال بيفتح لوحده على الويب
  for (const re of [/ليس الآن/, /لاحقًا|لاحقا|تخطّ|تخطي|مش دلوقتي/]) {
    const b = page.getByRole("button", { name: re });
    if (await b.count()) { await b.first().click().catch(() => {}); await page.waitForTimeout(600); }
  }
  await closeInterstitial(page);
  await hideLayoutFixture(page);
  await page.waitForTimeout(600);
}

/**
 * الفحوص المشتركة: المصطلح الحالي على الشاشة، ومفيش صفّ محادثة بلا معاينة.
 *
 * 🔴 **صفّ محادثة بلا معاينة بيتقرا في لقطة منشورة كأن التطبيق فاضي.**
 * حصل فعلًا: `t3` و`t4` كانوا بلا رسائل فالقايمة بتقول «لا توجد رسائل بعد»
 * مرتين، و`t2` آخر رسالة فيها استطلاع نصّه فاضي فمعاينتها كانت **سطرًا
 * فاضيًا** — تلات صفوف من أربعة. والنصّ المنشور نفسه بيقول «لقطة حقيقية من
 * شاشة الدردشات»، فصفوف فاضية بتخلّي الادعاء ده يشتغل ضدنا.
 *
 * والعدّ الكلّي شرط: المحدِّد اللي مابيلاقيش ولا عنصر بيعدّي **في سكوت**
 * ويقول إن مفيش فاضي وهو مابصّش أصلًا (نفس درس عدّاد `live`).
 */
async function checkChatList(page, tag) {
  // المحدِّدات منسوخة من الشاشة بالحرف: فلتر «المجموعات» في `ChatsScreen`
  // و«قصتك» في `StoriesBar` — مش مصوغة بالقياس.
  for (const [name, re] of [["المجموعات", /المجموعات/], ["قصتك", /قصتك/]]) {
    if (!(await page.getByText(re).count())) fail.push(`[${tag}] مفيش «${name}» على الشاشة`);
  }
  if (await page.getByText(/جروب|ستوري/).count()) fail.push(`[${tag}] لسه فيه «جروب» أو «ستوري» على الشاشة`);
  if (await page.getByText(/لا توجد رسائل بعد/).count()) fail.push(`[${tag}] فيه محادثة بلا رسائل في اللقطة`);
  const preview = await page.evaluate(() => {
    const all = [...document.querySelectorAll("span.truncate.text-xs")];
    return { total: all.length, blank: all.filter((s) => !(s.textContent || "").trim()).length };
  });
  if (preview.total < 4) fail.push(`[${tag}] محدِّد المعاينة لقى ${preview.total} صفوف بس — المفروض ٤ على الأقل`);
  if (preview.blank) fail.push(`[${tag}] ${preview.blank} صفّ معاينته فاضية`);
}

/** بيقرا مقاس PNG من ترويسته (مفيش تبعية صور). */
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

for (const [tag, s] of Object.entries(SHOTS)) {
  const out = path.join(ROOT, "site", s.out);
  const ctx = await browser.newContext({
    viewport: { width: s.width, height: s.height },
    deviceScaleFactor: s.scale,
    locale: "ar-EG",
    isMobile: s.mobile,
    hasTouch: s.mobile,
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));

  await openDemo(page);

  if (tag === "tablet") {
    /** نصّ العمود الفاضي، منسوخ بالحرف من `App.tsx`. */
    const EMPTY = /اختر محادثة من القائمة للبدء/;
    if (!(await page.getByText(EMPTY).count())) {
      fail.push("[tablet] العمودان مش ظاهران — نصّ العمود الفاضي مش على الشاشة أصلًا");
    }
    await page.getByText("مريم عبد الله").first().click().catch(() => {});
    await page.waitForTimeout(1200);
    // الفحص الحاسم: لو الضغطة ما اشتغلتش، اللقطة بتتنشر بعمود فاضي والنصّ بيقول عمودين.
    if (await page.getByText(EMPTY).count()) fail.push("[tablet] المحادثة ما اتفتحتش — العمود التاني لسه فاضي");
    if (!(await page.getByText(/هبعته وياه|ماشي الحال/).count())) {
      fail.push("[tablet] مفيش رسائل في عمود المحادثة");
    }
  }

  await checkChatList(page, tag);
  await page.screenshot({ path: out });
  await ctx.close();

  const got = pngSize(out);
  const want = { width: s.width * s.scale, height: s.height * s.scale };
  if (got.width !== want.width || got.height !== want.height) {
    fail.push(`[${tag}] المقاس ${got.width}×${got.height} والمفروض ${want.width}×${want.height}`);
  }
  if (errs.length) fail.push(`[${tag}] pageerrors=${errs.length}: ${errs.slice(0, 2).join(" | ")}`);
  if (!fail.length) console.log(`✅ site/${s.out} — ${got.width}×${got.height}`);
}

await browser.close();

if (fail.length) {
  console.error("❌ " + fail.join("\n❌ "));
  process.exit(2);
}
