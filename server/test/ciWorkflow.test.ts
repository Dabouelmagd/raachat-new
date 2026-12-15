/**
 * حوارس على **وظيفة وضع الـ API في الـ CI**.
 *
 * ليه اختبار على ملف الـ CI: العطلان اللي الوظيفة دي بتحميهم (نص الرسالة اللي
 * بيضيع بلا أي رسالة خطأ · والجروب العام اللي يبان فاضي بعد الانضمام) **مستحيل
 * يتكشفوا** في وظيفة الواجهة العادية، لأنها بتشتغل على بناء الديمو اللي مابيعملش
 * ولا نداء شبكة. فلو الوظيفة دي اتشالت أو اتسمّى سكربتها غلط، الطقم كله يفضل
 * أخضر والعطلان يرجعوا من غير ما حد ياخد باله.
 *
 * والدرس اللي خلّى ده ضروري: السكربتين كانوا **مكسّرين من ١٣ أكتوبر لـ ١٥** —
 * حارس الـ ١٨+ خلّى إنشاء الحساب يطلب `birthDate`، فتسجيل الدخول جوّه السكربت
 * بيفشل. محدش خد باله لأنهم مكانوش بيتشغّلوا. **الحارس اللي مابيتشغّلش بيبوظ في
 * سكوت** — فالحارس الحقيقي هو إنه يبقى في الـ CI، والاختبار ده بيثبّت ده.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ci = fs.readFileSync(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");
/** سطور الأوامر بس — التعليقات بتذكر أسماء السكربتين فبتخدع أي فحص نصّي */
const code = ci.split("\n").filter((l) => !l.trim().startsWith("#")).join("\n");

/** كتلة وظيفة واحدة بحدودها (من عنوانها لعنوان اللي بعدها) — مش نافذة بايتات */
function job(name: string) {
  const start = code.search(new RegExp(`^ {2}${name}:`, "m"));
  if (start < 0) return "";
  const rest = code.slice(start + 1);
  const next = rest.search(/^ {2}[a-z][\w-]*:$/m);
  return next < 0 ? rest : rest.slice(0, next);
}

describe("وظيفة وضع الـ API في الـ CI", () => {
  it("الوظيفة موجودة ومعاها postgres", () => {
    expect(code, "وظيفة api-mode اتشالت من الـ CI").toMatch(/^ {2}api-mode:/m);
    const block = job("api-mode");
    expect(block, "محتاجة postgres حقيقي — السكربتين بيعملوا قاعدة ويمسحوها")
      .toMatch(/image: postgres:/);
  });

  it("بتشغّل السكربتين الاتنين فعلًا", () => {
    for (const s of ["send-failure.ts", "join-history.ts"]) {
      expect(code, `${s} مش بيتشغّل في الـ CI`).toContain(`test/manual/${s}`);
    }
  });

  it("وبتبني الواجهة في **وضع الـ API** مش بناء الديمو", () => {
    // من غير VITE_API_URL البناء بيبقى ديمو مابيعملش نداء شبكة — والسكربتان
    // يعدّيان على لا شيء: أخضر بلا معنى.
    // والعدّ **جوه كتلة الوظيفة** مش في الملف كله: وظيفة الواجهة بقى فيها
    // VITE_API_URL كمان (بناء اللوحة بوضع الـ API)، فالعدّ على الملف كله كان
    // بيخلّي الفحص يعدّي حتى لو بناءات api-mode اتشالوا.
    expect((job("api-mode").match(/VITE_API_URL=/g) ?? []).length, "بناء وضع الـ API ناقص")
      .toBeGreaterThanOrEqual(2);
  });

  it("والسكربتان بيحكمان بكود خروج — مش بطباعة للمراجعة البشرية", () => {
    for (const s of ["send-failure.ts", "join-history.ts"]) {
      const src = fs.readFileSync(path.join(ROOT, "server/test/manual", s), "utf8");
      // لازم يخرج بكود غير صفر على الفشل، وإلا الـ CI أخضر على أي عطل.
      // الشكل بيختلف بين السكربتين (`bad ? 2 : 0` و`ok ? 0 : 2`) فالفحص على
      // وجود الـ ٢ جوه نداء الخروج، و`\b` بيمنع مطابقة `has2` وما شابه.
      expect(src, `${s} بيخرج صفر دايمًا — الـ CI مش هيشوف الفشل`)
        .toMatch(/process\.exit\([^)]*\b2\b/);
    }
  });

  it("وتسجيل الدخول فيهما بيبعت birthDate (وإلا بيفشلان على حارس الـ ١٨+)", () => {
    for (const s of ["send-failure.ts", "join-history.ts"]) {
      const src = fs.readFileSync(path.join(ROOT, "server/test/manual", s), "utf8");
      expect(src, `${s} مش بيبعت birthDate — إنشاء الحساب هيترفض`).toMatch(/birthDate:/);
    }
  });
});

