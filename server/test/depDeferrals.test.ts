import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * 🔴 **حوارس نشرة التبعيات (٢٧ ديسمبر ٢٠٢٦) — تأجيلان مشروطان بالكود، وأرضية لكل حزمة اتصلحت.**
 *
 * الطقمان في الريبو منفصلان، و`npm audit` من الجذر بيفحص **الواجهة** مش السيرفر
 * (درس ١ ديسمبر). والنشرة دي رفعت **١٥ ثغرة في السيرفر لـ٤** و**٨ في الواجهة لـ٤**،
 * **بلا توسيع ولا مدى واحد في أي `package.json`**: كلها كانت جوّه المديات القايمة
 * فكفاها تحديث قفل، ماعدا `prisma` المثبَّت بالظبط (٧٫١٠٫٠ ← ٧٫١٠٫١).
 *
 * **والباقي تأجيلان، والاتنين مش «مقبولان» — مشروطان:**
 *
 * **أ) `prisma` ٨ (٤ ثغرات: `mysql2` · `effect` · `@prisma/config` · `prisma`)** —
 *    الإصلاح الوحيد اللي npm بيعرفه **ترقية كبيرة** تلمس العميل والمحوّل والمخطّط
 *    وكل استعلام. والفرضية إن **الثغرتين الحقيقيتين مالهمش طريق عندنا**:
 *      • `mysql2` — حقن SQL تحت وضع `NO_BACKSLASH_ESCAPES`، **وده وضع MySQL**.
 *        إحنا PostgreSQL، و`mysql2` سائق بيجي جوه حزمة prisma ومحدش بيحمّله.
 *      • `effect` — ReDoS في `Schema.TemplateLiteral`، وبتتنادى من `@prisma/config`
 *        وقت ما الـCLI يقرا `prisma.config.ts`: يعني في `npm ci` وفي `migrate deploy`
 *        عند قيام الحاوية. **مش في مسار الطلبات**، ومدخلها ملفنا إحنا مش مدخل مستخدم.
 *
 * **ب) `vite` ٨ في الواجهة (ثغرة حرجة + `esbuild`)** — ترقية **ثلاث قفزات كبيرة**
 *    (٥ ← ٨) تلمس `@vitejs/plugin-react` و`vite-plugin-singlefile` وإعدادات البناء.
 *    وكل ثغراتها **خادم تطوير**: `server.fs.allow`/`deny`، وسيط مخصّص، `launch-editor`
 *    على ويندوز، والحرجة نفسها **«خادم تطوير مكشوف على الشبكة»**. وصورة الإنتاج
 *    **`caddy:2-alpine` فيها الملفات المبنية وبس** — مفيش Node ولا vite ولا
 *    `node_modules` جوّاها أصلًا، فتشغيل خادم تطوير هناك **مستحيل** مش «مستبعَد».
 *
 * **والفرضية هي كل التأجيل** — فلو المخطّط بقى MySQL، أو `effect` بقى مستوردًا من
 * كودنا، أو صورة الواجهة بقت بتشغّل Node، التأجيل يبقى **باطلًا** والترقية واجبة.
 * فالفحص يسقط ويقول إن الفرضية اتغيّرت، بدل ما يفضل حارسًا على جملة بقت غلط
 * (نفس درس `OUR_DOMAINS` و`retentionDisclosure` و`routerExposure`).
 *
 * **والأرضيات هي اللي بتخلّي الإصلاح يدوم:** الحزم اللي اتصلحت كلها جوّه مديات
 * قايمة، يعني `npm install` غلط يقدر يرجّعها لأقدم نسخة في المدى **في سكوت** —
 * فالفحص على نسخة القفل نفسها، اللي `npm ci` بيثبّتها بالحرف.
 */
const SERVER = path.resolve(__dirname, "..");
const ROOT = path.resolve(__dirname, "../..");

const readJson = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));

