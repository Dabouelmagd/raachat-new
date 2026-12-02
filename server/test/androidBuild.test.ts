import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { firstPublicOrigin } from "../src/lib/senders.js";

/**
 * حوارس على بناء الـ APK. السبب إن الأعطال هنا **صامتة**: الـ APK يتبني ويتنزّل
 * ويتثبّت، وبعدين يطلع تطبيق ديمو مابيكلّمش السيرفر — أو مفيش صلاحية جهات اتصال
 * فالميزة اللي عايزين نجرّبها هي بالظبط اللي مش هتشتغل.
 */
const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

describe("بناء الـ APK", () => {
  const wf = () => read(".github/workflows/android.yml");

  /**
   * **أهم حارس.** بناء الواجهة بلا `VITE_API_URL` بيطلّع **بناء الديمو** اللي
   * مابيعملش ولا نداء شبكة — فالـ APK يتثبّت ويفتح ويشتغل بالبيانات التجريبية،
   * ومحدش ياخد باله إن السيرفر مش متصل أصلًا. (نفس درس api-mode في CI.)
   */
  it("بيبني الواجهة بوضع الـ API مش الديمو", () => {
    const s = wf();
    expect(s).toContain("VITE_API_URL");
    expect(s, "لازم يفشل لو العنوان فاضي بدل ما يطلّع بناء ديمو").toContain('test -n "$VITE_API_URL"');
  });

  it("بينسخ الواجهة جوه المشروع وبيتأكد إنها وصلت", () => {
    const s = wf();
    expect(s).toContain("cap sync android");
    expect(s, "فحص إيجابي إن ملفات الواجهة دخلت الـ APK").toContain(
      "android/app/src/main/assets/public/index.html",
    );
  });

  /** `|| true` أو رفع artifact بلا فحص = ملف فاضي بيتنزّل وتتصرف عليه ساعة */
  it("بيفحص الناتج قبل ما يرفعه", () => {
    const s = wf();
    expect(s).toContain("app-debug.apk");
    expect(s, "حجم معقول — أقل من ميجا معناه بناء فاضي").toContain('test "$SIZE" -gt 1000000');
    expect(s, "والواجهة لازم تكون جوه الأرشيف فعلًا").toContain("unzip -l");
    // الحكم على الأوامر بعد شيل التعليقات: تعليق بيشرح **ليه** مفيش `|| true`
    // لازم يذكرها، وهو مش بيخفي أي فشل. نفس درس حارس `Capacitor.Plugins`،
    // اللي سقط على الملفين المتصلّحين لأن تعليقاتهم بتسمّي العطل.
    const commands = s.replace(/^\s*#.*$/gm, "");
    expect(commands, "`|| true` بيبلع الفشل فالوظيفة تخلص خضرا بناتج مكسور").not.toMatch(/\|\|\s*true/);
  });

  it("مابيتشغّلش على كل commit توثيق", () => {
    const s = wf();
    expect(s).toContain("paths:");
    expect(s).toContain("workflow_dispatch");
  });

  /** الـ placeholder في المتجر = اسم حزمة غلط **مابيتغيّرش بعد النشر** */
  it("appId اسم حقيقي مش placeholder", () => {
    const cfg = read("mobile/capacitor.config.ts");
    expect(cfg).not.toContain("YOURCOMPANY");
    expect(cfg).toMatch(/appId:\s*"[a-z][a-z0-9.]*\.[a-z][a-z0-9]*"/);
  });

  /**
   * 🔴 **الـ APK بياخد اسم الحزمة من `build.gradle` مش من `capacitor.config.ts`.**
   *
   * `cap sync` بينسخ بناء الواجهة والإضافات بس — **مابيعيدش تسمية حزمة
   * أندرويد**؛ الاسم بيتحدّد مرة واحدة وقت `cap add android` ويفضل. فحصل
   * فعلًا (اتكشف ١٨ أكتوبر ٢٠٢٦) إن `capacitor.config.ts` اتغيّر لـ
   * `com.datalifeai.raachat` والمشروع كله فاضل على `com.YOURCOMPANY.raachat`
   * — والحارس القديم كان بيقرا الملف اللي اتغيّر بس فعدّى، والـ APK
   * المثبَّت على الجهاز اسم حزمته placeholder.
   *
   * واسم الحزمة **مابيتغيّرش بعد أول رفع للمتجر**، فالفحص لازم يبقى على
   * الملفات اللي البناء بيقراها فعلًا.
   */
  it("🔴 اسم الحزمة في ملفات البناء نفسها مطابق لـ capacitor.config", () => {
    const appId = /appId:\s*"([^"]+)"/.exec(read("mobile/capacitor.config.ts"))?.[1];
    expect(appId, "مفيش appId").toBeTruthy();
    // ملحوظة: `assets/capacitor.config.json` **متجاهل في git** (بيتولّد من
    // `cap sync` في كل بناء) — فمش في القايمة، وإلا الاختبار يسقط في الـCI
    // على ملف مش موجود أصلًا.
    const files = [
      "mobile/android/app/build.gradle",
      "mobile/android/app/src/main/res/values/strings.xml",
      `mobile/android/app/src/main/java/${appId!.replace(/\./g, "/")}/MainActivity.java`,
    ];
    for (const f of files) {
      const s = read(f);
      expect(s, `${f} لسه فيه placeholder`).not.toContain("YOURCOMPANY");
      expect(s, `${f} مافيهوش ${appId}`).toContain(appId!);
    }
    const g = read("mobile/android/app/build.gradle");
    expect(g).toContain(`applicationId "${appId}"`);
    expect(g).toContain(`namespace "${appId}"`);
  });

  /**
   * الصلاحيات: من غيرها الميزة بتفشل **بلا رسالة** على الجهاز — وجهات الاتصال
   * بالظبط هي سبب وجود «الأصدقاء» وهي اللي عايزين نجرّبها.
   */
  it("المانيفست فيه صلاحيات جهات الاتصال والمايك والكاميرا والإشعارات", () => {
    const m = read("mobile/android/app/src/main/AndroidManifest.xml");
    for (const p of ["READ_CONTACTS", "RECORD_AUDIO", "CAMERA", "POST_NOTIFICATIONS", "INTERNET"]) {
      expect(m, `صلاحية ناقصة: ${p}`).toContain(`android.permission.${p}`);
    }
  });

  /**
   * 🔴 والعكس حارس كمان: **إقرار «معرّف الإعلان = لا»** في بلاي
   * (`store-declarations.md` القسم ٢-٥) صحيح طالما مفيش `AD_ID` في المانيفست
   * ومفيش SDK إعلانات/تحليلات. وأول رفعة طلّعت الخطأ ده من بلاي:
   * «declaration says that your app uses advertising ID … doesn't include the
   * AD_ID permission» — والتصليح كان **تغيير الإقرار**، مش إضافة الإذن.
   *
   * والخطر اللي الحارس بيمنعه إن `firebase-analytics` (مش `firebase-messaging`)
   * بيدمج الإذن **تلقائيًا** من مانيفست المكتبة — فالإقرار المنشور يبقى كاذبًا
   * **في سكوت** ومفيش حاجة تقول كده غير رفعة جديدة. نفس عائلة درس الترجمة:
   * إقرار متجر انحرف عن الكود خمسة أسابيع ومحدش خد باله.
   */
  it("مفيش معرّف إعلان — لا إذن AD_ID ولا SDK إعلانات/تحليلات", () => {
    const m = read("mobile/android/app/src/main/AndroidManifest.xml");
    expect(
      m,
      "إذن AD_ID اتضاف — يبقى إقرار «معرّف الإعلان = لا» في store-declarations.md القسم ٢-٥ بقى غلط",
    ).not.toContain("permission.AD_ID");

    const gradles = [
      "mobile/android/app/build.gradle",
      "mobile/android/build.gradle",
      "mobile/android/app/capacitor.build.gradle",
    ]
      .map((f) => {
        try {
          return read(f);
        } catch {
          return "";
        }
      })
      .join("\n")
      // الحكم بعد شيل التعليقات — التعليق بيسمّي الممنوع بالضرورة
      .replace(/^\s*\/\/.*$/gm, "");
    for (const sdk of ["play-services-ads", "firebase-analytics", "appsflyer", "admob"]) {
      expect(
        gradles.toLowerCase(),
        `${sdk} اتضاف — راجعي إقرار معرّف الإعلان في بلاي قبل أي رفعة`,
      ).not.toContain(sdk);
    }
  });
});

