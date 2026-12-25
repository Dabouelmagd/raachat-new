import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

/**
 * **كارت طلب الإشعارات مرة واحدة** (٢٥ ديسمبر ٢٠٢٦).
 *
 * 🔴 الكارت ده طبقة `fixed inset-0` على `z-[60]` — **نفس** طبقة
 * `ContactsPrompt` بالظبط. فلو الاتنين ظهروا في نفس اللحظة يبقى كارت فوق كارت،
 * والمستخدم بيدوس على اللي تحت من غير ما يشوفه. فالفحص الحاسم هنا إن
 * **واحد بس** بيبان بعد الدخول.
 *
 * ⚠️ **وبناء الديمو مابيعملش ولا نداء شبكة**، فـ`API_ON` = `false` و
 * `pushSupported()` بترجّع `false` و`pushState` بتفضل `"unsupported"` —
 * يعني الكارت **مستحيل يظهر هنا**، وده بالظبط السلوك المطلوب لمستخدم مايقدرش
 * يستقبل إشعارات أصلًا (ومنهم نسخة المتجر). فظهور الكارت من عدمه هو اللي
 * بيتفحص، مش دورة الإذن نفسها.
 *
 * 🔴 **وكل `toBeHidden` بنصّ عربي لازم يتأكد إن النصّ موجود في البناء أصلًا** —
 * درس ٢ ديسمبر: `contacts.spec.ts` كان فيه `toBeHidden` على نصّ اتغيّر بعد
 * تحويل الفصحى، فالمحدِّد مابقاش يطابق حاجة والتأكيد بقى بلا معنى وعدّى.
 */

const DIST = path.resolve(import.meta.dirname, "../../dist-single/index.html");

test.describe("كارت طلب الإشعارات", () => {
  test("نصّ الكارت موجود في البناء (وإلا أي toBeHidden تحت بلا معنى)", () => {
    const html = fs.readFileSync(DIST, "utf8");
    expect(html, "«تفعيل الإشعارات» مش في البناء — المحدِّد مابيطابقش حاجة").toContain("تفعيل الإشعارات");
  });

  test("🔴 كارت واحد بس بعد الدخول — مفيش كارتين فوق بعض", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("file://" + DIST);
    await page.getByRole("button", { name: /ادخل بالحساب التجريبي/ }).click();
    await expect(page.getByRole("link", { name: /الخدمات|Services/ })).toBeVisible();

    // دور جهات الاتصال الأول — هو اللي بيظهر على حساب جديد
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(page.getByText(/اعرف مَن من أصدقائك/)).toBeVisible();
    await expect(page.getByRole("button", { name: "تفعيل الإشعارات" })).toBeHidden();

    // وبعد ما يتقفل، مفيش كارت تاني بيطلع في بناء الديمو (الإشعارات غير مدعومة)
    await page.getByRole("button", { name: /ليس الآن/ }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "تفعيل الإشعارات" })).toBeHidden();

    expect(errors).toEqual([]);
  });
});
