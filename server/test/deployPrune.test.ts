/**
 * حوارس على **تنضيف القرص في سكربت النشر** — السيرفر مشترك مع مشاريع تانية،
 * والفرق بين «تنضيف» و«مسح شغل حد تاني» هو فلتر واحد في سطر واحد.
 *
 * ليه اختبار على شكل سكربت: الأوامر دي بتشتغل على السيرفر بس، فمفيش طريقة
 * نفحصها بيها هنا — إنما **الفلاتر** هي كل الحماية، ولو حد شالها بالغلط
 * (أو زوّد `-a` عشان «ينضّف أكتر») التأثير بيبان على مشروع تاني مش علينا،
 * وممكن محدش ياخد باله. فالاختبار بيثبّت النص نفسه.
 *
 * والترتيب محمي كمان: التنضيف **بعد** فحص الصحة — لو النشرة فشلت لازم الصورة
 * القديمة تفضل موجودة عشان نرجع لها.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
const sh = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");

/** سطور الأوامر الفعلية بس — من غير التعليقات (اللي فيها كلام عن `-a` بالمنع) */
const code = sh
  .split("\n")
  .filter((l) => !l.trim().startsWith("#"))
  .join("\n");

/**
 * `-a` بأي شكل — **بما فيه المدموج** زي `-af`.
 * أول نسخة من الاختبار كانت `/\s-a\b/`، و`-af` **عدّت منها** لأن الحدّ `\b`
 * بيفشل والحرف اللي بعد `a` حرف. و`-af` هو بالظبط الشكل اللي حد هيكتبه لو
 * حاول «ينضّف أكتر» — يعني الحارس كان بيحمي من الشكل اللي محدش بيكتبه.
 */
const HAS_ALL = /(?:^|\s)-[a-zA-Z]*a[a-zA-Z]*(?=\s|$)|--all\b/;

describe("تنضيف القرص في سكربت النشر", () => {
  it("تنضيف الصور محدود بوسم رع شات — مش صور المشاريع التانية", () => {
    const line = code.split("\n").find((l) => l.includes("docker image prune"));
    expect(line, "سطر تنضيف الصور مش موجود").toBeTruthy();
    expect(line, "فلتر الوسم اتشال = بنمسح صور مشاريع تانية معلّقة")
      .toMatch(/--filter\s+label=project=rachat/);
    expect(line, "`-a` بيشيل الصور الموسومة غير المستخدمة كمان (مشاريع تانية موقوفة)")
      .not.toMatch(HAS_ALL);
  });

  it("الوسم اللي الفلتر بيعتمد عليه موجود فعلًا في الـ Dockerfiles", () => {
    // من غير الوسم، الفلتر مايطابقش ولا صورة — فالتنضيف يبقى بلا أثر **في سكوت**
    for (const f of ["server/Dockerfile", "Dockerfile.web"]) {
      expect(fs.readFileSync(path.join(ROOT, f), "utf8"), `${f} مفيهوش LABEL project=rachat`)
        .toMatch(/^LABEL project=rachat$/m);
    }
  });

  it("تنضيف كاش البناء على الأقدم من أسبوع بس — والكاش الحديث يفضل للمشاريع التانية", () => {
    const line = code.split("\n").find((l) => l.includes("docker builder prune"));
    expect(line, "سطر تنضيف كاش البناء مش موجود — القرص بيزيد ~١٫٥ جيجا كل نشرة").toBeTruthy();
    expect(line, "بدون `until` بننضّف كاش المشاريع التانية الحديث وبناؤها يبدأ من الصفر")
      .toMatch(/--filter\s+until=\d+h/);
    expect(line, "`-a` بيشيل الكاش المستخدَم كمان — كل بناء بعده من الصفر")
      .not.toMatch(HAS_ALL);
  });

  it("التنضيف كله **بعد** فحص الصحة (عشان الرجوع يفضل ممكن لو النشرة فشلت)", () => {
    const health = code.indexOf("/health");
    const img = code.indexOf("docker image prune");
    const cache = code.indexOf("docker builder prune");
    expect(health).toBeGreaterThan(-1);
    expect(img, "تنضيف الصور قبل فحص الصحة = مفيش صورة نرجع لها").toBeGreaterThan(health);
    expect(cache, "تنضيف الكاش قبل فحص الصحة").toBeGreaterThan(health);
  });

  it("والاتنين جوه حارس `PRUNE` عشان `PRUNE=0` يتخطّاهم فعلًا", () => {
    const i = code.indexOf('"${PRUNE:-1}"');
    expect(i, "حارس PRUNE مش موجود").toBeGreaterThan(-1);
    expect(code.indexOf("docker image prune")).toBeGreaterThan(i);
    expect(code.indexOf("docker builder prune")).toBeGreaterThan(i);
  });
});