/**
 * ونفس الدرس على اختبارات اللوحة: الاتنين بيتخطّوا لوحدهم لو ناتج البناء مش
 * موجود (`test.skip`)، فلو الـ CI مابناهوش، الاختبار يبقى موجود في الريبو
 * ومابيشتغلش — وهو بالظبط «الحارس اللي مابيتشغّلش بيبوظ في سكوت».
 */
describe("اختبارات لوحة الإدارة في الـ CI", () => {
  const web = job("web");

  it("بتبني اللوحة مرتين: ديمو + وضع الـ API", () => {
    expect(web, "بناء الديمو بتاع اللوحة اتشال — admin.spec.ts هيتخطّى").toMatch(/working-directory: admin/);
    expect(web, "بناء اللوحة بوضع الـ API اتشال — admin-retry.spec.ts هيتخطّى في سكوت")
      .toMatch(/VITE_API_URL=http:\/\/127\.0\.0\.1:4121\/api[\s\S]*--outDir dist-api/);
  });

  it("والمنفذ في البناء هو نفسه اللي الاختبار بيسمع عليه", () => {
    // لو اتفرقوا: البناء بيشاور على منفذ محدش سامع عليه، فالطلب بيفشل بخطأ
    // شبكة **لأي سبب** — والاختبار يبقى أخضر على كود مكسور.
    const spec = fs.readFileSync(path.join(ROOT, "test/ui/admin-retry.spec.ts"), "utf8");
    const port = /const PORT = (\d+)/.exec(spec)?.[1];
    expect(port, "مش لاقي المنفذ في الاختبار").toBeTruthy();
    expect(web, `البناء مش على المنفذ ${port}`).toContain(`127.0.0.1:${port}/api`);
  });

  /**
   * 🔴 إعادة التحميل لازم تفضل **على عنوان جديد**: `index.html` بيتقدّم بلا
   * `Cache-Control`، فـ`location.reload()` بيرجّع نفس النسخة القديمة من الكاش
   * وحارس اللفّة يسكت للأبد. والفحص ده في متصفح حقيقي — حارس نصّي بيلاقي
   * `reloadNow` موجودة ويعدّي، والمكسور هو العنوان اللي الصفحة بتروح له.
   */
  it("واختبار التحديث بيفحص إن إعادة التحميل بتجيب الجديد فعلًا", () => {
    const spec = fs.readFileSync(path.join(ROOT, "test/ui/admin-update.spec.ts"), "utf8");
    expect(spec, "مفيش فحص على العنوان الجديد بعد التحديث").toMatch(/waitForURL\(\/\[\?&\]v=/);
    expect(spec, "مفيش فحص إن قيمة v مش حدث الضغطة").toContain("object");
  });

  it("والاختبارات موجودة فعلًا", () => {
    for (const s of ["admin-retry.spec.ts", "admin-update.spec.ts", "admin-ads.spec.ts"]) {
      expect(fs.existsSync(path.join(ROOT, "test/ui", s)), `${s} مش موجود`).toBe(true);
    }
  });

  /**
   * اختبار نموذج الإعلانات بيحكم على **ظهور** زرار الرفع للمستخدم — وده
   * اللي الحارس النصّي مابيشوفهوش: الزرار كان موجودًا في الكود ومخفيًا على
   * الشاشة. فلو الفحوص دي اتشالت منه، نرجع لنفس العمى اللي سبّب البلاغ.
   */
  it("واختبار نموذج الإعلانات بيفحص الرفع والرجوع فعلًا", () => {
    const spec = fs.readFileSync(path.join(ROOT, "test/ui/admin-ads.spec.ts"), "utf8");
    expect(spec, "مفيش فحص على ظهور زرار الرفع").toContain("ارفعي صورة");
    expect(spec, "مفيش فحص على سهم الرجوع").toContain("رجوع للإعلانات");
    expect(spec, "مفيش فحص إن الرجوع مابيضيّعش المسوّدة").toMatch(/toHaveValue\("شركة النور"\)/);
    // 🔴 والبيع بالشهر: الفحص إن مفيش خانة تاريخ نهاية حرّة لازم يفضل. حارس
    // نصّي بيلاقي `endOfMonths` في الملف ويعدّي، واللي بيكسر البيع هو إن
    // الخانة الحرّة لسه على الشاشة — فالمتصفح هو الوحيد اللي بيشوف ده.
    expect(spec, "مفيش فحص إن مفيش خانة تاريخ نهاية حرّة").toMatch(/input\[type="date"\][\s\S]*?toHaveCount\(1\)/);
    expect(spec, "مفيش فحص على اختيار عدد الشهور").toContain("عدد الشهور");
  });
});

/**
 * 🔴 **حالات الرسالة لازم تتجرّب في وضع الـ API** — الاختبار اللي مابيتشغّلش
 * بيبوظ في سكوت، وده بالظبط اللي حصل: الأعمدة كانت متفحوصة والعلامة اللي
 * المستخدم بيشوفها مكانتش بتتحرّك لأن مفيش حاجة بتجرّب الطريق كله.
 */
describe("حالات الرسالة في الـ CI", () => {
  it("السكربت بيتشغّل ومعاه بناء بوضع الـ API", () => {
    const fs = require("node:fs") as typeof import("node:fs");
    const path = require("node:path") as typeof import("node:path");
    const yml = fs.readFileSync(path.resolve(import.meta.dirname, "../../.github/workflows/ci.yml"), "utf8");
    const job = yml.slice(yml.indexOf("api-mode:"), yml.indexOf("\n  admin:"));
    expect(job, "سكربت حالات الرسالة مش في الـ CI").toContain("test/manual/message-states.ts");
    // المنفذ لازم يطابق اللي السكربت سامع عليه، وإلا الواجهة بتبني على عنوان
    // تاني والسكربت يعدّي على لا شيء
    const script = fs.readFileSync(path.resolve(import.meta.dirname, "manual/message-states.ts"), "utf8");
    const port = /const API = (\d+)/.exec(script)![1]!;
    expect(job, `البناء مش على نفس منفذ السكربت (${port})`).toContain(`VITE_API_URL=http://localhost:${port}`);
    // وبيحكم بكود خروج — مش بيطبع للمراجعة البشرية (درس send-failure.ts)
    expect(script).toContain("process.exit(2)");
  });
});

/**
 * الموقع التعريفي في الـCI.
 *
 * 🔴 الفحص ده بيمسك حالة **شكلها سليم على الديسكتوب**: الملف من غير doctype
 * أو meta viewport بيتعرض عادي على شاشة كبيرة، وعلى الموبايل بس بيشتغل
 * quirks بنافذة ٩٨٠px ويموت التخطيط الريسبونسف كله. فلو الخطوة اتشالت،
 * الارتداد بيعدّي من عين أي حد بيراجع على لابتوب.
 */
describe("الموقع التعريفي في الـCI", () => {
  const wf = fs.readFileSync(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");

  it("الفحص بيتشغّل على الملف اللي نجنكس بيقدّمه", () => {
    expect(wf).toMatch(/node site-check\.mjs .*site\/index\.html/);
  });

  it("ملف الفحص موجود، وفحوصه الحاسمة جوّاه", () => {
    const src = fs.readFileSync(path.join(ROOT, "test/site-check.mjs"), "utf8");
    // الاتنين دول هما سبب وجوده — الباقي تفاصيل
    expect(src).toContain("compatMode");
    expect(src).toContain("layoutWidth");
    expect(src).toMatch(/process\.exit\(2\)/);
  });

  it("الموقع موجود فعلًا وقائم بذاته", () => {
    const html = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toMatch(/<meta name="viewport"[^>]*width=device-width/);
  });
});

/**
 * حارس قاموس الصيني والفرنسي في الـCI.
 *
 * 🔴 السبب (٣ ديسمبر ٢٠٢٦، بلاغ داليا «الترجمة الصيني غير مكتملة والفرنسية»):
 * `translateEn` في `src/i18n/index.ts` بتدوّر على النصّ الإنجليزي في `dict.ts`،
 * ولو ملقتهوش **بترجّع الإنجليزي زي ما هو** — فالمستخدم الصيني أو الفرنسي بيشوف
 * إنجليزي **بلا أي خطأ ولا تحذير**. والقياس الأول طلّع **٤٨٧ من ٨٨٣** نصًّا بلا
 * ترجمة (٥٥٪ من التطبيق)، وده كان بيكبر مع كل شاشة جديدة.
 *
 * فالحارس `scripts/check-i18n.mjs` بيستخرج كل نصّ بيوصل لـ`t()`/`tr()` ويفشل على
 * أي واحد بلا مدخل ولا سبب مكتوب في `SKIP`. والاختبار ده بيثبّت إنه **بيتشغّل** —
 * حارس مش بيتشغّل بيبوظ في سكوت.
 *
 * ⚠️ وبيتشغّل في وظيفة **الواجهة** عن قصد: بيستورد `typescript` من الجذر (٥.x)،
 * و`server/` عنده ٧ اللي الـAPI بتاعته في `typescript/unstable/*`.
 */
describe("حارس الترجمة في الـCI", () => {
  it("الخطوة موجودة في وظيفة الواجهة (جنب فحص قاموس العبارات)", () => {
    expect(code).toMatch(/node scripts\/check-i18n\.mjs/);
    // لازم في نفس الوظيفة اللي بتعمل `npm ci` على الجذر، وإلا `typescript` مش
    // موجود — والقرب من `check-phrases.mjs` هو اللي بيثبّت ده (نفس الخطوات).
    const a = code.indexOf("check-phrases.mjs");
    const b = code.indexOf("check-i18n.mjs");
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(-1);
    expect(Math.abs(b - a)).toBeLessThan(400);
  });

  it("ملف الحارس موجود، وفحوصه الحاسمة جوّاه", () => {
    const src = fs.readFileSync(path.join(ROOT, "scripts/check-i18n.mjs"), "utf8");
    const body = src.replace(/\/\*[^]*?\*\//g, "").replace(/(?<!:)\/\/[^\n]*/g, "");
    // الأسماء بتتجمع من الكود مش مكتوبة بالإيد — `tx` و`tt` موجودين فعلًا في src/
    expect(body).toContain("useT");
    // الاستخراج بالمحلّل مش بـregex
    expect(body).toContain("createSourceFile");
    // القوالب ${...} لازم تتعامل زي ما translateEn بتعمل
    expect(body).toContain("${");
    expect(body).toMatch(/process\.exit\(1\)/);
  });

  it("🔴 كل اسم بيتسمّى بيه useT() في src/ معروف للحارس", () => {
    // لو ظهر اسم جديد (زي `tx` اللي سقّط ٢٠ نصًّا في أول نسخة)، الحارس بياخده
    // لوحده لأنه بيقرا `= useT()` — والاختبار ده بيثبّت إن الطريقة دي لسه
    // بتلاقي أكتر من اسم فعلًا، يعني الجمع شغّال مش صدفة.
    const names = new Set<string>();
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) {
          for (const m of fs.readFileSync(p, "utf8").matchAll(/(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*useT\(\)/g)) names.add(m[1]);
        }
      }
    };
    walk(path.join(ROOT, "src"));
    expect(names.size).toBeGreaterThan(1);
    expect(names.has("t")).toBe(true);
  });

  /**
   * 🔴 حارس التضارب: نصّ إنجليزي واحد لمعنيين عربيين.
   *
   * القاموس مفتاحه الإنجليزي، فالحالة دي بتدّي **ترجمة واحدة للاتنين** وواحد
   * منهم بيطلع غلط في الصيني والفرنسي **بلا أي خطأ** — نفس درس `Bonjour` في
   * `check-phrases.mjs` من الناحية التانية.
   *
   * القياس الأول (٣ ديسمبر ٢٠٢٦) طلّع ٢٨ حالة: ٢٣ فرق «ال» التعريف أو صياغة
   * (بلا أثر) و٥ معانٍ مختلفة فعلًا. وتفريق المعنيين بيتطلّب **تغيير نصّ
   * إنجليزي يراه العميل** = قرار داليا، فالقايمة بتجمّد المعروف وأي حالة
   * **جديدة** بتفشّل الفحص.
   *
   * والاختبار ده على **وجود الحارس نفسه** — لو اتشال، أي شاشة جديدة تقدر
   * تزوّد ترجمة غلط ومفيش حاجة تقول كده.
   */
  it("🔴 حارس «نصّ إنجليزي واحد لمعنيين» موجود ومعاه قايمة المعروف", () => {
    const src = fs.readFileSync(path.join(ROOT, "scripts/check-i18n.mjs"), "utf8");
    const body = src.replace(/\/\*[^]*?\*\//g, "").replace(/(?<!:)\/\/[^\n]*/g, "");
    expect(body).toContain("SAME_MEANING");
    // الحكم على **عدد** الصياغات العربية لنفس المفتاح، مش على وجود الاسم
    expect(body).toMatch(/arabic\.size\s*<\s*2/);
    // ومدخل بقى بلا تضارب لازم يسقّط الفحص (سطر ميت بيضلّل اللي بيقراه)
    expect(body).toContain("deadSame");
    // والمستنيين قرار داليا متعلّمين بعلامة فارقة في القايمة
    expect(src).toContain("⏸️");
  });
});

/**
 * نسخة أوبونتو على الـrunner — **مثبّتة مش `ubuntu-latest`**.
 *
 * 🔴 السبب (٢٦ أكتوبر ٢٠٢٦، عطل حقيقي): جيتهاب حوّلت `ubuntu-latest` لأوبونتو
 * ٢٦ (الإشعار في التشغيلات بيقول «beginning October 19, 2026»)، والتحويل
 * تدريجي — فنشرة ٢٢ أكتوبر كانت **خضرا** و٢٦ أكتوبر **حمرا بلا أي تغيير
 * متعلّق**. وPlaywright 1.56.0 بيحوّل أوبونتو ٢٦ لـ`ubuntu26.04-x64`
 * (`hostPlatform.js`: الشرط `major < 26` بيسقط)، والمفتاح ده **مش موجود في
 * ولا جدول**: مش في `nativeDeps` (فـ`--with-deps` بيحذّر ويتخطّى تثبيت
 * المكتبات **في سكوت**) ومش في جداول تنزيل المتصفحات — فتنزيل كروميوم بيفشل
 * والخطوة بتخرج بـ١.
 *
 * ⚠️ والعطل كان **مضلّلًا**: الوظيفتين الساقطتين هما اللي بيبنوا الواجهة،
 * فبيبان كأن تعديل الواجهة الأخير هو السبب. الدليل القاطع إن كل خطوات البناء
 * وفحص الأنواع قبلها **عدّت**، والساقط هو تنزيل المتصفح وحده.
 *
 * فأي `ubuntu-latest` في أي وظيفة = نفس العطل تاني مع تحويل جيتهاب الجايّ،
 * واللي بياخد باله مستخدم بلاغ مش فحص.
 */
describe("نسخة الـrunner مثبّتة", () => {
  // 🔴 القايمة بتتقرا من المجلد مش مكتوبة بالإيد: أي وظيفة جديدة تتضاف كانت
  // **بتخرج من الحارس في سكوت** وترجع لـ`ubuntu-latest` بلا ما حد ياخد باله
  // (نفس فخّ «الثابت اللي محدش بينادیه»). والعدّ تحتها عشان قايمة فاضية
  // مابتخليش الفحصين يعدّوا بلا معنى.
  const files = fs
    .readdirSync(path.join(ROOT, ".github/workflows"))
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));

  it("🔴 الحارس بيلفّ على ملفات الوظائف فعلًا", () => {
    expect(files.length, "مفيش ولا ملف وظيفة اتقرا").toBeGreaterThanOrEqual(2);
  });

  it("🔴 مفيش ولا وظيفة على `ubuntu-latest`", () => {
    for (const f of files) {
      const wf = fs.readFileSync(path.join(ROOT, ".github/workflows", f), "utf8");
      expect(wf, `${f}: الـrunner لازم يكون نسخة مثبّتة`).not.toMatch(/runs-on:\s*ubuntu-latest/);
    }
  });

  /**
   * والنسخة المثبّتة لازم تكون واحدة Playwright **بيعرفها** — وإلا التثبيت
   * بيبقى شكليًا ونفس العطل يرجع على رقم تاني.
   */
  it("🔴 النسخة المثبّتة من اللي Playwright بيدعمها", () => {
    const known = ["ubuntu-22.04", "ubuntu-24.04"];
    for (const f of files) {
      const wf = fs.readFileSync(path.join(ROOT, ".github/workflows", f), "utf8");
      const used = [...wf.matchAll(/runs-on:\s*(\S+)/g)].map((m) => m[1]);
      expect(used.length, `${f}: مفيش ولا runs-on اتقرا — الفحص بلا معنى`).toBeGreaterThan(0);
      for (const r of used) expect(known, `${f}: runner مش مدعّم: ${r}`).toContain(r);
    }
  });
});