/**
 * **الفخّ اللي الدالة دي موجودة تمنعه:** الـ APK أصله `https://localhost`
 * (بسبب `androidScheme: "https"`), فلازم يتضاف لـ `CORS_ORIGIN`. و`APP_URL`
 * الفاضي بياخد أصلًا من القايمة — فلو انضاف في **أول** القايمة، كل إيميل تحقق
 * يبقى رابطه `https://localhost` **لكل المستخدمين**. فالاختيار بقى «أول أصل
 * غير محلّي» بدل «أول أصل».
 */
describe("أصل التطبيق المحلي مابيكسرش روابط الإيميل", () => {
  it("بيعدّي localhost مهما كان ترتيبه", () => {
    expect(firstPublicOrigin("https://localhost,https://app.example.com")).toBe("https://app.example.com");
    expect(firstPublicOrigin("http://127.0.0.1:5173, https://app.example.com")).toBe("https://app.example.com");
    expect(firstPublicOrigin("https://app.example.com,https://localhost")).toBe("https://app.example.com");
  });

  it("لو كله محلّي بيرجّع الأول — التطوير المحلي لازم يفضل شغّال", () => {
    expect(firstPublicOrigin("http://localhost:5173")).toBe("http://localhost:5173");
    expect(firstPublicOrigin("")).toBe("");
  });

  /** `localhost.evil.com` **مش** محلّي — لازم يتعامل كأصل عام عادي */
  it("مابيتخدعش باسم فيه localhost جوّاه", () => {
    expect(firstPublicOrigin("https://localhost.evil.com,https://app.example.com")).toBe(
      "https://localhost.evil.com",
    );
  });
});

/**
 * **🔴 عنوان الـ API في بناء الـ APK — لاحقة واحدة بتكسر التطبيق كله (١٨ أكتوبر ٢٠٢٦).**
 *
 * أول APK حقيقي اتبنى بـ `https://api.kenoz.org/api`، وبناء الواجهة في compose
 * بياخد `https://api.${DOMAIN}` **بلا مسار**. ونجنكس وCaddy بيمرّروا المسار زي
 * ما هو، فExpress بيستلم `/api/auth/otp/request` — مايطابقش أي راوت في
 * `/auth`، فيكمّل لراوتر فيه `r.use(requireAuth(ctx))` على **كل** المسارات
 * (١٠ راوترات كده) ويرجّع **401 `unauthorized` «غير مصرّح»**.
 *
 * **والعطل مضلّل مرتين:** الرد مش 404 فمفيش حاجة تقول «المسار غلط»، والرسالة
 * بتقول «غير مصرّح» — فالبلاغ جه «كود الإيميل بيقول غير مصرّح» والمطاردة بدأت
 * في المصادقة وResend، والسبب حرفان في عنوان.
 *
 * فالحكم هنا **على سلوك الحارس نفسه** مش على وجود نصّه: بناخد كتلة `case` من
 * الوظيفة ونشغّلها بـ`sh` على عنوان سليم وعنوان فيه مسار.
 */
