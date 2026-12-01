import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * 🔴 **حارس استثناء `react-router` — ومشروط بالكود مش جملة محفوظة.**
 *
 * `npm audit` بيطلّع **أربع** ثغرات على `react-router` (المدى `6.0.0 – 7.18.2`)
 * والإصلاح في **٧٫١٨٫٣** — يعني **ترقية كبيرة** من ٦ لـ٧ تلمس ~٢٠ ملف.
 * وقرارنا إننا مانعملهاش دلوقتي، **لأن التلاتة الأولى مالهاش سطح هجوم عندنا
 * والرابعة أثرها على تبويب صاحبها وحده**:
 *
 *   ١) تحويل مفتوح بـ`\` في `<Link>`/`useNavigate` — «التحويل المفتوح» معناه
 *      تغيير عنوان المستند، و`MemoryRouter` بيمسك التاريخ **في الذاكرة**
 *      ومابيلمسش شريط العنوان أصلًا. ومفيش ولا نداء `nav()` هدفه جايّ من
 *      المستخدم؛ كلها مسارات داخلية بمعرّفات من القاعدة.
 *   ٢) حقن مُنشئ في `deserializeErrors()` — ده مسار **ترطيب SSR**، وإحنا
 *      بناء ثابت بلا أي SSR.
 *   ٣) تحويل مفتوح بحرف جدولة في مسارات `redirect()` — `redirect()` بتاعة
 *      راوترات البيانات، ومش مستوردة في ولا ملف.
 *   ٤) ReDoS في `matchPath`/`matchRoutes` — دي **بتشتغل** فعلًا، إنما مدخلها
 *      مساراتنا إحنا، وأقصى أثرها إن المستخدم يجمّد **تبويبه هو**: مفيش أثر
 *      عابر للمستخدمين ولا على السيرفر.
 *
 * **والفرضية دي هي كل الاستثناء** — فلو حد حوّل التطبيق لراوتر متصفح، أو
 * استخدم `redirect()`، أو أدخل SSR، الاستثناء يبقى **باطلًا** والترقية تبقى
 * واجبة. فالفحص بيسقط ويقول إن الفرضية اتغيّرت، بدل ما يفضل حارسًا على جملة
 * بقت غلط (نفس درس `OUR_DOMAINS` ودرس `retentionDisclosure`).
 *
 * وملحوظة على الإصدار: `6.30.6` هو آخر ٦٫x وفيه إصلاحات جزئية، فمانزلش تحته.
 */
const ROOT = path.resolve(__dirname, "../..");

const walk = (dir: string, out: string[] = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) out.push(p);
  }
  return out;
};

// الحكم بعد شيل التعليقات: الشرح فوق وفي `backButton.ts` بيسمّي الممنوع
// بالضرورة، فحارس بيقرا الملف خامًا بيسقط على كود سليم.
const code = (p: string) =>
  fs.readFileSync(p, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

const files = [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "admin/src"))];

describe("استثناء react-router مشروط بالكود", () => {
  it("الحارس بيلفّ على ملفات فعلًا", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("مفيش راوتر متصفح ولا راوتر بيانات — ده أساس الاستثناء", () => {
    const banned = ["BrowserRouter", "HashRouter", "createBrowserRouter", "createHashRouter", "RouterProvider"];
    const hits: string[] = [];
    for (const f of files) {
      const c = code(f);
      for (const b of banned) if (c.includes(b)) hits.push(`${path.relative(ROOT, f)} → ${b}`);
    }
    expect(
      hits,
      "🔴 الفرضية اتغيّرت: دخل راوتر متصفح/بيانات، فثغرات التحويل المفتوح بقى لها سطح هجوم — الترقية لـreact-router ≥ 7.18.3 بقت واجبة. " + hits.join(" · "),
    ).toEqual([]);
  });

  it("مفيش استخدام لـredirect() ولا ترطيب SSR", () => {
    const hits: string[] = [];
    for (const f of files) {
      const c = code(f);
      if (/\bredirect\s*\(/.test(c) && /react-router/.test(c)) hits.push(`${path.relative(ROOT, f)} → redirect()`);
      if (c.includes("deserializeErrors") || c.includes("hydrateRoot")) hits.push(`${path.relative(ROOT, f)} → SSR`);
    }
    expect(
      hits,
      "🔴 الفرضية اتغيّرت: redirect() أو ترطيب SSR بقى مستخدمًا — الترقية لـreact-router ≥ 7.18.3 بقت واجبة. " + hits.join(" · "),
    ).toEqual([]);
  });

  it("MemoryRouter هو اللي بيلفّ التطبيق", () => {
    const main = code(path.join(ROOT, "src/main.tsx"));
    expect(main, "لازم MemoryRouter — هو اللي بيخلّي التحويل المفتوح بلا معنى").toMatch(/<MemoryRouter>/);
  });

  it("إصدار react-router مش تحت آخر 6.x", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const want = "6.30.6";
    for (const k of ["react-router", "react-router-dom"]) {
      const v = (pkg.dependencies?.[k] ?? "").replace(/^[\^~]/, "");
      if (!v) continue;
      const cmp = (a: string, b: string) => {
        const [x, y] = [a, b].map((s) => s.split(".").map(Number));
        for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
        return 0;
      };
      expect(cmp(v, want) >= 0, `${k}=${v} أقل من ${want} — آخر 6.x فيه إصلاحات جزئية`).toBe(true);
    }
  });
});