/**
 * 🔴 حارس على **نسخة كل action في الوظائف** — عطل Node 20 المؤجَّل.
 *
 * جيتهاب كانت بتطبع في كل تشغيلة: «Node.js 20 is deprecated. The following
 * actions target Node.js 20 but are being forced to run on Node.js 24:
 * actions/checkout@v4, actions/setup-node@v4». يعني شغّال النهاردة **بالعافية**:
 * الـaction بيعلن `node20` في `action.yml` بتاعه، وجيتهاب بتشغّله على Node 24
 * غصب — و**Node 20 اتشال فعلًا من الـrunners في ٢٣ سبتمبر ٢٠٢٦** ومعاه مفتاح
 * التراجع `ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION`. فاللي فاضل هو الإجبار ده
 * وحده، وأول ما يتشال الوظائف تبقى **حمرا بلا أي تغيير من عندنا** — نفس بصمة
 * تحويل `ubuntu-latest` في ٢٦ أكتوبر بالظبط (نشرة خضرا ونشرة حمرا والسبب عندهم).
 *
 * ⚠️ ودرس في قراءة التحذير نفسه: **بيسمّي الـactions اللي اشتغلت في التشغيلة
 * دي وحدها، مش اللي في الريبو.** فتحذير `ci.yml` مكانش فيه `setup-java` (مش
 * موجود فيه أصلًا) ولا `upload-artifact` (مشروط بـ`if: failure()` فما اشتغلش)
 * — والاتنين `node20` كمان. فالتصليح على اللي التحذير سمّاه وحده كان هيسيب
 * التحذير يرجع أول ما وظيفة الأندرويد تشتغل: **نصّ تصليح بيتقرا تصليحًا كاملًا.**
 */
