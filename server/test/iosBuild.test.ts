/**
 * مشروع iOS — الحوارس اللي مستحيل نجرّبها هنا بالبناء.
 *
 * بناء iOS محتاج Mac وXcode وCocoaPods، ومفيش منهم حاجة في بيئة Claude — فأول
 * بناء حقيقي بيحصل على جهاز داليا. يعني كل غلطة في الإعداد بتتكشف **هناك**،
 * وبعضها مابيتكشفش غير بعد الرفع للمتجر. فالحوارس دي بتمسك اللي ينفع يتمسك من
 * هنا: الملفات اللي `cap sync` **مابيكتبش فوقها** واللي غلطها صامت.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { firstPublicOrigin } from "../src/lib/senders.js";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

const PLIST = "mobile/ios/App/App/Info.plist";
const PBX = "mobile/ios/App/App.xcodeproj/project.pbxproj";
const CONFIG = "mobile/capacitor.config.ts";

describe("مشروع iOS", () => {
  /**
   * 🔴 جملة إذن ناقصة = **التطبيق بيقع** (crash) أول ما الميزة تتنادى — مش
   * إذن مرفوض، العملية بتموت. وآبل بتقرأ الجُمل دي في المراجعة.
   *
   * وقبل كده الجُمل كانت في ملف `mobile/ios-infoplist-snippet.xml` المفروض
   * حد ينقله بإيده — نفس نمط «ثابت محدش بينادیه»: الملف موجود، والمشروع
   * بيتبني من غيره، ومفيش حاجة تقول إنه ما اتطبّقش. دلوقتي هي في الملف
   * الحقيقي (و`cap sync` مابيكتبش فوقه) والحارس ده على مكانها الحقيقي.
   */
  const NEEDED = [
    "NSMicrophoneUsageDescription",
    "NSCameraUsageDescription",
    "NSContactsUsageDescription",
    "NSPhotoLibraryUsageDescription",
  ];

  it("جُمل الأذونات موجودة في Info.plist نفسه ومش فاضية", () => {
    const plist = read(PLIST);
    for (const key of NEEDED) {
      const m = new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(plist);
      expect(m, `${key} مش في ${PLIST}`).toBeTruthy();
      // الفاضية بتعدّي من فحص الوجود وبتوقّع التطبيق بالظبط زي الناقصة
      expect(m![1].trim().length, `${key} جملته فاضية`).toBeGreaterThan(10);
    }
  });

  it("مفيش ملف لصق يدوي للأذونات تاني", () => {
    // رجوعه معناه إن فيه مصدرَين للجملة الواحدة، وواحد منهم هيُنسى.
    expect(fs.existsSync(path.join(ROOT, "mobile/ios-infoplist-snippet.xml"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "mobile/android-manifest-snippet.xml"))).toBe(false);
  });

  /**
   * اسم الحزمة لازم يطابق `appId` — و`cap sync` **مابيعيدش التسمية** (نفس درس
   * أندرويد في ١٨ أكتوبر: `capacitor.config.ts` اتغيّر و`build.gradle`
   * و`strings.xml` فضلوا على placeholder). وبعد أول رفعة للمتجر الاسم
   * **مابيتغيّرش**: اسم تاني = تطبيق منفصل بلستة جديدة.
   */
  it("اسم الحزمة في مشروع Xcode مطابق لـ appId", () => {
    const appId = /appId:\s*"([^"]+)"/.exec(read(CONFIG))?.[1];
    expect(appId, "مفيش appId").toBeTruthy();
    const ids = [...read(PBX).matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map((m) =>
      m[1].trim(),
    );
    expect(ids.length, "مفيش PRODUCT_BUNDLE_IDENTIFIER في المشروع").toBeGreaterThan(0);
    for (const id of ids) expect(id, `اسم حزمة مختلف عن ${appId}`).toBe(appId);
  });

  it("اسم التطبيق المعروض عربي ومطابق لـ appName", () => {
    const appName = /appName:\s*"([^"]+)"/.exec(read(CONFIG))?.[1];
    expect(appName).toBeTruthy();
    expect(read(PLIST)).toContain(`<string>${appName}</string>`);
  });

  /**
   * 🔴 `iosScheme: "https"` ممنوع — **بيترفض في سكوت**.
   *
   * قريت `CAPInstanceDescriptor.swift` في `@capacitor/ios`: `normalize()`
   * بتقبل سكيمة مخصّصة بشرط `WKWebView.handlesURLScheme(scheme) == false`،
   * و`https` الـWebView بيتعامل معاها أصلًا فالشرط بيفشل والقيمة بترجع
   * للافتراضي `capacitor`. يعني اللي يكتب السطر ده بيفتكر إن أصل التطبيق
   * `https://localhost` زي أندرويد، والحقيقة `capacitor://localhost` —
   * فيضبط CORS على الأصل الغلط وكل طلب يترفض و**مفيش ولا خطأ يقول السبب**.
   */
  it("مفيش iosScheme مكتوبة في إعداد Capacitor", () => {
    const cfg = read(CONFIG).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(cfg, "iosScheme بتترفض في سكوت — الأصل بيفضل capacitor://localhost").not.toMatch(
      /iosScheme/,
    );
  });

  /**
   * 🔴 الفحص الحاسم — على **السلوك** مش على نصّ ملف:
   *
   * أصل iOS لازم يتضاف لـ`CORS_EXTRA` (وإلا كل طلب وكل سوكت من التطبيق
   * يترفض والتطبيق يبان شغّالًا بلا ولا رسالة). و`APP_URL` الفاضي بياخد أول
   * أصل **غير محلّي** من القايمة — فلو `firstPublicOrigin` ماعدّتش
   * `capacitor://localhost`، كل إيميل تحقق لكل المستخدمين رابطه يبقى
   * `capacitor://localhost` واللوجو مايظهرش. ده بالظبط العطل اللي حصل مع
   * `https://localhost` بتاعة أندرويد.
   */
  it("أصل iOS بيتعدّى في firstPublicOrigin فمابيبقاش APP_URL", () => {
    const list = "https://app.raachateg.com,https://admin.raachateg.com,https://localhost,capacitor://localhost";
    expect(firstPublicOrigin(list)).toBe("https://app.raachateg.com");
    // ولو الأصل المحلي اتحطّ في الأول (الغلطة الطبيعية) لسه بيتعدّى
    expect(firstPublicOrigin("capacitor://localhost,https://app.raachateg.com")).toBe(
      "https://app.raachateg.com",
    );
    // ومابيتخدعش باسم مضيف بيبدأ بـlocalhost
    expect(firstPublicOrigin("capacitor://localhost.evil.com,https://app.raachateg.com")).toBe(
      "capacitor://localhost.evil.com",
    );
  });

  /**
   * 🔴 أيقونة المتجر — تلات طرق للسقوط، كلها بعد الرفع:
   *
   * 1. **قناة شفافية**: آبل بترفض الحزمة («can't be transparent») — وقالب
   *    Capacitor بيجي RGB فالغلطة بتحصل لما حد يحطّ لوجو PNG عادي بـalpha.
   * 2. **مقاس غير ١٠٢٤×١٠٢٤**: نفس الرفض.
   * 3. **أيقونة القالب نفسها** (مربع **أبيض** فاضي): بتعدّي الرفع عادي،
   *    وبتظهر في المتجر وعلى شاشة كل مستخدم — عطل صامت بالكامل.
   *
   * والبصمة تحت هي بصمة أيقونة القالب بالظبط، فأي أيقونة حقيقية بتعدّي —
   * الحارس مابيثبّتش أيقونة معيّنة (تبديلها بنسخة أحدّ لازم يفضل ممكنًا).
   */
  it("أيقونة المتجر ١٠٢٤ بلا شفافية ومش أيقونة القالب", () => {
    const p = "mobile/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png";
    const buf = fs.readFileSync(path.join(ROOT, p));
    expect(buf.subarray(12, 16).toString("ascii"), "مش PNG").toBe("IHDR");
    expect(buf.readUInt32BE(16), "العرض لازم ١٠٢٤").toBe(1024);
    expect(buf.readUInt32BE(20), "الارتفاع لازم ١٠٢٤").toBe(1024);
    // نوع اللون: ٤ و٦ فيهم alpha — وآبل بترفض أيقونة المتجر بشفافية
    expect([4, 6], "الأيقونة فيها قناة شفافية").not.toContain(buf[25]);

    const sha = createHash("sha256").update(buf).digest("hex");
    expect(sha, "دي أيقونة قالب Capacitor البيضا — مش لوجو رع شات").not.toBe(
      "29e4777e319de3ee5a52c3a8004ec19d0568414004257e36d7c94a077d71c93b",
    );
  });

  /**
   * ناتج البناء مايدخلش git: `App/App/public` فيه بناء الواجهة (وجوّاه عنوان
   * الـAPI)، و`capacitor.config.json` بيتولّد من `capacitor.config.ts`.
   * المصدر الواحد لازم يفضل واحدًا.
   */
  it("ناتج البناء والإعداد المولَّد متجاهلين في git", () => {
    const ig = read("mobile/ios/.gitignore");
    for (const p of ["App/App/public", "App/Pods", "App/build", "App/App/capacitor.config.json"]) {
      expect(ig, `${p} مش متجاهل`).toContain(p);
    }
  });

  /**
   * 🔴 خطوات بناء iOS في `docs/mobile-stores.md` هي **الأداة الوحيدة** للبناء
   * ده — مفيش ماك هنا، فالملف ده بيقوم مقام الوظيفة. وخطوة ناقصة فيه بتوقّع
   * البناء على جهاز داليا وأنا مش شايف.
   *
   * وده حصل فعلًا (اتصلح ٢٤ نوفمبر ٢٠٢٦): `npm ci` بتاعة **الجذر** كانت
   * ناقصة، والقسم بيبدأ بـ`cd mobile && npm ci` — فـ`npx vite build` اللي
   * بعدها بيقع على تبعيات مش موجودة، لأن بناء الواجهة من الجذر.
   *
   * والحارس **مشروط بالوظيفة**: بيتأكد الأول إن `android.yml` لسه ماشي على
   * نفس الترتيب (جذر ثم mobile)، فلو الترتيب اتغيّر يومًا الفحص يسقط ويقول إن
   * الفرضية اتغيّرت بدل ما يفضل بيحرس خطوة بقت غلط (درس `OUR_DOMAINS`).
   */
  /**
   * 🔴 أول أرشيف حقيقي وقع على ده (٢٤ نوفمبر ٢٠٢٦): `Podfile` و`project.pbxproj`
   * كانا على **iOS 14.0**، وXcode الحالي بيرفض أي رقم أقلّ من الحدّ اللي في الـSDK
   * نفسه — فالبناء بيقع بـ٩ أخطاء، سطر واحد مكرَّر على كل حزمة:
   * «IPHONEOS_DEPLOYMENT_TARGET is set to 14.0, but the range of supported…».
   *
   * والرقم ده **مش قابل للتخمين من هنا** (مفيش ماك ولا SDK في بيئة Claude)،
   * ومصدره `MinimumDeploymentTarget` في `SDKSettings.plist` بتاعة الـSDK —
   * متقاس على جهاز المالكة يوم ٢٤ نوفمبر ٢٠٢٦ = **15.0**.
   *
   * فالحارس على حاجتين: **التطابق** بين الملفين (اللي اختلافه بيطلّع نفس عائلة
   * الأخطاء دي بين التطبيق والـPods)، و**ألّا ينزل** تحت الحدّ المقيس. ولو Xcode
   * أحدث رفع الحدّ يومًا، يُرفع الرقمان في الملفين **ومعاهم `MIN_IOS` هنا** —
   * الاختبار بيسقط وقتها ويقول إن الفرضية اتغيّرت، مش بيعدّي في سكوت.
   */
  /**
   * 🔴 إضافات Podfile لازم تطابق `mobile/package.json`.
   *
   * `cap sync ios` بيعيد كتابة كتلة `capacitor_pods` من `node_modules`، فالملف
   * المحفوظ في git بيقدر يفضل **قديمًا** من غير ما حد ياخد باله — ولا البناء
   * ولا الاختبارات بيشوفوه، لأن أي واحد بيبني بيعمل `cap sync` الأول فيتصلّح
   * عنده محليًا.
   *
   * وده حصل فعلًا: `@capacitor-community/contacts` اتشالت من `package.json`
   * في ٢ ديسمبر ٢٠٢٦ (لما اتكتبت إضافة جهات الاتصال المحلية لأندرويد)،
   * و`CapacitorCommunityContacts` فضلت في Podfile. والأثر إن أي clone جديد
   * بيعمل `pod install` من غير `cap sync` **بيفشل** — المسار مابقاش موجود.
   */
  it("🔴 إضافات Podfile مطابقة لتبعيات mobile/package.json", () => {
    const deps = Object.keys(
      (JSON.parse(read("mobile/package.json")) as { dependencies?: Record<string, string> })
        .dependencies ?? {},
    );
    const podfile = read("mobile/ios/App/Podfile");
    // كل `:path => '../../node_modules/<اسم الحزمة>'` في كتلة الإضافات
    const wanted = [...podfile.matchAll(/node_modules\/(@[\w.-]+\/[\w.-]+)'/g)].map((m) => m[1]);
    expect(wanted.length, "مفيش ولا إضافة في Podfile — الاستخراج باظ").toBeGreaterThan(2);

    // `@capacitor/ios` بتخدم Capacitor وCapacitorCordova، فهي متوقَّعة مرتين
    const missing = [...new Set(wanted)].filter((p) => !deps.includes(p));
    expect(
      missing,
      `Podfile بيطلب حزمًا مش في mobile/package.json — أي clone جديد هيفشل في pod install: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("نسخة iOS الأدنى متطابقة في Podfile وproject.pbxproj ومش تحت الحدّ المقيس", () => {
    const MIN_IOS = [15, 0];
    const parse = (v: string) => v.split(".").map((n) => parseInt(n, 10));
    const below = (v: number[], min: number[]) =>
      (v[0] ?? 0) < min[0] || ((v[0] ?? 0) === min[0] && (v[1] ?? 0) < (min[1] ?? 0));

    const podfile = read("mobile/ios/App/Podfile");
    const pod = podfile.match(/^IOS_MIN = '([\d.]+)'/m);
    expect(pod, "مفيش ثابت IOS_MIN في Podfile").not.toBeNull();
    const podVersion = pod![1];

    expect(podfile, "platform لازم ياخد IOS_MIN مش رقمًا مكتوبًا").toMatch(
      /^platform :ios, IOS_MIN$/m,
    );

    /**
     * 🔴 سطر `platform` وحده **مش كفاية**: كل حزمة بتعلن نسختها في podspec
     * بتاعها وبتتغلّب عليه، و`assertDeploymentTarget` بتاعة Capacitor بترفع
     * لـ14.0 وبس. فمن غير حلقة في `post_install` بترفع كل إعدادات مشروع الـPods،
     * البناء بيقع بخطأ مكرَّر على كل حزمة — وده اللي حصل فعلًا في ٢٤ نوفمبر.
     */
    const after = podfile.slice(podfile.indexOf("post_install"));
    expect(after, "مفيش post_install في Podfile").not.toBe("");
    expect(
      after,
      "post_install لازم يرفع IPHONEOS_DEPLOYMENT_TARGET لكل الحزم — سطر platform وحده مابيكفيش",
    ).toMatch(/IPHONEOS_DEPLOYMENT_TARGET'\]\s*=\s*IOS_MIN/);
    expect(after, "الرفع لازم يبقى مشروطًا عشان ماينزّلش حزمة محتاجة أحدث").toContain(
      "< IOS_MIN.to_f",
    );

    const pbx = read(PBX);
    const targets = [...pbx.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+);/g)].map((m) => m[1]);
    expect(targets.length, "مفيش IPHONEOS_DEPLOYMENT_TARGET في المشروع").toBeGreaterThan(0);

    for (const t of targets) {
      expect(t, `المشروع على ${t} وPodfile على ${podVersion} — لازم يتطابقوا`).toBe(podVersion);
    }
    expect(
      below(parse(podVersion), MIN_IOS),
      `نسخة iOS الأدنى ${podVersion} تحت الحدّ المقيس ${MIN_IOS.join(".")} — البناء هيقع على Xcode الحالي`,
    ).toBe(false);
  });

  /**
   * 🔴 دورة حياة UIScene — التطبيق **وقع فعلًا** عند الإقلاع من غيرها.
   *
   * بناء 2.1.2 (1) على آيفون حقيقي (iOS 27.2) مات لحظة الفتح بـ
   * `EXC_BREAKPOINT` جوّه `_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`:
   * آبل بتفرض تبنّي الـUIScene على أي تطبيق مبنيّ بـSDK بتاع iOS 26+، واللي
   * مابيتبنّاهاش **بيتقتل** مش بيتحذّر. وقالب Capacitor 7 مافيهوش الإعداد ده
   * خالص، والبناء بينجح وبيترفع وبيعدّي الفحوص — والعطل مابيبانش غير على جهاز.
   *
   * التبنّي تلات حاجات لازم تبقى **كلها** موجودة، وكل واحدة فيهم غلطها صامت:
   *  - `UIApplicationSceneManifest` في Info.plist (من غيره الكراش يرجع)
   *  - `SceneDelegate` بيبني النافذة (من غيره شاشة فاضية)
   *  - `configurationForConnecting` في AppDelegate (من غيرها الـdelegate
   *    مابيتوصّلش خالص)
   *
   * 🔴 والرابعة أخبث من التلاتة: **الملف لازم يبقى مسجَّلًا في `project.pbxproj`
   * جوّه مرحلة Sources**. ملف Swift مش في المرحلة دي **مابيتبنيش**، فالكلاس
   * اللي الـplist بيشاور عليه مايبقاش موجود — والملف قاعد في الريبو شكله تمام،
   * و`cap sync` مابيسجّلهوش، ومفيش ولا تحذير في البناء.
   */
  it("🔴 دورة حياة UIScene متبنّاة بالكامل والـSceneDelegate مسجَّل في مرحلة Sources", () => {
    const plist = read(PLIST);
    const scene = plist.match(
      /<key>UIApplicationSceneManifest<\/key>\s*<dict>([\s\S]*?)<key>UISceneDelegateClassName<\/key>\s*<string>([^<]+)<\/string>/,
    );
    expect(
      scene,
      "مفيش UIApplicationSceneManifest في Info.plist — التطبيق هيقع عند الإقلاع على iOS 26+",
    ).toBeTruthy();
    const delegateClass = scene![2].trim();
    expect(
      delegateClass,
      `UISceneDelegateClassName = ${delegateClass} — لازم ينتهي بـ.SceneDelegate وإلا الكلاس مالوش وجود`,
    ).toMatch(/\.SceneDelegate$/);

    // الكلاس المكتوب في الـplist هو اللي لازم يتبني فعلًا — بالاسم مش بالتخمين.
    const className = delegateClass.split(".").pop()!;
    const swift = `mobile/ios/App/App/${className}.swift`;
    expect(
      fs.existsSync(path.join(ROOT, swift)),
      `الـplist بيشاور على ${delegateClass} وملف ${swift} مش موجود`,
    ).toBe(true);
    const sd = read(swift);
    expect(sd, `${swift} لازم يكون UIWindowSceneDelegate`).toMatch(/UIWindowSceneDelegate/);
    expect(
      sd,
      `${swift} لازم يبني rootViewController — من غيره الشاشة بتطلع فاضية`,
    ).toMatch(/CAPBridgeViewController/);

    const app = read("mobile/ios/App/App/AppDelegate.swift");
    expect(
      app,
      "مفيش configurationForConnecting في AppDelegate — الـSceneDelegate مابيتوصّلش والشاشة تطلع فاضية",
    ).toMatch(/configurationForConnecting/);
    expect(app, "configurationForConnecting لازم تشاور على نفس الكلاس").toMatch(
      new RegExp(`delegateClass\\s*=\\s*${className}\\.self`),
    );

    // 🔴 الفحص الحاسم: المرحلة بتتاخد **بحدودها** مش بنافذة بايتات، وبيتأكد إن
    // الملف جوّاها — مش إن اسمه موجود في أي مكان في الـpbxproj (الاسم بيبان في
    // PBXFileReference كمان، وده **مابيبنيش الملف**).
    const pbx = read(PBX);
    const from = pbx.indexOf("/* Begin PBXSourcesBuildPhase section */");
    const to = pbx.indexOf("/* End PBXSourcesBuildPhase section */");
    expect(from, "الفرضية اتغيّرت: مفيش PBXSourcesBuildPhase في المشروع").toBeGreaterThan(-1);
    expect(to).toBeGreaterThan(from);
    const sources = pbx.slice(from, to);
    expect(
      sources,
      `${className}.swift مش في مرحلة Sources — الملف موجود في الريبو ومش بيتبني، والكلاس اللي في الـplist مالوش وجود وقت التشغيل`,
    ).toMatch(new RegExp(`${className}\\.swift in Sources`));

    // وكل ملف في مرحلة Sources لازم يكون له PBXBuildFile فعلًا، وإلا Xcode
    // بيرفض يفتح المشروع. (المعرّف الأول في الكتلة هو المرحلة نفسها مش ملفًا،
    // فبنقرا من قايمة `files = ( … )` وحدها.)
    const list = sources.match(/files = \(([\s\S]*?)\);/);
    expect(list, "مفيش قايمة files في مرحلة Sources").toBeTruthy();
    const ids = [...list![1].matchAll(/([0-9A-F]{24}) \/\*/g)].map((m) => m[1]);
    expect(ids.length, "مفيش ولا ملف في مرحلة Sources").toBeGreaterThan(1);
    for (const id of ids) {
      expect(
        pbx,
        `المعرّف ${id} في مرحلة Sources ومفيش له PBXBuildFile — Xcode مش هيفتح المشروع`,
      ).toMatch(new RegExp(`${id} /\\* [^*]+ \\*/ = \\{isa = PBXBuildFile`));
    }
  });

  /**
   * 🔴 `DEVELOPMENT_TEAM` لازم يكون في الريبو، مش في نسخة الماك وحدها.
   *
   * Xcode بيكتبه محليًّا أول ما تختاري الفريق، فبيفضل **تعديلًا غير مرفوع** —
   * وده بالظبط اللي حصل في ١٣ ديسمبر ٢٠٢٦: `git pull` اتعطّل عليه، ولو اتشال
   * عشان الـpull يعدّي كان التوقيع بيقع («Signing requires a development team»)
   * ويتعاد اختياره بالإيد في كل clone.
   *
   * والقيمة **مش سرًّا** — مُعرّف فريق ظاهر في أي حزمة موقَّعة وفي App Store
   * Connect. إنما لازم تكون **واحدة في الإعدادين**: فريق مختلف معناه إن اسم
   * الحزمة `com.datalife.raachat` مش مسجَّلًا له، فالتوقيع يترفض.
   */
  it("🔴 فريق التوقيع مكتوب في مشروع Xcode وواحد في الإعدادين", () => {
    const teams = [...read(PBX).matchAll(/DEVELOPMENT_TEAM = ([A-Z0-9]+);/g)].map((m) => m[1]);
    expect(
      teams.length,
      "مفيش DEVELOPMENT_TEAM في مشروع Xcode — التوقيع هيقع على أي clone جديد",
    ).toBe(2);
    expect(new Set(teams).size, `فريقان مختلفان في المشروع: ${teams.join(" · ")}`).toBe(1);
  });

  it("خطوات آبل في التوثيق بتبني الجذر قبل الواجهة — زي وظيفة أندرويد", () => {
    const wf = read(".github/workflows/android.yml");
    const wRoot = wf.indexOf("\n          npm ci");
    const wVite = wf.indexOf("npx vite build");
    const wMobile = wf.indexOf("working-directory: mobile");
    expect(wRoot, "الفرضية اتغيّرت: مفيش npm ci على الجذر في الوظيفة").toBeGreaterThan(-1);
    expect(wVite, "الفرضية اتغيّرت: مفيش npx vite build في الوظيفة").toBeGreaterThan(wRoot);
    expect(wMobile, "الفرضية اتغيّرت: الوظيفة بتبني mobile قبل الواجهة").toBeGreaterThan(wVite);

    const doc = read("docs/mobile-stores.md");
    const from = doc.indexOf("## ٤)");
    const to = doc.indexOf("## ٥)");
    expect(from, "قسم آبل مش موجود في التوثيق").toBeGreaterThan(-1);
    expect(to, "مفيش قسم بعد قسم آبل — الحدّ مش معروف").toBeGreaterThan(from);

    const section = doc.slice(from, to);
    const steps = [...section.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1].trim());
    expect(steps.length, "مفيش أوامر في قسم آبل").toBeGreaterThan(4);

    expect(steps[0], "أول خطوة لازم npm ci على الجذر — بلا cd").toBe("npm ci");

    const vite = steps.findIndex((s) => s.includes("npx vite build"));
    expect(vite, "مفيش بناء واجهة في خطوات آبل").toBeGreaterThan(0);
    for (const v of ["VITE_API_URL", "VITE_SITE_URL", "VITE_PUBLIC_SITE"]) {
      expect(steps[vite], `${v} ناقص من بناء الواجهة`).toContain(v);
    }

    const mobileCi = steps.findIndex((s) => s.includes("mobile") && s.includes("npm ci"));
    expect(mobileCi, "مفيش npm ci لـmobile").toBeGreaterThan(0);
    expect(mobileCi, "تبعيات mobile لازم بعد الجذر").toBeGreaterThan(0);

    const sync = steps.findIndex((s) => s.includes("cap sync ios"));
    expect(sync, "مفيش cap sync ios").toBeGreaterThan(vite);
  });
});

/**
 * 🔴 حارس حزمة iOS قبل الأرشفة — `scripts/check-ios-build.sh`.
 *
 * وظيفة أندرويد بتفشل لو `VITE_API_URL` ناقص أو فيه مسار. و**iOS بيتبني على
 * الماك بالإيد**، فنسيان المتغيّر بيطلّع **بناء الديمو**: التطبيق يتثبّت ويفتح
 * ويشتغل ببيانات تجريبية، **بلا ولا نداء شبكة وبلا ولا خطأ**، ويتصدّر للمتجر
 * كده. نفس عطل الـAPK في ١٨ أكتوبر ٢٠٢٦، بلا الحارس اللي منعه.
 *
 * والفرق **متقاس** (١٢ ديسمبر ٢٠٢٦) مش مفترَضًا: بناء الديمو فيه **صفر** ملف
 * بيحوي عنوان الـAPI وبناء وضع الـAPI فيه **واحد**، لأن Vite بيحقن
 * `import.meta.env.VITE_API_URL` حرفيًّا في الحزمة (`src/api/client.ts`).
 *
 * والحكم هنا على **سلوك السكربت** مش على شكل نصّه: بيتشغّل بـ`bash` على شجرة
 * ملفات مؤقتة — نفس نمط `deployPrune` و`turnCheck` و`backupDrive`.
 */
describe("حارس حزمة iOS قبل الأرشفة", () => {
  const SCRIPT = "scripts/check-ios-build.sh";
  const ORIGIN = "https://api.raachateg.com";

  /** شجرة ماك مصغّرة: الوظيفة والإعداد ومشروع Xcode والحزمة المتزامنة. */
  const tree = (
    over: { bundle?: string; pbxBundle?: string; version?: string; build?: number; api?: boolean; synced?: boolean } = {},
  ) => {
    const {
      bundle = "com.datalife.raachat",
      pbxBundle = bundle,
      version = "2.1.2",
      build = 3,
      api = true,
      synced = true,
    } = over;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ios-guard-"));
    const put = (rel: string, body: string) => {
      fs.mkdirSync(path.join(dir, path.dirname(rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), body);
    };
    put("scripts/check-ios-build.sh", read(SCRIPT));
    put(".github/workflows/android.yml",
      `          VITE_API_URL: \${{ inputs.api_url || vars.MOBILE_API_URL || '${ORIGIN}' }}\n`);
    put("mobile/capacitor.config.ts", `  appId: "${bundle}",\n`);
    put("mobile/ios/App/App.xcodeproj/project.pbxproj",
      `\t\t\t\tCURRENT_PROJECT_VERSION = ${build};\n` +
      [0, 1].map(() =>
        `\t\t\t\tMARKETING_VERSION = ${version};\n\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = ${pbxBundle};\n`).join(""));
    if (synced) {
      put("mobile/ios/App/App/public/index.html", "<html></html>");
      // بناء الديمو مافيهوش العنوان خالص — ده الفرق الوحيد بين الحالتين
      put("mobile/ios/App/App/public/assets/index-abc123.js",
        api ? `const A="${ORIGIN}";export{A};` : `const A="";export{A};`);
    }
    return dir;
  };

  const run = (dir: string) => {
    const r = spawnSync("bash", [path.join(dir, "scripts/check-ios-build.sh")], { encoding: "utf8" });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };

  it("حزمة وضع الـAPI بتعدّي", () => {
    const r = run(tree());
    expect(r.out).toContain("جاهزة للأرشفة");
    expect(r.code, r.out).toBe(0);
  });

  /**
   * 🔴 رقم بناء مستهلَك = أرشيف بيخلص والرفع بيقع **بعده**، والدورة كلها تتعاد
   * على ماك داليا. وبناءا `2.1.2 (1)` و`2.1.2 (2)` اترفعوا فعلًا في ١٣ ديسمبر
   * ٢٠٢٦، فالرقمان بقوا معروفين من الريبو ومينفعش يفضلوا «تذكير» — نفس منطق
   * `PLAY_MIN_VERSION_CODE`. و`UPLOADED_IOS_BUILD` يتحدّث بعد كل رفعة ناجحة.
   */
  it("🔴 رقم بناء مستهلَك لنفس النسخة بيترفض قبل الأرشفة مش بعد الرفع", () => {
    const r = run(tree({ build: 2 }));
    expect(r.out).toMatch(/رقم البناء 2 مستهلَك/);
    expect(r.code, r.out).not.toBe(0);
    // ونسخة أعلى بنفس رقم البناء مسموحة — السقف على النسخة اللي اترفعت وحدها.
    const ok2 = run(tree({ version: "2.1.3", build: 1 }));
    expect(ok2.out, ok2.out).toContain("جاهزة للأرشفة");
    expect(ok2.code, ok2.out).toBe(0);
  });

  it("🔴 بناء الديمو بيترفض ويتسمّى", () => {
    const r = run(tree({ api: false }));
    expect(r.code, "بناء الديمو عدّى — ده اللي بيوصل للمتجر بلا نداء شبكة").not.toBe(0);
    expect(r.out).toContain("بناء ديمو");
  });

  it("اسم حزمة مختلف عن اللستة المنشورة بيترفض", () => {
    const r = run(tree({ pbxBundle: "com.raachateg.app" }));
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("اسم الحزمة");
  });

  it("نسخة مش أعلى من المنشورة بتترفض قبل الرفع مش بعده", () => {
    const r = run(tree({ version: "1.7" }));
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("MARKETING_VERSION");
  });

  it("المزامنة اللي ما حصلتش بتتسمّى", () => {
    const r = run(tree({ synced: false }));
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("cap sync ios");
  });

  /** مقارنة نسخ ترتيبية: أول جزء مختلف هو اللي بيحكم (زي awk في السكربت). */
  const cmpVer = (a: string, b: string) => {
    const [x, y] = [a.split(".").map(Number), b.split(".").map(Number)];
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] ?? 0) - (y[i] ?? 0);
      if (d !== 0) return d;
    }
    return 0;
  };

  it("🔴 PUBLISHED_IOS ماينزلش تحت اللي آبل أكّدته", () => {
    // ١٣ ديسمبر ٢٠٢٦: الحارس كان مكتوبًا فيه `1.7` من ملاحظة قديمة، فقارن
    // `1.8 > 1.7` وطلّع ✅ **كاذبة**، وآبل رفضت الرفع بـ«previously approved
    // version [2.0.2]». فالرقم ده بيتقاس من آبل مش من الذاكرة، والسطر ده
    // بيمنع إنه يرجع لورا تاني لو حد «صلّحه» بالتخمين.
    const APPLE_CONFIRMED = "2.0.2"; // من رسالة Validate نفسها
    const pub = /PUBLISHED_IOS="([\d.]+)"/.exec(read(SCRIPT));
    expect(pub, "مفيش PUBLISHED_IOS في السكربت").not.toBeNull();
    expect(
      cmpVer(pub![1], APPLE_CONFIRMED) >= 0,
      `PUBLISHED_IOS (${pub![1]}) أقل من اللي آبل أكّدته (${APPLE_CONFIRMED})`,
    ).toBe(true);
  });

  it("🔴 النسخة المنشورة في السكربت = اللي في مشروع Xcode ناقص واحدة على الأقل", () => {
    // سقف قديم معناه إن رفعة برقم مستهلَك **تعدّي من الحارس** وآبل ترفضها بعد
    // الرفع — نفس درس `PLAY_MIN_VERSION_CODE`. فالسطر ده بيربط الاتنين.
    const s = read(SCRIPT);
    const pub = /PUBLISHED_IOS="([\d.]+)"/.exec(s);
    expect(pub, "مفيش PUBLISHED_IOS في السكربت").not.toBeNull();
    const mv = /MARKETING_VERSION = ([\d.]+);/.exec(read(PBX));
    expect(mv, "مفيش MARKETING_VERSION في مشروع Xcode").not.toBeNull();
    // 🔴 المقارنة **ترتيبية**: أول جزء مختلف هو اللي بيحكم — زي awk اللي في
    // السكربت نفسه بالظبط. النسخة الأولى من السطر ده كانت «كل جزء أكبر أو
    // يساوي، وواحد على الأقل أكبر»، وهي بترفض `2.1.2` مقابل `1.9` **وهي
    // أعلى فعلًا** (لأن 1 < 9 في الجزء التاني). العطل ده بان في تجربة
    // ارتداد، مش في تشغيل عادي — لأنه بالصدفة بيدّي نتيجة صح على
    // `2.1.2` مقابل `2.0.2`.
    expect(cmpVer(mv![1], pub![1]) > 0, `نسخة المشروع ${mv![1]} لازم تكون أعلى من المنشورة ${pub![1]}`).toBe(true);
  });

  it("خطوة الفحص مكتوبة في التوثيق قبل الأرشفة", () => {
    const doc = read("docs/mobile-stores.md");
    const from = doc.indexOf("## ٤)");
    const to = doc.indexOf("## ٥)");
    const section = doc.slice(from, to);
    expect(section, "خطوة الحارس مش في قسم آبل — حارس محدش بيشغّله مابيحرسش").toContain(SCRIPT);
    expect(section.indexOf(SCRIPT), "الحارس لازم يبقى بعد cap sync").toBeGreaterThan(
      section.indexOf("cap sync ios"));
  });
});