/**
 * اختيار اللي يتبني: `site/` ما يبنيش حاجة.
 *
 * 🔴 الموقع التعريفي ملفات ثابتة نجنكس بيقراها من نسخة الريبو — مش جوه أي
 * صورة. والشرط في السكربت «أي حاجة برّه server/ و docs/ و *.md → ابنِ caddy»،
 * فمن غير استثناء `site/` أي تعديل كلمة في الموقع بيعيد بناء الواجهة كلها:
 * دقايق، و~٥ جيجا كاش على سيرفر مشترك، **بلا أي أثر على الناتج**.
 *
 * والحكم بتشغيل الشرط نفسه بـ`sh` على مجموعات ملفات حقيقية — مش على شكل النصّ.
 */
describe("deploy-rachat.sh — اختيار الخدمات", () => {
  const SH = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");
  const rule = /grep -qvE '([^']+)' && SVC="\$SVC caddy"/.exec(SH);

  it("الشرط موجود (وإلا الاختبارات تحته بلا معنى)", () => {
    expect(rule, "مش لاقي شرط بناء caddy في السكربت").toBeTruthy();
  });

  /** بيشغّل نفس الشرط على قايمة ملفات ويقول: هيتبني caddy ولا لأ */
  const buildsCaddy = (files: string[]) => {
    const r = spawnSync(
      "sh",
      ["-c", `printf '%s\\n' "$@" | grep -qvE '${rule![1]}'`, "sh", ...files],
      { encoding: "utf8" },
    );
    return r.status === 0;
  };

  it("تعديل الموقع التعريفي وحده: مفيش بناء", () => {
    expect(buildsCaddy(["site/index.html"])).toBe(false);
    expect(buildsCaddy(["site/index.html", "site/logo.png", "docs/x.md"])).toBe(false);
  });

  it("الواجهة واللوحة والـCaddyfile: بناء", () => {
    expect(buildsCaddy(["src/App.tsx"])).toBe(true);
    expect(buildsCaddy(["admin/src/api.js"])).toBe(true);
    // deploy/ فيه الـCaddyfile وهو **جوه** صورة caddy — فلازم يفضل بيبني
    expect(buildsCaddy(["deploy/Caddyfile"])).toBe(true);
  });

  it("الموقع مع الواجهة: بناء (الواجهة هي السبب)", () => {
    expect(buildsCaddy(["site/index.html", "src/App.tsx"])).toBe(true);
  });

  /**
   * 🔴 شغل نسخ المتجر مابيلمسش الواجهة خالص: مشروعا Capacitor بيتبنوا على
   * GitHub ومش جوه أي صورة، ووظائف الـCI مابتدخلش صورة، و
   * `.env.production.example` قالب. فمن غير الاستثناء ده أي تعديل في
   * `mobile/` بيعيد بناء الواجهة — **دقايق و≈٥ جيجا كاش على قرص مشترك، بلا
   * أي أثر** (نفس سبب استثناء `site/` بالظبط).
   */
  it("الموبايل والـCI وقالب الإعداد: مفيش بناء", () => {
    expect(buildsCaddy(["mobile/ios/App/App/Info.plist"])).toBe(false);
    expect(buildsCaddy(["mobile/android/variables.gradle"])).toBe(false);
    expect(buildsCaddy([".github/workflows/android.yml"])).toBe(false);
    expect(buildsCaddy([".env.production.example"])).toBe(false);
    expect(buildsCaddy(["mobile/README.md", ".github/workflows/ci.yml"])).toBe(false);
  });

  /** والاستثناء مايوسّعش نفسه: ملف تاني في نفس النشرة لسه بيبني. */
  it("الموبايل مع الواجهة: بناء", () => {
    expect(buildsCaddy(["mobile/ios/App/Podfile", "src/App.tsx"])).toBe(true);
    // و`.env.production.example` مستثنى بالاسم الكامل — مش أي ملف بيبدأ بيه
    expect(buildsCaddy([".env.production.example.bak"])).toBe(true);
  });
});

