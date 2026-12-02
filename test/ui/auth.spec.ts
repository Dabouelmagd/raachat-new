import { expect, test } from "@playwright/test";
import { DIST, requireBuild } from "../helpers";

/**
 * شاشة الدخول.
 *
 * التاريخ: قبل ١٢ أكتوبر كانت **كود لمرة واحدة وبس** (ومفيش تسجيل باسم). من ١٢
 * أكتوبر بقى الافتراضي **كلمة سر**. ومن ٢ ديسمبر ٢٠٢٦ رجع **الكود** هو الافتراضي
 * بطلب داليا («التسجيل أسهل وأسرع وأوضح») — والفرق عن نسخة ما قبل أكتوبر إن مسار
 * الكود الواحد بقى بيدخل **وبيعمل حساب** (اسم وتاريخ ميلاد في نفس الخطوة)، وكلمة
 * السر بقت اختيارية لمن يريدها.
 *
 * 🔴 والتعديلات في الملف ده **مقصودة مش إصلاح اختبار ساقط**: أسماء الاختبارات
 * القديمة كانت بتوثّق «الافتراضي كلمة سر»، ولو اتسابت كانت هتحمي السلوك القديم
 * (درس ٢٦ أكتوبر: الاختبار اللي بيوثّق سلوكًا غلط بيحميه).
 *
 * ملحوظة: البناء هنا هو بناء الديمو (مفيش سيرفر)، فاللي بيتفحص هو **الشاشة
 * نفسها**: المسارات موجودة، وقواعد الإدخال شغّالة قبل أي نداء. التحقّق من
 * السيرفر نفسه في `server/test/password.test.ts` (١٢ اختبار).
 */
const open = async (page: import("@playwright/test").Page) => {
  requireBuild();
  await page.goto("file://" + DIST);
};
const btn = (page: import("@playwright/test").Page, name: RegExp) => page.getByRole("button", { name });

test("الافتراضي الدخول بكود على البريد — ومفيش خانة كلمة سر أصلًا", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: /^الدخول أو إنشاء حساب$/ })).toBeVisible();
  await expect(page.getByLabel("البريد الإلكتروني")).toBeVisible();
  // 🔴 ده بيت القصيد: خانة كلمة السر **مش موجودة** في المسار الافتراضي، فمستحيل
  // المستخدم يقع في «الإيميل أو كلمة السر غلط» وهو أصلًا مالوش كلمة سر.
  await expect(page.getByLabel("كلمة السر", { exact: true })).toHaveCount(0);
  await expect(btn(page, /^ابعتلي الكود$/)).toBeVisible();
  // ومسار كلمة السر فاضل متاح للي عاملها
  await expect(btn(page, /^عندي كلمة سر$/)).toBeVisible();
});

test("إرشاد الخطوة ظاهر من أول شاشة وبيتغيّر مع كل مسار", async ({ page }) => {
  await open(page);
  const hint = page.locator('[role="status"]').first();
  await expect(hint).toContainText(/ابعتلي الكود/);
  await btn(page, /^عندي كلمة سر$/).click();
  await expect(hint).toContainText(/كلمة السر اللي عملتها بنفسك/);
  await btn(page, /^حساب جديد بكلمة سر$/).click();
  await expect(hint).toContainText(/كود تأكيد مرة واحدة/);
});

test("«تذكّرني» موجود ومفعّل افتراضيًا، وقفله بيقول إيه اللي هيحصل", async ({ page }) => {
  await open(page);
  const box = page.getByRole("checkbox", { name: /تذكّرني|Remember me/ });
  await expect(box).toBeChecked();
  await expect(page.getByText(/تفضل داخلًا على الجهاز ده/)).toBeVisible();
  await box.uncheck();
  await expect(page.getByText(/هتخرج أول ما تقفل التطبيق/)).toBeVisible();
  // 🔴 والخانة لازم تكون **عملت حاجة** فعلًا: التفضيل اتكتب في التخزين، مش حالة
  // في الذاكرة بتضيع. خانة بتتحرك وماتغيّرش حاجة أسوأ من غيابها.
  const stored = await page.evaluate(() => { try { return localStorage.getItem("rachat-remember"); } catch { return "no-storage"; } });
  expect(stored === "0" || stored === "no-storage", `التفضيل المتوقّع "0" — اللي اتقرا: ${stored}`).toBe(true);
  await box.check();
  const back = await page.evaluate(() => { try { return localStorage.getItem("rachat-remember"); } catch { return "no-storage"; } });
  expect(back === "1" || back === "no-storage").toBe(true);
});

test("زرار الكود مقفول لحد ما البريد الإلكتروني يتكتب صح", async ({ page }) => {
  await open(page);
  const send = btn(page, /^ابعتلي الكود$/);
  await expect(send).toBeDisabled();
  await page.getByLabel("البريد الإلكتروني").fill("dalia@");
  await expect(send).toBeDisabled(); // إيميل ناقص مايعدّيش
  await page.getByLabel("البريد الإلكتروني").fill("dalia@example.com");
  await expect(send).toBeEnabled();
});

test("زرار الدخول بكلمة السر مقفول لحد ما الاتنين يتكتبوا", async ({ page }) => {
  await open(page);
  await btn(page, /^عندي كلمة سر$/).click();
  const send = btn(page, /^دخول$/);
  await expect(send).toBeDisabled();
  await page.getByLabel("البريد الإلكتروني").fill("dalia@example.com");
  await expect(send).toBeDisabled(); // البريد الإلكتروني لوحده مايكفيش
  await page.getByLabel("كلمة السر", { exact: true }).fill("كلمة-سر");
  await expect(send).toBeEnabled();
});