/** مقارنة نسخ رقمية (major.minor.patch) — أكبر من صفر معناها a أحدث من b. */
const cmp = (a: string, b: string) => {
  const [x, y] = [a, b].map((s) => s.replace(/^[\^~>=v]+/, "").split("-")[0].split(".").map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};

/** نسخة حزمة من ملف القفل — الحكم على اللي `npm ci` بيثبّته فعلًا مش على المدى. */
const locked = (lockPath: string, name: string) => {
  const lock = readJson(lockPath);
  const pkgs = lock.packages ?? {};
  const keys = Object.keys(pkgs).filter((k) => k === `node_modules/${name}` || k.endsWith(`/node_modules/${name}`));
  return keys.map((k) => ({ key: k, version: pkgs[k].version as string }));
};

// الحكم بعد شيل التعليقات: الشرح فوق بيسمّي `mysql` و`effect` بالضرورة، فحارس
// بيقرا الملف خامًا بيسقط على كود سليم (نفس فخّ `Capacitor.Plugins`).
const code = (p: string) =>
  fs.readFileSync(p, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

const walk = (dir: string, out: string[] = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "generated" || e.name === "node_modules") continue; // ناتج مولَّد
      walk(p, out);
    } else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) out.push(p);
  }
  return out;
};

const srcFiles = walk(path.join(SERVER, "src"));