/**
 * 🔴 و`test/` و`server/test/` مستثنيان من قرار البناء (١٥ ديسمبر ٢٠٢٦).
 *
 * الدليل من الـ`Dockerfile`s نفسها مش من الافتراض: `Dockerfile.web` بيعمل COPY
 * لـ`index.html` وملفات الإعداد و`src` و`public` و`admin/*` و`deploy/Caddyfile`
 * **وبس**، و`server/Dockerfile` لـ`package*.json` و`prisma` و`tsconfig*.json` و
 * `src` **وبس**. فالاختبارات مش جوه أي صورة — وتبعيات اختبارات الواجهة في
 * `test/package.json` لوحدها **عن قصد** عشان ما تدخلش صورة الإنتاج.
 *
 * وقبل الاستثناء ده أي تعديل في اختبار كان بيعيد بناء الواجهة واللوحة (و
 * `server/test/` بيعيد بناء الـapi) — دقايق وقرص على سيرفر مشترك، **بلا أي أثر
 * يشوفه مستخدم**. حصل فعلًا في نشرة ١٣ ديسمبر ٢٠٢٦ وكلّف ١٪ من القرص (٧٦٪ ← ٧٧٪).
 *
 * ⚠️ والخطر في الاتجاه التاني **أوحش بكتير**: لو الشرط غلط ومنع بناءً لازم،
 * الإنتاج يفضل على كود قديم و**النشر يقول ✅**. فالحكم هنا بتشغيل الشرطين
 * نفسهما بـ`sh` على مجموعات ملفات حقيقية، ومنها الحالات المختلطة.
 */
describe("deploy-rachat.sh — استثناء الاختبارات", () => {
  const SH = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");
  const caddyRule = /grep -qvE '([^']+)' && SVC="\$SVC caddy"/.exec(SH);
  const apiRule = /grep -E '([^']+)' \| grep -qvE '([^']+)' && SVC="\$SVC api"/.exec(SH);

  it("🔴 الشرطان موجودان (وإلا الفحوص تحتهما بلا معنى)", () => {
    expect(caddyRule, "مش لاقي شرط بناء caddy").toBeTruthy();
    expect(apiRule, "مش لاقي شرط بناء api بالاستثناء").toBeTruthy();
  });

  const buildsCaddy = (files: string[]) =>
    spawnSync("sh", ["-c", `printf '%s\\n' "$@" | grep -qvE '${caddyRule![1]}'`, "sh", ...files], {
      encoding: "utf8",
    }).status === 0;

  const buildsApi = (files: string[]) =>
    spawnSync(
      "sh",
      [
        "-c",
        `printf '%s\\n' "$@" | grep -E '${apiRule![1]}' | grep -qvE '${apiRule![2]}'`,
        "sh",
        ...files,
      ],
      { encoding: "utf8" },
    ).status === 0;

  it("اختبارات الواجهة وحدها: مفيش بناء", () => {
    expect(buildsCaddy(["test/ui/auth.spec.ts"])).toBe(false);
    expect(buildsCaddy(["test/site-check.mjs", "test/package.json"])).toBe(false);
    expect(buildsCaddy(["test/ui/poll.spec.ts", "docs/gaps.md"])).toBe(false);
  });

  it("اختبارات الواجهة مع الواجهة: بناء (الواجهة هي السبب)", () => {
    expect(buildsCaddy(["test/ui/auth.spec.ts", "src/App.tsx"])).toBe(true);
    // والاستثناء بالمجلد — مش أي اسم بيبدأ بـ`test`
    expect(buildsCaddy(["testbed/x.ts"])).toBe(true);
  });

  it("اختبارات السيرفر وحدها: مفيش بناء api", () => {
    expect(buildsApi(["server/test/poll.test.ts"])).toBe(false);
    expect(buildsApi(["server/test/a.test.ts", "server/test/b.test.ts"])).toBe(false);
  });

  it("🔴 أي تغيير حقيقي في السيرفر لسه بيبني api", () => {
    expect(buildsApi(["server/src/routes/threads.ts"])).toBe(true);
    expect(buildsApi(["server/package.json"])).toBe(true);
    expect(buildsApi(["server/prisma/schema.prisma"])).toBe(true);
    // المختلط: الاختبار مستثنى، والمصدر معاه هو اللي بيبني
    expect(buildsApi(["server/test/poll.test.ts", "server/src/db.ts"])).toBe(true);
  });

  it("مفيش حاجة تحت server/: مفيش بناء api", () => {
    expect(buildsApi(["src/App.tsx"])).toBe(false);
    expect(buildsApi(["docs/gaps.md"])).toBe(false);
  });
});

