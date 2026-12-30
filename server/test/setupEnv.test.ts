/**
 * تجهيز `.env.production` على سيرفر جديد — `scripts/setup-env.sh`.
 *
 * 🔴 ليه السكربت ده يستاهل حارسًا، وهو كان **بلا أي اختبار** لحد ٣٠ ديسمبر ٢٠٢٦:
 * ده أول حاجة بتتشغّل على سيرفر جديد بعد كارثة (`docs/runbook-restore.md`)،
 * **والنسخ الاحتياطية مافيهاش `.env.production` خالص** — فهو المصدر الوحيد
 * للأسرار وقتها. ولو طلّع ملفًا ناقص مفتاحًا إجباريًا، `docker compose` بيقع بـ
 * «required variable … is missing a value» — رسالة **تبان كأنها عطل في إعداد
 * الإنتاج وهي مجرد مفتاح ناقص** (حصل فعلًا في ١٦ أكتوبر مع `--env-file`).
 *
 * والاختبارات بتشغّل السكربت **فعلًا** في مجلد مؤقت وبتغذّي إجاباته على stdin،
 * فالحكم على **اللي اتكتب في الملف واللي اتطبع على الشاشة** مش على شكل نصّه —
 * نفس نمط `emailFrom.test.ts` و`nginxSite.test.ts` و`evidenceRotate.test.ts`.
 *
 * 🔴 وقايمة المفاتيح الإجبارية **مقروءة من `docker-compose.prod.yml` نفسه**
 * (`${X:?}`) مش مكتوبة بالإيد: فأي مفتاح إجباري جديد يتضاف هناك وينساه السكربت
 * بيسقّط الاختبار، بدل ما الاكتشاف يبقى على سيرفر نصّه مولود بعد كارثة.
 */
import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SH = fs.readFileSync(path.join(ROOT, "scripts/setup-env.sh"), "utf8");
const COMPOSE = fs.readFileSync(path.join(ROOT, "docker-compose.prod.yml"), "utf8");
const EXAMPLE = fs.readFileSync(path.join(ROOT, ".env.production.example"), "utf8");

/**
 * قيمة المفتاح زي ما **Compose** هيقراها، مش زي ما العين بتقراها.
 *
 * 🔴 القاعدة اللي العطل كله منها: محلّل dotenv بتاع Compose بيشيل التعليق
 * **بس لو فيه قيمة قبل الـ`#`**؛ ومع `KEY=   # ملحوظة` القيمة بتبقى **نصّ
 * التعليق نفسه**. فالتنصيص (`KEY=""   # ملحوظة`) هو اللي بيخلّيها فاضية فعلًا.
 */
const composeValue = (env: string, k: string): string | null => {
  const raw = env.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1];
  if (raw === undefined) return null;
  const q = raw.match(/^\s*"([^"]*)"/);
  if (q) return q[1];
  return raw.replace(/\s+#.*$/, "").trim();
};

/** المفاتيح اللي compose بيرفض يقوم من غيرها — من الملف نفسه مش بالإيد. */
const REQUIRED = [...new Set([...COMPOSE.matchAll(/\$\{([A-Z0-9_]+):\?/g)].map((m) => m[1]))].sort();

/** الأسرار اللي السكربت بيولّدها بنفسه — ولا واحدة فيها ينفع تتطبع. */
const GENERATED = ["JWT_SECRET", "POSTGRES_PASSWORD", "TURN_SECRET"] as const;

const made: string[] = [];
afterEach(() => { for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

function world() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rc-setupenv-"));
  made.push(dir);
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "scripts/setup-env.sh"), path.join(dir, "scripts/setup-env.sh"));
  fs.copyFileSync(path.join(ROOT, ".env.production.example"), path.join(dir, ".env.production.example"));
  return dir;
}

/** الإجابات بالترتيب: المالك · إيميل الشهادات · Twilio (فاضي) · Resend · المرسِل */
const ANSWERS = [
  "01012345678",
  "owner@example.com",
  "",
  "re_testkey",
  "Raa Chat <no-reply@example.com>",
].join("\n") + "\n";

function run(dir: string, input = ANSWERS) {
  const r = spawnSync("bash", [path.join(dir, "scripts/setup-env.sh")], {
    cwd: dir, encoding: "utf8", input, timeout: 60_000,
  });
  const f = path.join(dir, ".env.production");
  return {
    code: r.status,
    out: (r.stdout ?? "") + (r.stderr ?? ""),
    env: fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null,
    mode: fs.existsSync(f) ? (fs.statSync(f).mode & 0o777).toString(8) : null,
  };
}

const valueOf = composeValue;