describe("تأجيل prisma 8 مشروط بالكود", () => {
  it("الحارس بيلفّ على ملفات فعلًا", () => {
    expect(srcFiles.length, "لو المسار اتغيّر الفحص بيعدّي على مجموعة فاضية").toBeGreaterThan(20);
  });

  it("🔴 المخطّط لسه PostgreSQL — ده أساس تأجيل ثغرة mysql2", () => {
    const schema = fs.readFileSync(path.join(SERVER, "prisma/schema.prisma"), "utf8");
    expect(
      /provider\s*=\s*"postgresql"/.test(schema),
      "🔴 الفرضية اتغيّرت: المخطّط ماعادش postgresql — حقن SQL بتاع mysql2 بقى له طريق، والترقية لـprisma ≥ 8 بقت واجبة",
    ).toBe(true);
  });

  it("مفيش أي سائق أو محوّل MySQL في كود السيرفر", () => {
    const hits: string[] = [];
    for (const f of [...srcFiles, path.join(ROOT, "prisma.config.ts")]) {
      if (!fs.existsSync(f)) continue;
      const c = code(f);
      if (/mysql/i.test(c)) hits.push(path.relative(ROOT, f));
    }
    expect(
      hits,
      "🔴 الفرضية اتغيّرت: MySQL بقى مستخدمًا — الترقية لـprisma ≥ 8 بقت واجبة. " + hits.join(" · "),
    ).toEqual([]);
  });

  it("`effect` مش تبعية مباشرة ولا مستوردة من كودنا — فثغرة الـReDoS بتفضل في مسار الـCLI وحده", () => {
    const pkg = readJson(path.join(SERVER, "package.json"));
    expect(
      pkg.dependencies?.effect ?? pkg.devDependencies?.effect,
      "🔴 الفرضية اتغيّرت: `effect` بقى تبعية مباشرة — الترقية لـprisma ≥ 8 بقت واجبة",
    ).toBeUndefined();

    const hits: string[] = [];
    for (const f of srcFiles) {
      if (/from ['"]effect['"]|require\(['"]effect['"]\)/.test(code(f))) hits.push(path.relative(ROOT, f));
    }
    expect(
      hits,
      "🔴 الفرضية اتغيّرت: `effect` بقى مستوردًا من كود السيرفر، يعني مدخله بقى مدخل مستخدم — الترقية لـprisma ≥ 8 بقت واجبة. " + hits.join(" · "),
    ).toEqual([]);
  });
});

describe("تأجيل vite 8 مشروط بشكل صورة الإنتاج", () => {
  it("🔴 صورة الواجهة النهائية Caddy مش Node — فخادم تطوير vite مستحيل فيها", () => {
    const df = fs.readFileSync(path.join(ROOT, "Dockerfile.web"), "utf8");
    const stages = [...df.matchAll(/^FROM\s+(\S+)/gm)].map((m) => m[1]);
    expect(stages.length, "لازم يكون فيه مراحل بناء").toBeGreaterThan(1);
    expect(
      /^caddy:/.test(stages[stages.length - 1]),
      `🔴 الفرضية اتغيّرت: آخر مرحلة في Dockerfile.web بقت «${stages[stages.length - 1]}» مش caddy — لو فيها Node يبقى vite يقدر يشتغل في الإنتاج والترقية لـvite ≥ 8 بقت واجبة`,
    ).toBe(true);
  });

  it("`vite` تبعية تطوير في الواجهة مش تبعية إنتاج", () => {
    const pkg = readJson(path.join(ROOT, "package.json"));
    expect(
      pkg.dependencies?.vite,
      "🔴 الفرضية اتغيّرت: `vite` بقى في dependencies — الترقية لـvite ≥ 8 بقت واجبة",
    ).toBeUndefined();
    expect(pkg.devDependencies?.vite, "vite لازم يفضل في devDependencies").toBeTruthy();
  });

  it("مفيش `vite dev` ولا `vite preview` في أي مسار نشر", () => {
    const files = ["Dockerfile.web", "docker-compose.prod.yml", "deploy/Caddyfile", "scripts/deploy-rachat.sh"];
    const hits: string[] = [];
    for (const f of files) {
      const p = path.join(ROOT, f);
      if (!fs.existsSync(p)) continue;
      const c = fs.readFileSync(p, "utf8");
      if (/vite\s+(dev|preview)/.test(c)) hits.push(f);
    }
    expect(hits, "🔴 خادم تطوير vite في مسار نشر — ثغراته بقى لها سطح هجوم. " + hits.join(" · ")).toEqual([]);
  });
});

describe("أرضيات الحزم اللي اتصلحت — القفل هو الحكم", () => {
  // المديات في `package.json` بتسمح بالأقدم، فأي `npm install` غلط يقدر يرجّعها
  // في سكوت. دي النسخ اللي الثغرة اتقفلت عندها بالظبط.
  const SERVER_LOCK = path.join(SERVER, "package-lock.json");

  const floors: Array<[string, string, string]> = [
    // الحزمة, الأرضية, ليه
    ["engine.io", "6.6.13", "حرمان خدمة على السوكت (ظهور + استنزاف ذاكرة)"],
    ["body-parser", "1.20.9", "حرمان خدمة ببايتات زايدة بعد جسم مضغوط"],
    ["qs", "6.16.1", "حرمان خدمة في qs.stringify"],
    ["ip-address", "10.7.4", "تجميد العملية بسلسلة طويلة — بيتنادى على كل طلب من express-rate-limit"],
    ["semver", "7.8.6", "ReDoS في تحليل المديات"],
    ["cross-spawn", "7.1.1", "حقن أوامر على ويندوز — جوه prisma CLI"],
    ["fast-uri", "3.1.9", "انتحال سكيمة ولبس مضيف — جوه ajv بتاع prisma CLI"],
  ];

  for (const [name, floor, why] of floors) {
    it(`${name} ≥ ${floor} في قفل السيرفر`, () => {
      const found = locked(SERVER_LOCK, name);
      expect(found.length, `${name} مش في القفل خالص — الفرضية اتغيّرت، راجع الحارس`).toBeGreaterThan(0);
      for (const { key, version } of found) {
        expect(
          cmp(version, floor) >= 0,
          `🔴 ${key} = ${version} نزل تحت ${floor} — الثغرة رجعت (${why})`,
        ).toBe(true);
      }
    });
  }

  it("المديات المباشرة في package.json مش تحت النسخة اللي اتصلحت عندها", () => {
    const pkg = readJson(path.join(SERVER, "package.json"));
    const direct: Array<[string, string, string]> = [
      ["multer", "2.5.0", "حرمان خدمة بمرشّح ملفات معلّق بعد انتهاء الطلب"],
      ["zod", "4.6.6", "استنزاف ذاكرة عند التحقق من مجموعات كبيرة"],
      ["prisma", "7.10.1", "سلسلة @prisma/config و deepmerge-ts"],
    ];
    for (const [name, floor, why] of direct) {
      const range = pkg.dependencies?.[name] as string | undefined;
      expect(range, `${name} مش في dependencies — الفرضية اتغيّرت`).toBeTruthy();
      expect(
        cmp(range!, floor) >= 0,
        `🔴 ${name} = ${range} أقل من ${floor} — الثغرة رجعت (${why})`,
      ).toBe(true);
    }
  });

  it("الصورة بتشيل تبعيات التطوير — فـvitest/vite/tsx مابيوصلوش الإنتاج", () => {
    const df = fs.readFileSync(path.join(SERVER, "Dockerfile"), "utf8");
    expect(
      /npm ci --omit=dev/.test(df),
      "🔴 الفرضية اتغيّرت: الصورة ماعادتش بتشيل تبعيات التطوير — ثغرات vitest/vite بقت في الإنتاج",
    ).toBe(true);
  });
});