/**
 * و`scripts/` اتضاف لاستثناءات قرار الـcaddy في ١٥ ديسمبر ٢٠٢٦ (بموافقة داليا):
 * السكربتات بتتشغّل على **المضيف** من نسخة الريبو ومش جوه أي صورة، وحتى اللي
 * بيتنفّذ جوه الحاوية (`scripts/lib/*.mjs`) بيتمرّر من **stdin** فبيتقرا من
 * الريبو وقت التشغيل. وقبل الاستثناء ده نشرة سكربت كانت تبني الواجهة واللوحة
 * **وتعيد تشغيل الـAPI الحيّ** (سلسلة `depends_on`) بلا أي أثر يشوفه مستخدم —
 * وده اللي حصل فعلًا في نشرة `92ce673`.
 *
 * والحكم هنا **بتشغيل شرط السكربت نفسه** بـ`sh`، مش على شكل النصّ.
 */
describe("deploy-rachat.sh — استثناء السكربتات", () => {
  const SH = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");
  const caddyRule = /grep -qvE '([^']+)' && SVC="\$SVC caddy"/.exec(SH);

  it("🔴 الحارس لقى شرط البناء أصلًا (وإلا بيعدّي على نصّ فاضي)", () => {
    expect(caddyRule, "مش لاقي شرط بناء caddy").toBeTruthy();
  });

  const buildsCaddy = (files: string[]) =>
    spawnSync("sh", ["-c", `printf '%s\\n' "$@" | grep -qvE '${caddyRule![1]}'`, "sh", ...files], {
      encoding: "utf8",
    }).status === 0;

  it("السكربتات وحدها: مفيش بناء", () => {
    expect(buildsCaddy(["scripts/deploy-rachat.sh"])).toBe(false);
    expect(buildsCaddy(["scripts/lib/drivemark.sh", "scripts/monitor.sh"])).toBe(false);
    expect(buildsCaddy(["scripts/set-vapid.sh", "docs/gaps.md", "CLAUDE.md"])).toBe(false);
  });

  it("🔴 السكربتات مع الواجهة: بناء (الواجهة هي السبب)", () => {
    expect(buildsCaddy(["scripts/monitor.sh", "src/App.tsx"])).toBe(true);
    expect(buildsCaddy(["scripts/monitor.sh", "admin/src/api.js"])).toBe(true);
    // والاستثناء بالمجلد — مش أي اسم بيبدأ بـ`scripts`
    expect(buildsCaddy(["scriptsbackup/x.sh"])).toBe(true);
  });

  /**
   * 🔴 والحارس مشروط بفرضيته: الاستثناء صالح **لأن** مفيش سكربت بيدخل أي صورة.
   * فلو اتضاف يومًا `COPY scripts …` لأي `Dockerfile`، الفحص ده بيسقط ويقول إن
   * الفرضية اتغيّرت — بدل ما الاستثناء يفضل ساريًا على كود بقى محتاج بناء
   * (نفس درس `OUR_DOMAINS` و`retentionDisclosure`).
   */
  it("🔴 مفيش `COPY` لـ`scripts/` في أي صورة (فرضية الاستثناء)", () => {
    const dockerfiles = ["Dockerfile.web", "server/Dockerfile"];
    for (const df of dockerfiles) {
      const text = fs.readFileSync(path.join(ROOT, df), "utf8");
      const copies = [...text.matchAll(/^\s*(?:COPY|ADD)\s+(.+)$/gm)].map((m) => m[1]);
      expect(copies.length, `${df}: مفيش ولا سطر COPY اتقرا`).toBeGreaterThan(0);
      for (const line of copies) {
        expect(
          /(^|[\s/])scripts([\s/]|$)/.test(line),
          `${df}: فيه COPY لـscripts (\`${line.trim()}\`) — الاستثناء في deploy-rachat.sh بقى غلط`,
        ).toBe(false);
      }
    }
  });
});