describe("تجهيز .env.production لسيرفر جديد", () => {
  it("معايرة: الحارس لقى مفاتيح إجبارية فعلًا في compose", () => {
    expect(REQUIRED.length, "مفيش ولا `${X:?}` في compose — الفرضية اتغيّرت").toBeGreaterThanOrEqual(3);
    expect(REQUIRED).toContain("JWT_SECRET");
  });

  it("🔴 كل مفتاح إجباري في compose بيطلع بقيمة غير فاضية", () => {
    const r = run(world());
    expect(r.code, r.out).toBe(0);
    expect(r.env).not.toBeNull();
    for (const k of REQUIRED) {
      const v = valueOf(r.env!, k);
      expect(v, `\`${k}\` إجباري في compose والسكربت سابه — السيرفر الجديد مش هيقوم`).toBeTruthy();
      expect((v ?? "").trim().length, `\`${k}\` طلع فاضيًا`).toBeGreaterThan(0);
    }
  });

  it("🔴 الأسرار المولَّدة طويلة ومختلفة عن بعض", () => {
    const r = run(world());
    const seen = new Map<string, string>();
    for (const k of GENERATED) {
      const v = valueOf(r.env!, k) ?? "";
      expect(v.length, `\`${k}\` أقصر من ٣٢ حرفًا`).toBeGreaterThanOrEqual(32);
      const dup = seen.get(v);
      expect(dup, `\`${k}\` نفس قيمة \`${dup}\` — سرّ واحد لمفتاحين عطل مستحيل يبان بالعين`).toBeUndefined();
      seen.set(v, k);
    }
  });

  it("🔴 ولا سرّ مولَّد بيتطبع على الشاشة", () => {
    const r = run(world());
    for (const k of GENERATED) {
      const v = valueOf(r.env!, k) ?? "";
      expect(v.length, "معايرة: الفحص بيشتغل على قيمة فاضية").toBeGreaterThan(0);
      expect(r.out, `قيمة \`${k}\` اتطبعت — والناتج ده بيتلزق في الشات`).not.toContain(v);
    }
  });

  it("الملف بصلاحية 600 (سيرفر مشترك)", () => {
    expect(run(world()).mode).toBe("600");
  });

  it("🔴 ملف موجود → وقوف **قبل** أي كتابة، والقديم بايت ببايت زي ما هو", () => {
    const dir = world();
    const old = "DOMAIN=live.example.com\nJWT_SECRET=الأصلي-اللي-الجلسات-موقَّعة-بيه\n";
    fs.writeFileSync(path.join(dir, ".env.production"), old);
    const r = run(dir);
    expect(r.code, "لازم يقف — الكتابة فوقه معناها JWT_SECRET جديد = تسجيل خروج كل المستخدمين").not.toBe(0);
    expect(r.env, "الملف القايم اتغيّر").toBe(old);
  });

  it("🔴🔴 مفيش سرّ في القالب قيمته الفاضية هتتقرا نصّ تعليقه", () => {
    // 🔴 ده أخطر بند في الملف ده. `JWT_SECRET=   # openssl rand -hex 32` في
    // قالب **ريبو عام**: Compose بياخد نصّ التعليق قيمةً (٢٢ حرفًا، فبتعدّي
    // `z.string().min(16)` في `config.ts`)، و`${JWT_SECRET:?}` بيبقى متحقِّقًا
    // لأنها مش فاضية — فالسيرفر بيقوم ويوقّع **جلسات كل المستخدمين** بسلسلة
    // منشورة على جيتهاب. والتنصيص (`=""`) بيخلّيها فاضية فعلًا، فالقيام بيفشل
    // بصوت عالٍ بدل ما يعدّي في سكوت. (الإنتاج الحالي مش متأثّر: `set_kv`
    // بيستبدل السطر بالكامل لكل مفتاح إجباري — ده فخّ للسيرفر الجايّ.)
    const bad = [...EXAMPLE.matchAll(/^([A-Z0-9_]+)=([ \t]*)(#.*)$/gm)].map((m) => m[1]);
    expect(EXAMPLE, "معايرة: القالب مش مقروء").toContain("JWT_SECRET=");
    expect(bad, `مفاتيح قيمتها الفاضية هتتقرا تعليقها: ${bad.join(", ")} — نصّصيها (=\"\")`).toEqual([]);
    for (const k of GENERATED) {
      expect(composeValue(EXAMPLE, k), `\`${k}\` في القالب لازم يتقرا فاضيًا عند Compose`).toBe("");
    }
  });

  it("🔴 مفيش دومين قديم في أي سطر شغّال (التعليقات مستثناة عن قصد)", () => {
    // الحكم بعد شيل التعليقات — **وده استباقي مش محمول على ارتداد**: جرّبت أشيله
    // والاختبار عدّى، لأن تعليق التصليح الحالي مافيهوش الدومين القديم. إنما خمس
    // سكربتات تانية بتذكر `kenoz.org` في تعليقات بتشرح أعطالًا حصلت فعلًا، فأول ما
    // حد يوثّق انتقال دومين هنا بنفس الشكل، الحارس يسقط على سكربت **سليم** (الفخّ
    // اللي وقعت فيه خمس مرات في ملفات تانية). اللي ممنوع هو **سطر شغّال**
    // (قيمة افتراضية أو نصّ سؤال) بيوجّه اللي بيجهّز سيرفرًا جديدًا للدومين
    // القديم — وده بالظبط اللي فات من تصليح ١٩ أكتوبر: السطر الأول اتصلح
    // والتاني (مثال `EMAIL_FROM`) فضل. و`scripts/` برّه مدى `domainConfig`.
    const code = SH.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
    expect(code, "معايرة: الحارس شغّال على نصّ فاضي").toContain("set_kv DOMAIN");
    expect(code.match(/ask[s]? '/g)?.length ?? 0, "معايرة: مفيش ولا سؤال في السكربت").toBeGreaterThan(2);
    expect(code, "دومين قديم في سطر شغّال — اللي بيجهّز سيرفرًا جديدًا هيكتبه").not.toContain("kenoz");
  });
});