describe("نسخ الـactions على Node 24", () => {
  const dir = path.join(ROOT, ".github/workflows");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));

  /**
   * أقل major بيعلن `node24` في `runs.using`. **متقاس من `action.yml` بتاع كل
   * major نفسه في ١٥ ديسمبر ٢٠٢٦**، مش رقمًا مفترضًا:
   *   checkout    v4=node20 · v5=node24
   *   setup-node  v4=node20 · v5=node24
   *   setup-java  v4=node20 · v5=node24
   *   upload-artifact v4=node20 · **v5=node20** · v6=node24
   * والمدخلات اللي الوظائف بتمرّرها (`node-version`/`cache`/
   * `cache-dependency-path`/`distribution`/`java-version`) **كلها موجودة في
   * v5** — فالقفزة مش بتكسر `with:` (اتفحصت واحدة واحدة قبل التعديل).
   */
  const MIN_MAJOR: Record<string, number> = {
    checkout: 5,
    "setup-node": 5,
    "setup-java": 5,
    // ✅ اتضاف في ١٥ ديسمبر ٢٠٢٦ بموافقة داليا بعد قياس الفرق v4↔v6 من
    // المانيفستين نفسيهما: **نفس السبع مدخلات بالظبط** (`name` · `path` ·
    // `if-no-files-found` · `retention-days` · `compression-level` ·
    // `overwrite` · `include-hidden-files`) و**نفس التلات مخرجات**
    // (`artifact-id` · `artifact-url` · `artifact-digest`)، والفرق الوحيد في
    // `action.yml` هو `using: node20` ← `node24`. و**٦ مش ٥** لأن v5 لسه
    // node20. وشرط v6 الوحيد Actions Runner ‏2.327.1+ وهو موجَّه لأصحاب
    // الرنرات الخاصة — إحنا على `ubuntu-24.04` المثبّت فمتحقِّق أصلًا.
    "upload-artifact": 6,
  };

  /**
   * قايمة الاستثناء: action بـmajor على Node 20 **بقرار موثَّق**. فاضية
   * النهاردة — وده المقصود: مفيش استثناء مفتوح. ومدخل جديد فيها لازم يتكتب
   * معاه سببه، والفحص تحت بيرفضه لو بقى ميتًا.
   */
  const KNOWN_NODE20: string[] = [];

  /** كل `uses: actions/<اسم>@v<رقم>` في كل الوظائف، بعد شيل التعليقات */
  const pins = files.flatMap((f) => {
    const wf = fs
      .readFileSync(path.join(dir, f), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("#"))
      .join("\n");
    return [...wf.matchAll(/uses:\s*actions\/([\w-]+)@v(\d+)/g)].map((m) => ({
      file: f,
      name: m[1],
      major: Number(m[2]),
    }));
  });

  it("🔴 الحارس لقى وظائف و`uses:` فعلًا (وإلا بيعدّي بلا معنى)", () => {
    expect(files.length, "مفيش ولا ملف وظيفة اتقرا").toBeGreaterThanOrEqual(2);
    expect(pins.length, "مفيش ولا `uses: actions/...` اتقرا").toBeGreaterThan(0);
  });

  it("🔴 مفيش action على major بيعلن Node 20", () => {
    for (const p of pins) {
      const min = MIN_MAJOR[p.name];
      if (min === undefined) continue;
      expect(
        p.major,
        `${p.file}: actions/${p.name}@v${p.major} لسه على Node 20 — لازم v${min} أو أحدث`,
      ).toBeGreaterThanOrEqual(min);
    }
  });

  /** والاستثناء مايتوسّعش: أي action جديد لازم يتصنّف بقرار، مش يعدّي في سكوت. */
  it("🔴 كل action مستخدَم إما مفحوص أو مستثنى بسببه", () => {
    const classified = [...Object.keys(MIN_MAJOR), ...KNOWN_NODE20];
    for (const p of pins) {
      expect(
        classified,
        `${p.file}: actions/${p.name} مش في MIN_MAJOR ولا في KNOWN_NODE20 — صنّفه`,
      ).toContain(p.name);
    }
  });

  /**
   * ومدخل استثناء محدش بيستخدمه **بيسقّط الفحص**: سطر ميت بيدّي انطباع إن فيه
   * قرار مفتوح وهو مقفول من زمان (نفس منطق `deadSkip` في `check-i18n`).
   */
  it("🔴 مفيش مدخل ميت في قايمة الاستثناء", () => {
    for (const name of KNOWN_NODE20) {
      expect(
        pins.map((p) => p.name),
        `actions/${name} مستثنى وهو مش مستخدَم في أي وظيفة — شيله من القايمة`,
      ).toContain(name);
    }
  });
});