/**
 * 🔴 و`caddy` عنده `depends_on: [api]` — فتسمية `caddy` وحدها **بتبني الـapi
 * معاها** (اتقاس على نشرة `92ce673`: القرار طبع «بناء وتشغيل: caddy» واللوج
 * طلّع مراحل الـapi وصدّر `rachat-api:latest`، وحاوية الـapi اتعمل لها
 * **إعادة إنشاء** — `Started` مش `Running`).
 *
 * ونتيجته على قرار البناء: **الاستثناء بيوفّر فعلًا لما `SVC` تطلع فاضية
 * بالكامل** (فرع «مفيش حاجة تتبني» بيخرج قبل أي بناء) — أما لو `caddy` دخلت
 * لأي سبب، الـapi جايّ وراها مهما استثنينا. فاستثناء `server/test/` قيمته
 * الحقيقية في النشرة اللي **كلها** اختبارات سيرفر، مش في تقليل الخدمات.
 *
 * والحارس مشروط بمصدره: لو `depends_on` اتشال يومًا، الفحص بيسقط ويقول إن
 * الفرضية اتغيّرت بدل ما يفضل التعليق فوق بيوصف حاجة بقت غلط (درس
 * `OUR_DOMAINS` و`retentionDisclosure`).
 */
describe("deploy-rachat.sh — سلسلة depends_on", () => {
  const compose = fs.readFileSync(path.join(ROOT, "docker-compose.prod.yml"), "utf8");

  it("🔴 caddy لسه معتمد على api (فرضية التعليق)", () => {
    const block = /^ {2}caddy:$([\s\S]*?)(?=^ {2}[a-z][\w-]*:$)/m.exec(compose);
    expect(block, "مش لاقي خدمة caddy في compose").toBeTruthy();
    expect(
      block![1],
      "caddy ماعادش معتمد على api — يبقى تسمية caddy وحدها بقت مابتبنيش الـapi، والتعليق فوق محتاج يتحدّث",
    ).toMatch(/depends_on:\s*\[\s*api\s*\]/);
  });

  it("الخدمتان لسه الوحيدتين اللي ليهما بناء", () => {
    const built = [...compose.matchAll(/^ {2}([a-z][\w-]*):\n(?:(?! {2}[a-z])[\s\S])*?^ {4}build:/gm)]
      .map((m) => m[1]);
    expect(built.sort(), "خدمة جديدة ليها build — قرار البناء محتاج يشوفها").toEqual(["api", "caddy"]);
  });
});