describe("عنوان الـ API في بناء الـ APK", () => {
  const wf = read(".github/workflows/android.yml");
  const compose = read("docker-compose.prod.yml");

  /** الافتراضي في الوظيفة (آخر بديل في تعبير `||`) */
  const wfDefault = /\|\|\s*'([^']+)'\s*\}\}/.exec(wf)?.[1] ?? "";
  /** اللي بناء الواجهة بياخده فعلًا */
  const webBase = /VITE_API_URL:\s*(\S+)/.exec(compose)?.[1] ?? "";

  it("الافتراضي أصل بلا مسار — زي اللي الواجهة بتستخدمه", () => {
    expect(wfDefault, "مالقيتش الافتراضي في الوظيفة").toMatch(/^https:\/\//);
    expect(wfDefault.replace(/^https?:\/\//, ""), `فيه مسار: ${wfDefault}`).not.toContain("/");
  });

  it("نفس شكل عنوان الواجهة في compose (ما يتفرّقوش في سكوت)", () => {
    expect(webBase, "مالقيتش VITE_API_URL في compose").toMatch(/^https:\/\/api\./);
    expect(webBase.replace(/^https?:\/\//, ""), `عنوان الواجهة فيه مسار: ${webBase}`).not.toContain("/");
    expect(wfDefault).toMatch(/^https:\/\/api\./);
  });

  /**
   * الحارس نفسه: `vars.MOBILE_API_URL` أو مدخل التشغيل اليدوي يقدروا يحطّوا
   * عنوانًا فيه مسار، والاختبار فوق مابيشوفهومش — فلازم الوظيفة **تفشل** عندها
   * بدل ما تطلّع APK مكسورًا شكله سليم.
   */
  it("الوظيفة بترفض أي عنوان فيه مسار (متجرَّب بالتشغيل)", () => {
    const block = /case "\$\{VITE_API_URL#\*:\/\/\}" in[\s\S]*?esac/.exec(wf)?.[0];
    expect(block, "حارس الأصل مش موجود في الوظيفة — عنوان فيه /api هيعدّي").toBeTruthy();

    const script = `VITE_API_URL="$1"\nVITE_API_URL="\${VITE_API_URL%/}"\n${block}\nexit 0\n`;
    const run = (url: string) =>
      spawnSync("sh", ["-c", script, "sh", url], { encoding: "utf8" }).status;

    expect(run("https://api.example.com"), "عنوان سليم اترفض").toBe(0);
    expect(run("https://api.example.com/"), "الشرطة الأخيرة لوحدها مش مسار").toBe(0);
    expect(run("https://api.example.com/api"), "عنوان فيه /api عدّى — ده اللي كسر أول APK").not.toBe(0);
    expect(run("https://api.example.com/v1/x"), "عنوان فيه مسار أطول عدّى").not.toBe(0);
  });
});

/**
 * **🔴 المساحات الآمنة — الشرايط كانت بتغطّي التطبيق على أندرويد (بلاغ ١٨ أكتوبر ٢٠٢٦).**
 *
 * `targetSdkVersion = 35` معناه إن أندرويد ١٥ بيفرض **edge-to-edge**، فالـ WebView
 * بترسم تحت شريط الحالة وشريط التنقّل. البلاغ: «سهم الرجوع وسهم الإرسال والبار
 * اللي فوق واللي تحت مش واضحين».
 *
 * والعلاج **قطعتان مربوطتان**، وكل واحدة لوحدها بلا قيمة:
 *   - `viewport-fit=cover` في `index.html` — من غيرها `env(safe-area-inset-*)`
 *     بترجّع **صفر دايمًا**، فالحشو موجود في الـCSS ومابيعملش حاجة **في سكوت**.
 *   - حشو `env(safe-area-inset-*)` على `#root` — من غيره مفيش حاجة بتبعد المحتوى
 *     عن الشرايط أصلًا.
 * فالحارس بيفحص الاتنين **مع بعض**: شيل أي واحدة والعطل يرجع بلا أي رسالة.
 */
describe("المساحات الآمنة على أندرويد وiOS", () => {
  const html = read("index.html");
  const css = read("src/index.css");
  const manifest = read("mobile/android/app/src/main/AndroidManifest.xml");

  it("viewport فيه viewport-fit=cover (من غيرها كل القيم صفر)", () => {
    const meta = /<meta\s+name="viewport"[^>]*>/.exec(html)?.[0] ?? "";
    expect(meta, "مالقيتش وسم viewport").toContain("width=device-width");
    expect(meta, "`viewport-fit=cover` ناقصة — env(safe-area-*) هترجّع صفر والحشو مابيعملش حاجة").toContain(
      "viewport-fit=cover",
    );
  });

  it("الحشو على #root للجهات الأربعة", () => {
    for (const side of ["top", "bottom", "left", "right"]) {
      expect(css, `حشو المساحة الآمنة ناقص: ${side}`).toContain(`env(safe-area-inset-${side}`);
    }
  });

  /** الاحتياطي `0px` هو اللي بيضمن إن الويب مايتأثرش ولا يتكسر على متصفح قديم */
  it("كل env فيها احتياطي 0px — فالويب مايتأثرش", () => {
    const uses = css.match(/env\(safe-area-inset-[a-z]+[^)]*\)/g) ?? [];
    expect(uses.length, "مفيش ولا استخدام لـ env(safe-area-*)").toBeGreaterThanOrEqual(4);
    for (const u of uses) expect(u, `بلا احتياطي: ${u}`).toMatch(/,\s*0px\s*\)$/);
  });

  /**
   * من غيرها الكيبورد بيطلع **فوق** المحتوى بدل ما يقلّص الـWebView، فصندوق
   * الكتابة وسهم الإرسال يختفوا تحته — وهي تانية نصّ البلاغ.
   */
  it("المانيفست بيقلّص الشاشة للكيبورد مش بيغطّيها", () => {
    expect(manifest, "windowSoftInputMode=adjustResize ناقصة — الكيبورد هيبلع زرار الإرسال").toMatch(
      /android:windowSoftInputMode="adjustResize"/,
    );
  });
});

/**
 * **إضافات Capacitor بتتاخد بـ`registerPlugin` مش من `Capacitor.Plugins` مباشرةً.**
 *
 * 🔴 العطل (١٩ أكتوبر ٢٠٢٦، من أول تجربة حقيقية لجهات الاتصال على جهاز):
 * `window.Capacitor.Plugins.X` بترجّع **`undefined` دايمًا** في الـAPK — الجسر
 * بيبدأ `Plugins` فاضي و`Plugins[name]` بيتحطّ **جوه `registerPlugin` بس**
 * (`@capacitor/core/dist/index.js`). فالإضافة متركّبة ومسجَّلة في
 * `capacitor.plugins.json` والواجهة **مش شايفاها** — جهات الاتصال بتقول «جهازك
 * مش بيسمح»، وزرار الرجوع ميت في سكوت.
 *
 * الحارس ده على **كل** `src/` عشان أي إضافة جديدة تاخد نفس الطريق من أول يوم.
 */
describe("إضافات Capacitor في الواجهة", () => {
  const SRC = path.join(ROOT, "src");

  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : /\.tsx?$/.test(e.name) ? [p] : [];
    });

  it("مفيش ملف بيقرا Capacitor.Plugins مباشرةً غير المصدر الواحد", () => {
    const files = walk(SRC);
    expect(files.length, "الحارس لازم يلفّ على ملفات فعلًا").toBeGreaterThan(50);
    // التعليقات بتشرح العطل نفسه فبتذكر `Capacitor.Plugins` — الحكم على الكود
    const code = (f: string) => fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const bad = files.filter((f) => path.basename(f) !== "capPlugin.ts" && /Capacitor\s*\??\.\s*Plugins/.test(code(f)));
    expect(bad.map((f) => path.relative(ROOT, f)), "استخدمي capPlugin() — القراءة المباشرة ميتة في الـAPK").toEqual([]);
  });

  it("المصدر الواحد بيسجّل الإضافة بالاسم", () => {
    const src = fs.readFileSync(path.join(SRC, "mobile/capPlugin.ts"), "utf8");
    expect(src).toMatch(/registerPlugin\?\.\(name\)/);
  });

  /**
   * 🔴 القراءة معلنة و**الكتابة ممنوعة ترجع** (٢ ديسمبر ٢٠٢٦).
   *
   * `WRITE_CONTACTS` بيحلّ العطل بسطر واحد — وعشان كده بالظبط محتاج حارس.
   * إحنا عمرنا ما بنكتب في جهات الاتصال، وجوجل بتلغي الكتابة المباشرة
   * بالصلاحية دي في إصدار أندرويد الجايّ، وسياسة جهات الاتصال (٢٧ يناير ٢٠٢٧)
   * بتضيّق على الصلاحيات الحساسة. فإعلانها = صلاحية حساسة بلا استخدام في لستة
   * بتواجه إقرارًا أصلًا.
   */
  it("صلاحية جهات الاتصال: القراءة معلنة والكتابة ممنوعة", () => {
    const m = fs.readFileSync(path.join(ROOT, "mobile/android/app/src/main/AndroidManifest.xml"), "utf8");
    expect(m).toContain("android.permission.READ_CONTACTS");
    expect(m, "مابنكتبش في جهات الاتصال — ومابنطلبش صلاحية مابنستخدمهاش").not.toContain("android.permission.WRITE_CONTACTS");
  });

  /**
   * 🔴 جهات الاتصال بقت **إضافة محلية** في الريبو بدل `@capacitor-community/contacts`
   * (٢ ديسمبر ٢٠٢٦، من أول تجربة على جهاز حقيقي).
   *
   * إضافة المجتمع بتعلن اسم صلاحية واحد بيلمّ READ **و**WRITE مع بعض، وCapacitor
   * بيقول: «الصلاحيات اللي ليها نفس الاسم لازم تكون كلها متحققة، وإلا كلها بتفشل»
   * — ومانيفست فيه READ وحدها كان بيخلّي الإضافة **مستحيل تشتغل**، فجهات الاتصال
   * عمرها ما اشتغلت ولا مرة في الـAPK. والفحوص القديمة كانت بتثبّت إن الإضافة
   * **مربوطة**، وهي كانت مربوطة فعلًا — الحارس كان بيفحص وجودها مش **قدرتها
   * تشتغل**. نفس درس «حارس بيمنع ادعاءً كاذبًا مابيمنعش صمتًا كاذبًا».
   *
   * والحكم هنا على ملفات **متتبَّعة في git** بس — `assets/capacitor.plugins.json`
   * متجاهَل (`.gitignore` بتاع Capacitor سطر ١٠٠) فقراءته كانت تفشّل CI على نسخة
   * نضيفة، وعدّى كده إحدى عشرة نشرة في أكتوبر وإحنا بنقول «الاختبارات عدّت».
   */
  describe("إضافة جهات الاتصال المحلية", () => {
    const JAVA = "mobile/android/app/src/main/java/com/datalife/raachat";
    // التعليقات بتشرح العطل فبتذكر WRITE_CONTACTS و`super.onCreate` بالضرورة —
    // فالحكم على الكود بعد شيل التعليقات (درس حارس `Capacitor.Plugins`).
    const java = (f: string) =>
      fs.readFileSync(path.join(ROOT, JAVA, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

    it("بتطلب القراءة وحدها — مفيش WRITE في الـannotation", () => {
      const s = java("ContactsReadPlugin.java");
      expect(s).toContain("Manifest.permission.READ_CONTACTS");
      expect(s, "اسم الصلاحية لو لمّ WRITE كمان، Capacitor بيرفض النداء كله").not.toContain("WRITE_CONTACTS");
      expect(s, 'اسم الصلاحية عقد مع `getPermissionState` جوّه الإضافة').toContain('alias = "contacts"');
    });

    it("اسم الإضافة مطابق للاسم اللي الواجهة بتسجّل بيه", () => {
      // 🔴 لو الاتنين افترقوا: `capPlugin("Contacts")` بترجّع `undefined` وجهات
      // الاتصال تبان «غير مدعومة» على جهاز سليم — بلا أي خطأ في أي مكان.
      expect(java("ContactsReadPlugin.java")).toContain('name = "Contacts"');
      const dev = fs.readFileSync(path.join(SRC, "contacts/device.ts"), "utf8");
      expect(dev).toContain('capPlugin<CapContacts>("Contacts")');
    });

    it("مسجَّلة في MainActivity **قبل** super.onCreate", () => {
      // 🔴 الترتيب هو المعنى: `super.onCreate` بينتهي بـ`load()` اللي بيبني الجسر
      // من الـbuilder، فأي `registerPlugin` بعده بيضيف لـbuilder اتستهلك —
      // الإضافة مش بتتسجّل ومفيش ولا خطأ.
      const s = java("MainActivity.java");
      const reg = s.indexOf("registerPlugin(ContactsReadPlugin.class)");
      const sup = s.indexOf("super.onCreate");
      expect(reg, "الإضافة مش مسجَّلة في MainActivity").toBeGreaterThan(-1);
      expect(sup, "مفيش super.onCreate — الفرضية اتغيّرت").toBeGreaterThan(-1);
      expect(reg, "التسجيل بعد super.onCreate مابيعملش حاجة في سكوت").toBeLessThan(sup);
    });

    /**
     * 🔴 حارس على **الرسالة الكاذبة** — والحكم الحقيقي عليها في المتصفح.
     *
     * السلوك نفسه متفحوص في `test/ui/contacts.spec.ts` بجسر Capacitor حقيقي
     * الشكل ورفض بنصّ Capacitor الحقيقي: الشاشة لازم تقول «تعذّرت» وتعرض النصّ
     * الخام، ومتلومش الجهاز. والحارس ده بيمنع **شيل** التصنيف من الشاشة —
     * ومفيش import من `src/` هنا لأنها برّه `rootDir` بتاع السيرفر فـ`tsc`
     * بيرفضها (TS6059، والـ`@ts-expect-error` نفسها بتبقى TS2578).
     */
    it("شاشة الأصدقاء بتصنّف الخطأ ومابتخمّنش سببه", () => {
      const s = fs.readFileSync(path.join(SRC, "screens/FriendsScreen.tsx"), "utf8");
      expect(s, "التصنيف من المصدر الواحد مش بمقارنة نصّ في الشاشة").toContain("contactsErrorKind(");
      expect(s, "النصّ الخام لازم يتعرض لما السبب مجهول — ده التشخيص الوحيد من صورة").toContain("setDetail(m)");
    });

    it("إضافة المجتمع مشيلة من التبعيات والبناء", () => {
      const pkg = fs.readFileSync(path.join(ROOT, "mobile/package.json"), "utf8");
      expect(pkg, "بترجّع نفس العطل: اسم صلاحية بيلمّ WRITE").not.toContain("@capacitor-community/contacts");
      const gradle = fs.readFileSync(path.join(ROOT, "mobile/android/app/capacitor.build.gradle"), "utf8");
      expect(gradle).not.toContain("capacitor-community-contacts");
    });
  });

  /**
   * 🔴 زرار «نزّل ملف APK» في الموقع التعريفي بيودّي على
   * `releases/latest/download/raachat.apk` — فالوسم والاسم دول **عقد مع
   * الموقع**، مش تفصيلة داخلية. أي تغيير فيهم بيخلّي الزرار **٤٠٤** والموقع
   * مش هيعرف، لأن الموقع صفحة ثابتة مابتفحصش الرابط.
   *
   * والـartifact العادي مش بديل: تنزيله **محتاج تسجيل دخول في GitHub**،
   * فالزائر كان هيلاقي صفحة دخول مكان الملف.
   */
  describe("نشر الـAPK كـRelease", () => {
    const wf = () => read(".github/workflows/android.yml");

    it("الاسم والوسم ثابتان زي ما الموقع بيتوقّع", () => {
      const s = wf();
      expect(s, "الاسم ده مكتوب في رابط الموقع").toContain("raachat.apk");
      expect(s, "الوسم ده جزء من الرابط الثابت").toContain("apk-latest");
      expect(s).toMatch(/gh release create apk-latest raachat\.apk/);
      expect(s, "لازم يحدّث الأصل لو الإصدار موجود بدل ما يفشل").toMatch(/gh release upload apk-latest raachat\.apk --clobber/);
    });

    it("الوظيفة لها صلاحية كتابة (من غيرها الـRelease بيرجّع 403)", () => {
      const s = wf();
      expect(s).toMatch(/permissions:\s*\n\s*contents:\s*write/);
    });

    /**
     * من غير الفحص ده الوظيفة ممكن تخلص **خضرا** والأصل مرفوع ناقص أو الرابط
     * بيرجّع صفحة — فالزرار مكسور ومفيش حاجة بتقول كده.
     */
    it("بيتأكد إن الرابط العام بيردّ ٢٠٠ وبحجم معقول", () => {
      const s = wf();
      expect(s).toContain("releases/latest/download/raachat.apk");
      expect(s).toMatch(/test "\$CODE" = "200"/);
      expect(s).toMatch(/stat -c%s \/tmp\/dl\.apk\)" -gt 1000000/);
    });
  });
});

/**
 * حزمة المتجر (AAB) ومستوى الـSDK.
 *
 * بلاي بترفض الرفع على تلات مستويات: `targetSdk` أقلّ من ٣٦ (أندرويد ١٦،
 * والمهلة خلصت ٣١ أغسطس ٢٠٢٦)، و`minSdk` أقلّ من ٢٤ (شرط Play automatic
 * protection)، وحزمة **غير موقَّعة** بمفتاح رفع. والتلاتة غلطهم **صامت
 * عندنا**: جريدل بيبني وينجح في كل الحالات، والرفض بيجي من بلاي بعد
 * الرفع — فالحارس هنا هو الحاجة الوحيدة اللي بتقول قبل كده.
 */
describe("حزمة جوجل بلاي", () => {
  const wf = () => read(".github/workflows/android.yml");
  /** الأوامر بعد شيل التعليقات — التعليق بيشرح الممنوع فبيذكره بالضرورة. */
  const cmds = () => wf().split("\n").map((l) => l.replace(/#.*$/, "")).join("\n");

  it("targetSdk وcompileSdk ٣٦ على الأقل (شرط رفع بلاي)", () => {
    const v = read("mobile/android/variables.gradle");
    for (const key of ["targetSdkVersion", "compileSdkVersion"]) {
      const n = Number(new RegExp(`${key}\\s*=\\s*(\\d+)`).exec(v)?.[1]);
      expect(n, `${key} مش مقروء`).toBeGreaterThan(0);
      expect(n, `${key} = ${n} — بلاي بترفض الرفع تحت ٣٦`).toBeGreaterThanOrEqual(36);
    }
  });

  /**
   * 🔴 و`minSdk` **تحت ٢٤ بترفض كمان** — ودي مستوى رفض تالت مستقل عن
   * `targetSdk` تمامًا: **Play automatic protection** (مكافحة التلاعب،
   * مفعَّلة على لستة `com.datalife.raachat`) بتتطلّب ٢٤ على الأقل، والرسالة
   * من بلاي بالحرف: «Play automatic protection requires a minimum SDK
   * version of 24 or higher. The uploaded App Bundle has a minimum SDK
   * version of 23».
   *
   * و٢٣ كان **افتراضي قالب Capacitor 7** — يعني قيمة محدش قررها عندنا،
   * وجريدل بيبني بيها وينجح، والرفض بيجي من بلاي **بعد** الرفع. نفس عائلة
   * `targetSdk 36` و`IPHONEOS_DEPLOYMENT_TARGET` بالظبط: قيمة في ملف بناء
   * مابيكشفها غير رفع حقيقي، ومفيش حارس نصّي كان هيشوفها.
   */
  it("minSdk ٢٤ على الأقل (شرط Play automatic protection)", () => {
    const v = read("mobile/android/variables.gradle");
    const n = Number(/minSdkVersion\s*=\s*(\d+)/.exec(v)?.[1]);
    expect(n, "minSdkVersion مش مقروء").toBeGreaterThan(0);
    expect(
      n,
      `minSdkVersion = ${n} — Play automatic protection بترفض أي حزمة تحت ٢٤`,
    ).toBeGreaterThanOrEqual(24);
  });

  /**
   * الزوج ده **مابيصحّش يفترق**: AGP 8.7 أقصى `compileSdk` بيعرفه ٣٥، فـ٣٦
   * معاه بناء على SDK الـAGP نفسه مش فاهمه (وبيحتاج
   * `suppressUnsupportedCompileSdk` اللي معناه «اسكت على التحذير»). وAGP 8.9
   * بيتطلّب Gradle 8.11.1 — فالتلاتة سلسلة واحدة، وكسر حلقة منها بيطلّع عطلًا
   * في البناء على جيت هب مش عندنا.
   */
  it("AGP وGradle متوافقان مع compileSdk ٣٦", () => {
    const agp = /com\.android\.tools\.build:gradle:(\d+)\.(\d+)\.(\d+)/.exec(
      read("mobile/android/build.gradle"),
    );
    expect(agp, "نسخة AGP مش مقروءة").toBeTruthy();
    const [maj, min] = [Number(agp![1]), Number(agp![2])];
    expect(maj * 100 + min, `AGP ${agp![0]} — compileSdk 36 محتاج 8.9+`).toBeGreaterThanOrEqual(809);

    const g = /gradle-(\d+)\.(\d+)(?:\.(\d+))?-/.exec(
      read("mobile/android/gradle/wrapper/gradle-wrapper.properties"),
    );
    expect(g, "نسخة Gradle مش مقروءة").toBeTruthy();
    const gv = Number(g![1]) * 10000 + Number(g![2]) * 100 + Number(g![3] ?? 0);
    expect(gv, "AGP 8.9 محتاج Gradle 8.11.1+").toBeGreaterThanOrEqual(81101);
  });

  /**
   * 🔴 `versionCode` مكتوب بالإيد = **تاني رفعة بترفض** («Version code 1 has
   * already been used»)، والرقم المستهلَك مابيرجعش أبدًا. فلازم يجي من
   * متغيّر بيزيد لوحده.
   */
  it("versionCode من متغيّر بيئة مش رقمًا مثبّتًا", () => {
    const g = read("mobile/android/app/build.gradle");
    expect(g).toMatch(/versionCode\(Integer\.parseInt\(System\.getenv\("ANDROID_VERSION_CODE"\)/);
    // 🔴 والأقواس جزء من الحارس مش تنسيق: `versionCode (x) as Integer` في
    // جروفي بتتفسّر `(versionCode(x)) as Integer` فالبناء بيقع بـ«Value is
    // null». والحارس النصّي **عدّى عليها** (حصل فعلًا ٤ نوفمبر ٢٠٢٦) — نصّ
    // مابيفرّقش بين جروفي صالح وجروفي بيتفسّر غلط، واللي كشفها بناء GitHub.
    // والحكم على **الكود بعد شيل التعليقات** — درس متكرر: التعليق اللي
    // بيشرح الممنوع بيكتبه بالضرورة، فالحارس بيسقط على ملف متصلّح.
    const code = g.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code, "القوس المفتوح بلا نداء بيتفسّر غلط في جروفي").not.toMatch(
      /versionCode\s+\(/,
    );
    expect(g, "versionCode مثبّت على رقم").not.toMatch(/^\s*versionCode\s+\d+\s*$/m);
    expect(cmds(), "الوظيفة مش بتمرّر رقمًا بيزيد لوحده").toMatch(
      /ANDROID_VERSION_CODE:\s*\$\{\{\s*github\.run_number\s*\}\}/,
    );
  });

  it("مفيش ولا قيمة من مفتاح التوقيع مكتوبة في الريبو", () => {
    const g = read("mobile/android/app/build.gradle");
    // كل قيمة من البيئة — ولا `storePassword "..."` ولا مسار مفتاح مثبّت
    for (const k of ["storePassword", "keyPassword", "keyAlias", "storeFile"]) {
      const line = new RegExp(`${k}\\s+(.+)`).exec(g)?.[1] ?? "";
      expect(line, `${k} مش من متغيّر بيئة`).toMatch(/System\.getenv|file\(System\.getenv/);
    }
    expect(g, "مفيش أي ملف مفتاح في الريبو").not.toMatch(/\.jks|\.keystore/);
  });

  /**
   * 🔴 الفحص القبلي **قبل** البناء — وده ترتيب مش تفصيلة: سرّ ناقص مابيفشّلش
   * جريدل، بيطلّع `.aab` غير موقَّعة والتشغيلة تخلص **خضرا**. فلو الفحص بعد
   * البناء، إحنا بنكتشف بعد ما نبني؛ ولو مش موجود خالص، بلاي هي اللي تكتشف.
   */
  it("بيفحص الأسرار قبل البناء وبيسمّي الناقص", () => {
    const s = cmds();
    const check = s.indexOf("فحص أسرار التوقيع");
    const build = s.indexOf("بناء AAB موقَّعة");
    expect(check, "خطوة فحص الأسرار مش موجودة").toBeGreaterThan(-1);
    expect(build, "خطوة بناء الـAAB مش موجودة").toBeGreaterThan(-1);
    expect(check, "الفحص لازم يكون قبل البناء").toBeLessThan(build);
    for (const k of [
      "ANDROID_KEYSTORE_B64",
      "ANDROID_KEYSTORE_PASSWORD",
      "ANDROID_KEY_ALIAS",
      "ANDROID_KEY_PASSWORD",
    ]) {
      expect(s, `${k} مش متفحوص`).toContain(k);
    }
    expect(s).toMatch(/exit 1/);
  });

  /**
   * الفحص البعدي **إيجابي على الناتج نفسه**: `bundleRelease` بينجح موقَّعة أو
   * مش موقَّعة، فمفيش حاجة تانية تفرّق. و`index.html` جوّاها لأن حزمة من غيره
   * بتتثبّت وتفتح **فاضية**.
   */
  it("بيتحقق إن الـAAB موقَّعة وفيها الواجهة", () => {
    const s = cmds();
    // الاتنين مطلوبان: `jarsigner -verify` لوحده بينجح على حزمة غير موقَّعة
    // كمان (بيطبع «jar is unsigned») — فالحكم على **نصّ النجاح** مش على
    // تشغيل الأمر. ومفيش alternation عشان كلمة شاردة في تعليق ما تعدّيش.
    expect(s, "مفيش نداء للتحقّق من التوقيع").toContain("jarsigner -verify");
    expect(s, "مفيش حكم على نتيجة التحقّق").toContain("jar verified");
    expect(s).toContain("base/assets/public/index.html");
    expect(s).toMatch(/app-release\.aab/);
  });

  it("المفتاح بيتكتب برّه الريبو وبيتمسح", () => {
    const s = cmds();
    expect(s, "المفتاح لازم برّه مجلد الريبو عشان مايتلقطش في artifact").toContain("$RUNNER_TEMP/upload.jks");
    expect(s, "مفيش مسح للمفتاح بعد البناء").toMatch(/trap 'rm -f "\$KS"' EXIT/);
    expect(s).toMatch(/chmod 600 "\$KS"/);
  });

  it("مفيش || true في خطوات الحزمة (بتبلع الفشل)", () => {
    const s = cmds();
    const from = s.indexOf("فحص أسرار التوقيع");
    expect(from).toBeGreaterThan(-1);
    expect(s.slice(from), "|| true بيخلّي الفشل يعدّي").not.toMatch(/\|\|\s*true/);
  });

  /**
   * 🔴 الفحص القبلي على المفتاح نفسه — ودرسه من أول بناء AAB حقيقي
   * (٢٣ نوفمبر ٢٠٢٦): جريدل سقط بـ`signReleaseBundle ... DerInputStream
   * .getLength(): lengthTag=73, too big`، وهي بصمة واحدة **لتلات أسباب**
   * مختلفة العلاج تمامًا: الملف اتبهدل في النقل · كلمة سر المخزن غلط · كلمة
   * سر المفتاح غلط. ومن الرسالة دي مفيش طريق نفرّق — نفس عائلة درس «البصمة
   * الواحدة بسببين» في postgres، ونفس درس «ECONNREFUSED مش الدليل القاطع».
   *
   * والفحص على **قراءة المفتاح الخاص فعلًا** مش على `-list`: الأخير بيعدّي
   * بكلمة سر المخزن وحدها، فحارس قايم عليه بيوافق على كلمة سر مفتاح غلط.
   */
  it("بيتحقق من المفتاح قبل جريدل وبيسمّي السبب الواحد", () => {
    const s = cmds();
    const from = s.indexOf("بناء AAB");
    expect(from).toBeGreaterThan(-1);
    const step = s.slice(from);
    // النداء بقى عبر `gradle-retry.sh` من ٢ ديسمبر ٢٠٢٦ — والمقصود هو **موضع
    // نداء جريدل** أيًّا كان شكله، فالفحص على الاتنين عشان الحارس مايعميش لو
    // الشكل اتغيّر تاني.
    const gradle = Math.max(
      step.indexOf("gradle-retry.sh"),
      step.indexOf("gradlew bundleRelease"),
    );
    expect(gradle, "مفيش نداء جريدل في الخطوة").toBeGreaterThan(-1);
    const pre = step.slice(0, gradle);
    // الفحوص لازم تبقى **قبل** جريدل، وإلا بتفحص بعد ما العطل حصل.
    expect(pre, "مفيش فحص إن المخزن بيتفتح").toMatch(/keytool -list -keystore/);
    expect(pre, "مفيش فحص إن الاسم البديل موجود").toMatch(/keytool -list -alias/);
    // 🔴 لازم **توقيع حقيقي** بـjarsigner: `keytool -certreq -keypass` بيعدّي
    // بأي كلمة سر على مخزن PKCS12 (متقاس)، فهو حارس أعمى — والمخزن اللي keytool
    // بيعمله افتراضيًّا PKCS12. وjarsigner بينادي نفس `KeyStore.getKey` بتاعة جريدل.
    expect(
      pre,
      "لازم توقيع حقيقي بـjarsigner — keytool -certreq بيعدّي على كلمة سر مفتاح غلط في PKCS12",
    ).toMatch(/jarsigner -keystore/);
    expect(pre, "التوقيع التجريبي لازم ياخد كلمة سر المفتاح وإلا مابيفحصهاش").toContain("-keypass");
    expect(
      pre,
      "-certreq حارس أعمى على PKCS12 ومايتعمدش عليه",
    ).not.toMatch(/keytool -certreq/);
    // وكل فرع فشل يسمّي **سرًّا واحدًا بالاسم** — وإلا رجعنا لرسالة مابتفرّقش.
    for (const name of ["ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD"]) {
      expect(pre, `رسالة الفشل مش بتسمّي ${name}`).toContain(name);
    }
  });

  /**
   * ⚠️ وتصحيح لفرضية كتبتها أنا وطلعت غلط: مكتوب إن التنضيف للحماية من **فواصل
   * الأسطر** — و`base64 -d` بيتجاهلها لوحده (متقاس: ارتداد شيل `tr -d` مع سرّ
   * فيه فواصل أسطر **عدّى**). اللي بيرفضه فعلًا هو **المسافة والتاب**، ومسافة
   * واحدة في آخر سرّ ملزوق بتفشّل الفك بالكامل — ودي أثر لصق عادي. والارتداد
   * الصح (مسافة في الآخر) سقط فعلًا، فالتنضيف محمول مش شكلي.
   *
   * والدرس: الارتداد لازم يتأكد إنه **غيّر سلوكًا** قبل ما نحكم على الحارس —
   * ارتدادي الأول كان no-op فبان الحارس نافعًا وهو بيحرس السبب الغلط.
   */
  it("الفك بيتحمّل فواصل الأسطر وبيطبع بصمة الملف", () => {
    const s = cmds();
    const from = s.indexOf("بناء AAB");
    const step = s.slice(from, s.indexOf("gradlew bundleRelease", from));
    expect(step, "مفيش تنضيف للمسافات وفواصل الأسطر قبل الفك").toMatch(/tr -d/);
    expect(step, "مفيش بصمة للمقارنة بملف المالكة").toMatch(/sha256sum/);
  });
});

/**
 * الإشعارات الأصلية (FCM) في الـAPK.
 *
 * 🔴 العطل اللي الحوارس دي بتمنعه **صامت بالكامل**: الـAPK بيتبني ويتثبّت
 * ويفتح ويشتغل، والمستخدم بس مايستلمش ولا إشعار — مفيش خطأ في أي مكان، لا في
 * البناء ولا في اللوج ولا على الشاشة. وده بيحصل من تلات طرق: `google-services`
 * مش متكتوب، أو الواجهة مابتسجّلش التوكن، أو الإضافة مش متركّبة في المشروع.
 */
describe("إشعارات الـAPK", () => {
  const wf = () => read(".github/workflows/android.yml");
  const cmds = () => wf().split("\n").map((l) => l.replace(/#.*$/, "")).join("\n");

  it("الوظيفة بتكتب google-services قبل البناء وبتتحقق من اسم الحزمة", () => {
    const s = cmds();
    const fb = s.indexOf("google-services.json");
    const build = s.indexOf("assembleDebug");
    expect(fb, "خطوة Firebase مش موجودة").toBeGreaterThan(-1);
    expect(build).toBeGreaterThan(-1);
    expect(fb, "لازم تتكتب قبل جريدل — بعده مالهاش أي أثر").toBeLessThan(build);
    // قيمة مبهدلة في الـSecret بتخلّي جريدل يفشل برسالة غامضة بعد دقايق بناء.
    // والاسم بيتقرا من capacitor.config.ts مش مكتوبًا هنا: مكتوبًا بالإيد كان
    // بيفضل على اسم قديم بعد أي تغيير، فالفحص يعدّي على حزمة غلط.
    const appId = /appId:\s*"([^"]+)"/.exec(read("mobile/capacitor.config.ts"))?.[1];
    expect(appId, "مفيش appId").toBeTruthy();
    expect(s, "مفيش تحقّق من اسم الحزمة في الملف").toContain(appId!);
  });

  // بلاي بترفض أي رفعة رقم بنائها أقل من أو يساوي المنشور، ورقم التشغيلة ممكن
  // يرجع للصفر لو الوظيفة اتسمّت من جديد — فالبناء يخلص أخضر وحزمته ميتة.
  it("البناء بيرفض رقم نسخة أقل من المنشور على بلاي", () => {
    const s = cmds();
    expect(s, "مفيش سقف أدنى لرقم البناء").toMatch(/PLAY_MIN_VERSION_CODE/);
    expect(s, "مفيش فحص يقارن رقم التشغيلة بالمنشور")
      .toMatch(/ANDROID_VERSION_CODE"?\s*-le\s*"?\$PLAY_MIN_VERSION_CODE/);
  });

  /**
   * الافتراضي في build.gradle هو "1.0" — فمن غير ضبطه صراحةً التحديث بيبان
   * للمستخدم كأنه تنزيل.
   *
   * **والمرجع هو المنشور فعلًا، وبيتحرّك:** كان 2.0.5، وبقى **2.1.0** بعد ما
   * بناء 50 اتنشر في ٢٩ نوفمبر ٢٠٢٦ (متحقَّق من تاريخ «آخر تحديث» على صفحة
   * المتجر العامة). ولو فضل على 2.0.5، أي رفعة بنفس اسم 2.1.0 كانت هتعدّي —
   * و2.1.0 هي الحزمة اللي **بتكرّش**، فنسختان بنفس الاسم وبلاغ مستحيل يُنسب
   * لواحدة منهما. فالرقم ده يتحدّث بعد كل نشرة ناجحة.
   */
  const PUBLISHED_NAME = "2.1.1"; // آخر منشور على بلاي — يتحدّث بعد كل رفعة
  it("اسم النسخة متضبط وأعلى من المنشور", () => {
    const m = /ANDROID_VERSION_NAME:\s*"?([\d.]+)"?/.exec(cmds());
    expect(m, "ANDROID_VERSION_NAME مش متضبط في الوظيفة").not.toBeNull();
    const num = (v: string) => v.split(".").map(Number);
    const [a, b, c] = num(m![1]);
    const [x, y, z] = num(PUBLISHED_NAME);
    const bigger = a > x || (a === x && (b > y || (b === y && c > z)));
    expect(bigger, `اسم النسخة ${m![1]} لازم يكون أعلى من المنشور ${PUBLISHED_NAME}`).toBe(true);
  });

  // ورقم البناء المستهلَك مابيرجعش أبدًا، فالسقف الأدنى لازم يتبع المنشور كمان.
  it("السقف الأدنى لرقم البناء بيطابق المنشور", () => {
    const m = /PLAY_MIN_VERSION_CODE:\s*"?(\d+)"?/.exec(cmds());
    expect(m, "PLAY_MIN_VERSION_CODE مش متضبط").not.toBeNull();
    expect(
      Number(m![1]),
      `السقف ${m![1]} أقل من رقم البناء المنشور (54، اتنشر ٢ ديسمبر ٢٠٢٦) — رفعة بالرقم ده بترفض بعد الرفع`,
    ).toBeGreaterThanOrEqual(54);
  });

  it("الملف متجاهل في git (الريبو عام)", () => {
    expect(read("mobile/android/.gitignore")).toMatch(/^google-services\.json$/m);
    expect(fs.existsSync(path.join(ROOT, "mobile/android/app/google-services.json")),
      "الملف ده مايتحفظش في الريبو").toBe(false);
  });

  it("إضافة الإشعارات متركّبة في مشروع أندرويد", () => {
    // ⚠️ **مش** `capacitor.plugins.json`: الملف ده **متجاهَل في git** بـ
    // `.gitignore` بتاع Capacitor، فاختبار بيقراه بيعدّي عندنا ويسقط في CI
    // على نسخة نضيفة (حصل فعلًا ٢٠ أكتوبر وكلّفنا ٢٦ ساعة CI أحمر، والحارس
    // `testedFilesTracked` مسكها هنا تاني). الاتنين دول متتبَّعان.
    expect(read("mobile/package.json")).toContain("@capacitor/push-notifications");
    expect(read("mobile/android/app/capacitor.build.gradle")).toContain("capacitor-push-notifications");
    expect(read("mobile/android/app/src/main/AndroidManifest.xml")).toContain("android.permission.POST_NOTIFICATIONS");
  });

  /**
   * مودیول موجود ومحدش بينادیه = ميزة ميتة في سكوت (درس `adsFor("story")`).
   * والحكم على **النداء** مش على سطر الاستيراد — الاستيراد بيفضل موجود بعد ما
   * النداء يتشال (درس `threadNameClass`).
   */
  it("الواجهة بتبدأ التسجيل فعلًا", () => {
    // 🔴 الحكم على الكود **بعد شيل التعليقات** — وده مش تجميل: أول نسخة من
    // الحارس ده **عدّت على الارتداد** لأني علّقت السطر بـ`//` والنصّ فضل
    // موجود. نفس فخّ حارس `Capacitor.Plugins` و`threadNameClass`.
    const code = read("src/push/PushBridge.tsx")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code).toMatch(/startNativePush\(/);
    // والإضافة من المصدر الواحد — القراءة المباشرة بترجّع undefined في الـAPK
    expect(read("src/push/native.ts")).toMatch(/capPlugin<[^>]*>\("PushNotifications"\)/);
  });

  /**
   * 🔴 **حارس الكراش.** `@capacitor/push-notifications` موجودة في كل بناء، لكن
   * `register()` بتنادي `FirebaseMessaging.getInstance()` اللي بترمي
   * `Default FirebaseApp is not initialized` لو الحزمة اتبنت بغير
   * `google-services.json`. والرمية في الجانب **الأصلي** على HandlerThread
   * بتاع Capacitor، فبتقتل العملية — و`try/catch` في JS عمره ما يوصل لها.
   * حصل في بناء 50 (١ ديسمبر ٢٠٢٦): التطبيق بيكرّش أول ما المستخدم يوافق على
   * الإشعارات، وبعدها عند كل فتحة لأن الإذن محفوظ.
   *
   * فالحماية الوحيدة إن الواجهة **ماتناديش `register()`** إلا لو البناء كان
   * معاه الملف — وده اللي الاختبارين التاليين بيحرسوه.
   */
  it("الواجهة مابتناديش الإشعارات الأصلية إلا بعلم البناء", () => {
    // الحكم بعد شيل التعليقات: التعليق فوق الدالة بيسمّي العلم بالضرورة، فحارس
    // بيقرا الملف خامًا بيعدّي على كود شايل الشرط (نفس فخّ `Capacitor.Plugins`).
    const code = read("src/push/native.ts")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const m = /nativePushSupported\s*=\s*\(\)\s*=>([^;]+);/.exec(code);
    expect(m, "nativePushSupported مش موجودة").not.toBeNull();
    expect(m![1], "الشرط مش مربوط بعلم البناء — ده بيرجّع الكراش")
      .toMatch(/VITE_NATIVE_PUSH|NATIVE_PUSH_BUILD/);
  });

  /**
   * والحكم على **سلوك** خطوة الوظيفة مش على شكل نصّها: بناخد جسم `run` من
   * الـYAML ونشغّله بـ`sh` مرتين — مرة بملف سليم ومرة بـSecret فاضي — ونقرا
   * `$GITHUB_ENV`. علم بيتصدّر برّه فرع النجاح = حزمة بتكرّش.
   */
  it("علم الإشعارات بيتصدّر بس لما ملف Firebase يكون موجود", () => {
    const lines = wf().split("\n");
    const i = lines.findIndex((l) => l.includes("- name: إعداد Firebase"));
    expect(i, "خطوة Firebase مش موجودة").toBeGreaterThan(-1);
    const r = lines.findIndex((l, n) => n > i && l.trim() === "run: |");
    const body: string[] = [];
    for (let n = r + 1; n < lines.length; n++) {
      if (lines[n].trim() && !/^\s{10}/.test(lines[n])) break;
      body.push(lines[n].replace(/^\s{10}/, ""));
    }
    const script = body.join("\n");
    expect(script, "جسم الخطوة ما اتقراش").toContain("GITHUB_ENV");

    const gs = JSON.stringify({
      project_info: { project_id: "p" },
      client: [{ client_info: { android_client_info: { package_name: "com.datalife.raachat" } } }],
    });
    const run = (GS: string) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fb-"));
      fs.mkdirSync(path.join(dir, "mobile/android/app"), { recursive: true });
      const envFile = path.join(dir, "gh-env");
      fs.writeFileSync(envFile, "");
      const p = spawnSync("sh", ["-c", script], { cwd: dir, env: { ...process.env, GS, GITHUB_ENV: envFile }, encoding: "utf8" });
      return { out: p.stdout + p.stderr, env: fs.readFileSync(envFile, "utf8"), code: p.status };
    };

    const ok = run(gs);
    expect(ok.code, `الخطوة فشلت بملف سليم: ${ok.out}`).toBe(0);
    expect(ok.env, "الملف موجود ومع ذلك العلم ما اتصدّرش — الإشعارات هتفضل مقفولة")
      .toContain("VITE_NATIVE_PUSH=1");

    const none = run("");
    expect(none.code, `الخطوة فشلت بلا Secret: ${none.out}`).toBe(0);
    expect(none.env, "🔴 العلم اتصدّر بلا ملف Firebase — دي بالظبط الحزمة اللي بتكرّش")
      .not.toContain("VITE_NATIVE_PUSH");
  });

  // والترتيب هو المعنى: الواجهة بتتبني مرة واحدة، فلو خطوة Firebase اتحرّكت
  // تحتها العلم مايوصلش للبناء والإشعارات تتقفل في سكوت على حزمة معاها Firebase.
  it("خطوة Firebase قبل بناء الواجهة", () => {
    const s = cmds();
    const fb = s.indexOf("- name: إعداد Firebase");
    const web = s.indexOf("npx vite build");
    expect(fb).toBeGreaterThan(-1);
    expect(web).toBeGreaterThan(-1);
    expect(fb, "خطوة Firebase لازم تسبق بناء الواجهة عشان العلم يوصله").toBeLessThan(web);
  });

  // ولأن الملف بقى بيتكتب قبل `cap sync`، لازم فحص إنه لسه موجود بعده: لو
  // اختفى، الواجهة المبنية **فيها العلم** فبتنادي register على حزمة بلا
  // Firebase = نفس الكراش بحزمة شكلها سليمة.
  it("فحص إن إعداد Firebase باقي بعد cap sync", () => {
    const s = cmds();
    const sync = s.indexOf("cap sync android");
    const gradle = s.indexOf("assembleDebug");
    const check = s.indexOf("google-services.json اختفى");
    expect(check, "مفيش فحص إن الملف باقي بعد cap sync").toBeGreaterThan(-1);
    expect(check).toBeGreaterThan(sync);
    expect(check, "الفحص لازم قبل جريدل").toBeLessThan(gradle);
    // ومشروط بالعلم: بناء بلا Secret مالوش ملف، وده حالة صالحة مش فشل.
    const near = s.slice(check - 260, check);
    expect(near, "الفحص لازم يبقى مشروطًا بـVITE_NATIVE_PUSH").toMatch(/VITE_NATIVE_PUSH/);
  });
});

/**
 * مرونة جريدل على عطل المستودع.
 *
 * السبب (٢ ديسمبر ٢٠٢٦): بناءان ورا بعض سقطوا بـ`429 Too Many Requests` من
 * `repo.maven.apache.org` — ضغط على Maven Central من رنرات جيتهاب، **مالوش أي
 * علاقة بكودنا**. والعلاج طبقتان: كاش التبعيات (فأغلب البناءات ماتلمسش
 * المستودع)، وإعادة محاولة على العابر وحده (فبناء بعد تغيير ملفات جريدل
 * مايقعش على ضغطة لحظية).
 *
 * 🔴 والحكم هنا على **سلوك السكربت** مش على شكل نصّه: السؤال الحقيقي هو «هل
 * بيعيد على العابر ومابيعيدش على الفشل الحقيقي؟» — وحارس نصّي بيلاقي كلمة
 * `429` في الملف ويعدّي حتى لو المنطق مقلوب.
 */
describe("مرونة بناء جريدل على عطل المستودع", () => {
  const SCRIPT = path.join(ROOT, "scripts/gradle-retry.sh");

  /** بيشغّل السكربت في مجلد مؤقت بـ`gradlew` وهمي بيعدّ محاولاته و`sleep` بيسجّل. */
  function run(failOutput: string, failTimes: number) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gradle-retry-"));
    const bin = path.join(dir, "bin");
    fs.mkdirSync(bin);
    fs.writeFileSync(
      path.join(dir, "gradlew"),
      `#!/bin/sh\n` +
        `n=$(cat "$PWD/attempts" 2>/dev/null || echo 0); n=$((n+1)); echo "$n" > "$PWD/attempts"\n` +
        `if [ "$n" -le ${failTimes} ]; then echo ${JSON.stringify(failOutput)}; exit 1; fi\n` +
        `echo "BUILD SUCCESSFUL"\n`,
      { mode: 0o755 },
    );
    // بديل `sleep` عشان الاختبار مايستناش دقايق حقيقية — وبيسجّل كل انتظار،
    // فالحكم على **قد إيه استنى** مش على وجود كلمة في النصّ.
    fs.writeFileSync(path.join(bin, "sleep"), `#!/bin/sh\necho "$1" >> "${dir}/slept"\n`, {
      mode: 0o755,
    });
    const r = spawnSync("bash", [SCRIPT, "assembleDebug"], {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, RUNNER_TEMP: dir },
    });
    const f = (name: string) => path.join(dir, name);
    return {
      status: r.status,
      out: `${r.stdout}${r.stderr}`,
      attempts: Number(fs.readFileSync(f("attempts"), "utf8").trim()),
      slept: fs.existsSync(f("slept"))
        ? fs.readFileSync(f("slept"), "utf8").trim().split("\n").map(Number)
        : [],
    };
  }

  const R429 = "> Could not GET '…'. Received status code 429 from server: Too Many Requests";

  it("بيعيد المحاولة على 429 وبينجح", () => {
    const r = run(R429, 2);
    expect(r.status, r.out).toBe(0);
    expect(r.attempts, "لازم يوصل للمحاولة التالتة").toBe(3);
    expect(r.slept, "تراجع زمني متصاعد بين المحاولات").toEqual([60, 120]);
  });

  /** 🔴 الحارس الحقيقي: فشل بناء عادي **مايتعادش** — وإلا بنخفي سببه ٣ مرات. */
  it("مابيعيدش على فشل حقيقي في البناء", () => {
    const r = run("e: file.kt:12 Unresolved reference: foo", 99);
    expect(r.status, "لازم يفشل").not.toBe(0);
    expect(r.attempts, "محاولة واحدة بس على فشل مش عابر").toBe(1);
    expect(r.slept).toEqual([]);
  });

  /** 403 فشل تصريح مش ضغط — إعادته بتضيّع وقت بلا أمل. */
  it("مابيعيدش على 403", () => {
    const r = run("Received status code 403 from server: Forbidden", 99);
    expect(r.status).not.toBe(0);
    expect(r.attempts).toBe(1);
  });

  /** ومابيبلعش الفشل: عابر مستمر لازم يخرج بغير صفر بعد ما المحاولات تخلص. */
  it("بيفشل بعد ما المحاولات تخلص", () => {
    const r = run(R429, 99);
    expect(r.status).not.toBe(0);
    expect(r.attempts).toBe(3);
    expect(r.out, "اللوج لازم يتطبع عشان السبب يبان").toContain("429");
  });

  it("الوظيفة بتكاشّ تبعيات جريدل وبتمرّ على السكربت", () => {
    const s = read(".github/workflows/android.yml");
    expect(s, "بلا كاش كل تشغيلة بتنزّل كل حاجة من Maven Central").toMatch(
      /cache:\s*gradle/,
    );
    const code = s.replace(/^\s*#.*$/gm, "");
    expect(
      code,
      "مفيش نداء جريدل مباشر — كله يمرّ على السكربت وإلا نرجع نسقط على أول ضغطة",
    ).not.toMatch(/\.\/gradlew\s+\w/);
    expect(code.match(/gradle-retry\.sh/g) ?? [], "الـAPK والـAAB الاتنين").toHaveLength(2);
  });
});