test("الحساب الجديد بياخد اسم، وكلمة السر أقل من ٨ حروف مش مقبولة", async ({ page }) => {
  await open(page);
  await btn(page, /^حساب جديد بكلمة سر$/).click();
  await expect(page.getByRole("heading", { name: /^حساب جديد بكلمة سرّ$/ })).toBeVisible();
  const name = page.getByLabel("الاسم");
  await expect(name).toBeVisible(); // الاسم كان مفقود تمامًا قبل كده
  const send = btn(page, /ابعتلي كود التأكيد/);
  await name.fill("داليا");
  await page.getByLabel("البريد الإلكتروني").fill("dalia@example.com");
  await page.getByLabel("كلمة السر", { exact: true }).fill("1234567");
  await expect(send).toBeDisabled(); // ٧ حروف
  await page.getByLabel("كلمة السر", { exact: true }).fill("12345678");
  await expect(send).toBeDisabled(); // ولسه ناقص تاريخ الميلاد (التطبيق ١٨+)
  await page.getByLabel("تاريخ الميلاد").fill(adultDate());
  await expect(send).toBeEnabled();
});

/**
 * تاريخ ميلاد بعمر محدد، **بهامش يومين** بعيد عن حدود اليوم.
 * الحساب على الحدّ بالظبط بيخلّي الاختبار يسقط عند منتصف الليل (فرق المنطقة
 * الزمنية بين المتصفح والسيرفر) — نفس العلّة اللي سقطت في `adultOnly.test.ts`.
 */
function dobFor(years: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() - 2);
  return d.toISOString().slice(0, 10);
}
const adultDate = () => dobFor(30);

test("رع شات ١٨+: تاريخ الميلاد مطلوب، والأقل من ١٨ مابيقدرش يكمّل", async ({ page }) => {
  await open(page);
  await btn(page, /^حساب جديد بكلمة سر$/).click();
  const send = btn(page, /ابعتلي كود التأكيد/);
  await page.getByLabel("الاسم").fill("داليا");
  await page.getByLabel("البريد الإلكتروني").fill("dalia@example.com");
  await page.getByLabel("كلمة السر", { exact: true }).fill("كلمة-سر-كفاية");

  // الخانة موجودة ومكتوب تحتها إن التطبيق للبالغين
  const dob = page.getByLabel("تاريخ الميلاد");
  await expect(dob).toBeVisible();
  await expect(page.getByText(/رع شات للبالغين/)).toBeVisible();
  await expect(send).toBeDisabled();

  // أقل من ١٨ = الزرار مقفول ورسالة واضحة
  await dob.fill(dobFor(15));
  await expect(send).toBeDisabled();
  await expect(page.getByText(/١٨ سنة أو أكثر/)).toBeVisible();

  // ١٨ (بهامش يومين) = مفتوح
  await dob.fill(dobFor(18));
  await expect(send).toBeEnabled();
});

test("إظهار/إخفاء كلمة السر", async ({ page }) => {
  await open(page);
  await btn(page, /^عندي كلمة سر$/).click();
  const pass = page.getByLabel("كلمة السر", { exact: true });
  await pass.fill("كلمة-سر");
  await expect(pass).toHaveAttribute("type", "password");
  await btn(page, /إظهار كلمة السر/).click();
  await expect(pass).toHaveAttribute("type", "text");
  await btn(page, /إخفاء كلمة السر/).click();
  await expect(pass).toHaveAttribute("type", "password");
});

test("نسيت كلمة السر: إيميل → كود + كلمة سر جديدة", async ({ page }) => {
  await open(page);
  await btn(page, /^عندي كلمة سر$/).click();
  await btn(page, /^نسيت كلمة السر؟$/).click();
  await expect(page.getByRole("heading", { name: /^نسيت كلمة السر$/ })).toBeVisible();
  await page.getByLabel("البريد الإلكتروني").fill("dalia@example.com");
  await btn(page, /^ابعتلي الكود$/).click();
  // خطوة الكود: ٦ خانات + كلمة السر الجديدة، والتأكيد مش تلقائي عشان الكلمة لازم تتكتب
  await expect(page.getByLabel(/^خانة ١$/)).toBeVisible();
  const newPass = page.getByLabel("كلمة السر الجديدة", { exact: true });
  await expect(newPass).toBeVisible();
  const set = btn(page, /أنشئ كلمة السرّ الجديدة/);
  await expect(set).toBeDisabled();
  for (let i = 1; i <= 6; i++) await page.getByLabel(new RegExp(`^خانة ${"١٢٣٤٥٦"[i - 1]}$`)).fill(String(i));
  await expect(set).toBeDisabled(); // الكود كامل بس كلمة السر لسه فاضية
  await newPass.fill("كلمة-سر-جديدة");
  await expect(set).toBeEnabled();
});

test("التنقّل بين المسارات التلاتة والرجوع للافتراضي", async ({ page }) => {
  await open(page);
  await btn(page, /^حساب جديد بكلمة سر$/).click();
  await btn(page, /^عندي كلمة سر$/).click();
  await expect(page.getByRole("heading", { name: /^الدخول بكلمة السرّ$/ })).toBeVisible();
  // والرجوع للمسار الافتراضي من زرار واضح مش لينك رمادي
  await btn(page, /^الدخول بكود على البريد$/).click();
  await expect(page.getByRole("heading", { name: /^الدخول أو إنشاء حساب$/ })).toBeVisible();
  await expect(btn(page, /^الهاتف$/)).toBeVisible(); // دخول الرقم لسه هنا
  await expect(btn(page, /^البريد الإلكتروني$/)).toBeVisible();
});