/**
 * 🔴 **ملفات الجذر** — نشرة `8e0a46d` (٢٨ ديسمبر ٢٠٢٦) طبعت «بناء وتشغيل: caddy»
 * وتعديلها كان كله سكربتات واختبارات وماركداون. الملف الوحيد اللي ولّعها كان
 * **`.gitignore`** (سطر `__pycache__/` اتضاف فيه) — مش مطابق لأي استثناء، فالـAPI
 * الحيّ اتقفل واتفتح عشان ملف **مستحيل يدخل أي صورة**.
 *
 * ومعاه ثقب تاني في قرار الـapi: استثناء الماركداون كان في قرار الـcaddy وحده،
 * فـ`server/README.md` كان بيعيد بناء الـapi.
 *
 * **والخطر في الاتجاه التاني أوحش بكتير** (درس ١٥ ديسمبر): شرط غلط يمنع بناءً
 * لازم = الإنتاج على كود قديم و**النشر يقول ✅**. فكل فحص هنا له أخ على حالة
 * مختلطة، وفيه قايمة صريحة بالملفات اللي **مايتستثنوش أبدًا**.
 *
 * والحارس الأخير مشروط بمصدره: بيقرا `COPY`/`ADD` من الـ`Dockerfile`s نفسها
 * (مع فتح الـglobs زي `package*.json`)، فأي ملف مستثنى يتنسخ يومًا بيسقّطه
 * ويسمّيه — بدل ما الاستثناء يفضل ساريًا على ملف بقى جوه الصورة.
 */
