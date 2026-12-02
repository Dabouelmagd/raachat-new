/**
 * حوارس على **شاشة الدخول وتخزين الجلسة** في الواجهة (٢ ديسمبر ٢٠٢٦).
 *
 * ليه حوارس نصّية هنا ومش اختبار وحدة: `src/api/client.ts` بيقرا `import.meta.env`
 * فمحتاج بيئة Vite، واختبارات السيرفر **مامنفعش تستورد من `src/`** أصلًا — الملف
 * برّه `rootDir` بتاع `server/tsconfig.json` فـ`tsc --noEmit` بيرفضه بـTS6059،
 * و`@ts-expect-error` فوقه بتبقى TS2578 (درس ٢ ديسمبر في جهات الاتصال). والحكم
 * على **السلوك** مكانه المتصفح (`test/ui/auth.spec.ts`).
 *
 * واللي محروس هنا بالتحديد هو **الترتيب** — حاجات لو اتقلبت التطبيق يفضل شغّال
 * ويبان سليم، والعطل يبقى صامت تمامًا.
 *
 * 🔴 والحكم بعد شيل التعليقات: التعليقات بتشرح العطل فبتذكر النصّ اللي بنمنعه
 * بالضرورة (درس `Capacitor.Plugins` و`threadNameClass`).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
/** بيشيل تعليقات السطر والبلوك — ومابيكسرش الروابط (`https://`) */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(?<!:)\/\/.*$/gm, "");

const CLIENT = code(read("src/api/client.ts"));
const SCREEN = code(read("src/screens/AuthScreen.tsx"));

describe("تخزين الجلسة و«تذكّرني»", () => {
  it("«تذكّرني» بينقل الجلسة الحالية للمخزن الصح فورًا", () => {
    const fn = CLIENT.slice(CLIENT.indexOf("export function setRemember"));
    const body = fn.slice(0, fn.indexOf("\n}") + 2);
    expect(body, "من غير النقل ده، اللي يقفل «تذكّرني» بعد ما يدخل تفضل جلسته في localStorage — الخانة بتقول حاجة والتطبيق بيعمل عكسها في سكوت")
      .toMatch(/if \(session\) setSession\(session\)/);
  });

  it("setSession بيفضّي المخزنين قبل ما يكتب — فمفيش نسختين", () => {
    const fn = CLIENT.slice(CLIENT.indexOf("export function setSession"));
    const body = fn.slice(0, fn.indexOf("\n}") + 2);
    const clearLocal = body.indexOf("localStorage.removeItem(KEY)");
    const clearSess = body.indexOf("sessionStorage.removeItem(KEY)");
    const write = body.indexOf("setItem(KEY");
    expect(clearLocal, "لازم يمسح localStorage").toBeGreaterThan(-1);
    expect(clearSess, "لازم يمسح sessionStorage").toBeGreaterThan(-1);
    expect(write, "لازم يكتب الجلسة").toBeGreaterThan(-1);
    expect(Math.max(clearLocal, clearSess), "التفضية لازم تسبق الكتابة، وإلا نسخة قديمة بتفضل في المخزن التاني")
      .toBeLessThan(write);
  });

  it("القراءة وقت الإقلاع من المخزنين — مش localStorage وحده", () => {
    expect(CLIENT, "اللي اختار «متفكرنيش» جلسته في sessionStorage، فقراءة localStorage وحدها بتخرّجه كل مرة")
      .toMatch(/localStorage\.getItem\(KEY\)\s*\?\?\s*sessionStorage\.getItem\(KEY\)/);
  });
});

describe("شاشة الدخول", () => {
  it("التفضيل بيتظبط قبل أي نداء بيعمل جلسة", () => {
    // الكود بيعمل الجلسة جوه loginWithPassword / verifyOtp / registerWithPassword،
    // و`setSession` بيكتب في المخزن اللي التفضيل بيقوله **وقت النداء**.
    for (const fn of ["submitForm", "useCode"] as const) {
      const at = SCREEN.indexOf(`const ${fn} = async`);
      expect(at, `${fn} لازم تكون موجودة`).toBeGreaterThan(-1);
      const body = SCREEN.slice(at, SCREEN.indexOf("\n  };", at));
      expect(body, `${fn}: لو التفضيل اتظبط بعد الدخول، الجلسة تكون اتكتبت في المكان الغلط خلاص`)
        .toMatch(/applyRemember\(\)/);
    }
  });

  it("الأخطاء بتتترجم بلغة الواجهة مش بتتعرض خام", () => {
    expect(SCREEN, "رسائل السيرفر كلها عربي — الشاشة الإنجليزية كانت بتعرضها زي ما هي")
      .toMatch(/authErrorText\(/);
    const at = SCREEN.indexOf("const fail = ");
    const body = SCREEN.slice(at, SCREEN.indexOf("\n  };", at));
    expect(body).toMatch(/authErrorText\(\(e as \{ code\?: string \}\)\.code\)/);
  });

  it("فيه إرشاد لكل خطوة بـrole=status", () => {
    expect(SCREEN, "بطلب داليا: كل خطوة تقول إزاي تتعمل").toMatch(/const hint: AuthErrorText =/);
    expect(SCREEN).toMatch(/role="status"[\s\S]{0,200}t\(hint\[0\], hint\[1\]\)/);
  });

  it("المسار الافتراضي هو الكود مش كلمة السر", () => {
    expect(SCREEN, "التسجيل بكلمة سر بيطلب ٥ حاجات، والدخول بيها بيفشل لأي حساب مالوش كلمة سر")
      .toMatch(/useState<Mode>\("otp"\)/);
  });

  it("فشل كلمة السر بيعرض طريق الكود — الرد موحَّد فمستحيل نفرّق", () => {
    expect(SCREEN).toMatch(/code === "bad_credentials"\) setOfferCode\(true\)/);
    expect(SCREEN).toMatch(/offerCode &&/);
  });

  it("الاسم بيتبعت مع الكود لما الحساب جديد", () => {
    expect(SCREEN, "من غيره السيرفر بيشتقّ الاسم من الإيميل، وده بيبقى اسم العرض لكل الناس")
      .toMatch(/verifyOtp\(codeChannel, target, full, needBirth \? birth : undefined, needBirth \? name\.trim\(\) \|\| undefined : undefined\)/);
  });
});