describe("deploy-rachat.sh — استثناء ملفات الجذر", () => {
  const SH = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");
  const caddyRule = /grep -qvE '([^']+)' && SVC="\$SVC caddy"/.exec(SH);
  const apiRule = /grep -E '([^']+)' \| grep -qvE '([^']+)' && SVC="\$SVC api"/.exec(SH);

  it("🔴 الشرطان موجودان (وإلا الفحوص تحتهما بلا معنى)", () => {
    expect(caddyRule, "مش لاقي شرط بناء caddy").toBeTruthy();
    expect(apiRule, "مش لاقي شرط بناء api").toBeTruthy();
  });

  const buildsCaddy = (files: string[]) =>
    spawnSync("sh", ["-c", `printf '%s\\n' "$@" | grep -qvE '${caddyRule![1]}'`, "sh", ...files], {
      encoding: "utf8",
    }).status === 0;

  const buildsApi = (files: string[]) =>
    spawnSync(
      "sh",
      [
        "-c",
        `printf '%s\\n' "$@" | grep -E '${apiRule![1]}' | grep -qvE '${apiRule![2]}'`,
        "sh",
        ...files,
      ],
      { encoding: "utf8" },
    ).status === 0;

  /** الملفات اللي الاستثناء قايم على إنها مش جوه أي صورة */
  const NOT_IN_IMAGE = [
    ".gitignore",
    ".env.example",
    ".env.production.example",
    "legal.config.example.json",
    "openapi.yaml",
    "server/.gitignore",
    "server/.env.example",
    "server/vitest.config.ts",
    "server/docker-compose.yml",
    "server/README.md",
  ];

  /**
   * مايتستثنوش أبدًا. و`.dockerignore` أخبثهم: مابيتنسخش ولا مرة، إنما **هو اللي
   * بيحدّد إيه اللي `COPY` بياخده** — فتعديله يقدر يغيّر محتوى الصورة من غير ما
   * يتنسخ فيها. وفحص الـ`COPY` تحت **مستحيل يمسكه**، فلازم يتفحص بالاسم هنا.
   */
  const MUST_BUILD = [
    ".dockerignore",
    "Dockerfile.web",
    "docker-compose.prod.yml",
    "package.json",
    "package-lock.json",
    "index.html",
    "vite.config.ts",
    "tsconfig.json",
    "tailwind.config.js",
    "postcss.config.js",
  ];

  const MUST_BUILD_API = [
    "server/Dockerfile",
    "server/.dockerignore",
    "server/package.json",
    "server/package-lock.json",
    "server/prisma.config.ts",
    "server/tsconfig.json",
    "server/tsconfig.build.json",
  ];

  it("🔴 `.gitignore` وحده: مفيش بناء (الارتداد اللي حصل في `8e0a46d`)", () => {
    expect(buildsCaddy([".gitignore"])).toBe(false);
    expect(buildsApi([".gitignore"])).toBe(false);
  });

  it("ملفات العينات والتوثيق وحدها: مفيش بناء", () => {
    expect(buildsCaddy([".env.example", "legal.config.example.json", "openapi.yaml"])).toBe(false);
    // ونشرة 8e0a46d بالظبط: سكربتات + اختبار سيرفر + ماركداون + .gitignore
    expect(
      buildsCaddy([
        ".gitignore",
        "CLAUDE.md",
        "docs/gaps.md",
        "scripts/set-drive-client.sh",
        "scripts/lib/rcloneconf.py",
        "server/test/driveClient.test.ts",
      ]),
    ).toBe(false);
  });

  it("🔴 `.gitignore` مع الواجهة: بناء (الواجهة هي السبب)", () => {
    expect(buildsCaddy([".gitignore", "src/App.tsx"])).toBe(true);
    expect(buildsCaddy([".env.example", "public/icon.png"])).toBe(true);
    expect(buildsCaddy(["openapi.yaml", "admin/src/api.js"])).toBe(true);
  });

  it("🔴 اللي مايتستثنوش أبدًا لسه بيبنوا — كل واحد لوحده", () => {
    for (const f of MUST_BUILD) {
      expect(buildsCaddy([f]), `${f} اتستثنى بالغلط — ده بيدخل الصورة أو بيحدّد محتواها`).toBe(true);
    }
    for (const f of MUST_BUILD_API) {
      expect(buildsApi([f]), `${f} اتستثنى بالغلط — ده بيدخل صورة الـapi أو بيحدّد محتواها`).toBe(
        true,
      );
    }
  });

  it("🔴 `server/README.md` وحده: مفيش بناء api (الثقب اللي كان في قرار الـapi)", () => {
    expect(buildsApi(["server/README.md"])).toBe(false);
    expect(
      buildsApi(["server/.gitignore", "server/.env.example", "server/vitest.config.ts"]),
    ).toBe(false);
    expect(buildsApi(["server/docker-compose.yml"])).toBe(false);
  });

  it("🔴 ملفات جذر server المستثناة مع كود سيرفر: بناء api", () => {
    expect(buildsApi(["server/README.md", "server/src/app.ts"])).toBe(true);
    expect(buildsApi(["server/vitest.config.ts", "server/prisma/schema.prisma"])).toBe(true);
    expect(buildsApi(["server/.gitignore", "server/package.json"])).toBe(true);
  });

  it("🔴 كل ملف مستثنى مطابق للشرط فعلًا (القايمة والسكربت مايفترقوش)", () => {
    for (const f of NOT_IN_IMAGE) {
      const built = f.startsWith("server/") ? buildsApi([f]) : buildsCaddy([f]);
      expect(built, `${f} في قايمة «مش جوه الصورة» والسكربت لسه بيبني عليه`).toBe(false);
    }
  });

  /**
   * فرضية الاستثناء نفسها، مقروءة من الـ`Dockerfile`s: سياق `Dockerfile.web` هو
   * الجذر وسياق `server/Dockerfile` هو `server/`، فالمقارنة بالاسم النسبي لكل
   * واحد. والـglobs بتتفتح (`package*.json` بتطابق `package-lock.json`).
   */
  it("🔴 مفيش ولا ملف مستثنى بيتعمل له `COPY` في أي صورة (فرضية الاستثناء)", () => {
    const copySources = (df: string) => {
      const text = fs.readFileSync(path.join(ROOT, df), "utf8");
      const out: string[] = [];
      for (const m of text.matchAll(/^\s*(?:COPY|ADD)\s+(.+)$/gm)) {
        const toks = m[1]
          .trim()
          .split(/\s+/)
          .filter((t) => !t.startsWith("--"));
        out.push(...toks.slice(0, -1)); // آخر توكن هو الوجهة
      }
      expect(out.length, `${df}: مفيش ولا مصدر COPY اتقرا`).toBeGreaterThan(0);
      return out;
    };

    const globMatches = (pattern: string, name: string) =>
      new RegExp(
        "^" +
          pattern
            .replace(/[.+^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, "[^/]*")
            .replace(/\?/g, "[^/]") +
          "$",
      ).test(name);

    const web = copySources("Dockerfile.web");
    const api = copySources("server/Dockerfile");

    for (const f of NOT_IN_IMAGE) {
      const inServer = f.startsWith("server/");
      const rel = inServer ? f.slice("server/".length) : f;
      const sources = inServer ? api : web;
      for (const s of sources) {
        const cleaned = s.replace(/^\.\//, "");
        expect(
          globMatches(cleaned, rel),
          `${inServer ? "server/Dockerfile" : "Dockerfile.web"}: فيه COPY لـ\`${s}\` اللي بيغطّي \`${f}\` — الاستثناء في deploy-rachat.sh بقى غلط`,
        ).toBe(false);
      }
    }
  });
});

describe("deploy-rachat.sh — رسالة «مفيش حاجة تتبني»", () => {
  const SH = fs.readFileSync(path.join(ROOT, "scripts/deploy-rachat.sh"), "utf8");
  const branch = /\nif \[ -z "\$SVC" \]; then\n([\s\S]*?)\nfi\n/.exec(SH);

  it("🔴 فرع «مفيش حاجة تتبني» موجود (وإلا الفحوص تحته بلا معنى)", () => {
    expect(branch, 'مش لاقي فرع `if [ -z "$SVC" ]` في سكربت النشر').toBeTruthy();
    expect(branch![1], "الفرع مابيخرجش قبل البناء").toContain("exit 0");
  });

  /** تشغيل الفرع نفسه بـ`sh` — الحكم على اللي بيتطبع مش على شكل النصّ */
  const run = (changed: string[]) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nobuild-"));
    const state = path.join(dir, "state");
    const r = spawnSync("sh", ["-c", `if [ -z "$SVC" ]; then\n${branch![1]}\nfi`], {
      encoding: "utf8",
      env: { ...process.env, SVC: "", CHANGED: changed.join("\n"), NEW: "deadbeef", STATE: state },
    });
    return {
      out: r.stdout,
      state: fs.existsSync(state) ? fs.readFileSync(state, "utf8").trim() : null,
    };
  };

  it("صفر ملفات = «مفيش جديد من آخر نشرة» مش «الـ0 المتغيّرين»", () => {
    // نشرة على نفس النسخة حالة مختلفة عن «فيه تغيير ومفيهوش حاجة تتبني»،
    // ودمجهما في رسالة واحدة بيخلّي الرقم صفر يتقرا عطلًا.
    const r = run([]);
    expect(r.out).toContain("مفيش جديد من آخر نشرة");
    expect(r.out, "«الـ0 المتغيّرين» بتتقرا عطلًا").not.toMatch(/الـ0/);
    expect(r.state, "لازم يسجّل النسخة المنشورة برضه").toBe("deadbeef");
  });

  it("بيعدّ الملفات المتغيّرة فعلًا", () => {
    expect(run(["CLAUDE.md"]).out).toMatch(/الـ1 المتغيّرين/);
    expect(run(["CLAUDE.md", "scripts/x.sh", ".gitignore"]).out).toMatch(/الـ3 المتغيّرين/);
    expect(run(["CLAUDE.md", "scripts/x.sh", ".gitignore"]).state).toBe("deadbeef");
  });

  it("🔴 مفيش رسالة بتعدّ تصنيفات الاستثناء بالإيد — القايمة دي بتنحرف", () => {
    // الرسالة كانت «(توثيق/موقع/موبايل/CI/سكربتات/اختبارات)» وملفات الجذر اتضافت
    // للاستثناءات من غيرها، فبقت تعدّ ناقصًا. والحكم **بعد شيل التعليقات** لأن
    // التعليق اللي بيشرح ليه اتشالت بيقتبسها بالضرورة — درس تكرر ٤ مرات في الريبو.
    const code = SH.split("\n")
      .filter((l) => !/^\s*#/.test(l))
      .join("\n");
    expect(code, "الحارس شغّال على نصّ فاضي").toContain("SVC");
    for (const w of ["توثيق/", "سكربتات/", "/اختبارات"]) {
      expect(
        code,
        `رجعت قايمة تصنيفات بالإيد («${w}») — بتنحرف مع أول استثناء جديد. قولي السبب بدلها`,
      ).not.toContain(w);
    }
  });
});
