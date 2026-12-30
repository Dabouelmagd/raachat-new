import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, chmodSync, statSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/**
 * حارس `scripts/set-otp-keys.sh` — السكربت اللي بيضبط مفاتيح إرسال كود التحقق.
 *
 * ليه هو بالذات: السطر اللي بيكتبه ده **مفتاح إيقاف صامت للتسجيل كله**. Resend
 * بترفض أي إيميل من دومين غير متحقَّق بـ٤٠٣، فمرسِل غلط = كل أكواد التحقق تقف
 * لكل المستخدمين (والـSMS موقوف أصلًا) والمستخدم مايشوفش غير «تعذّر إرسال الكود
 * الآن». وده حصل فعلًا في ٢٢ أكتوبر ٢٠٢٦.
 *
 * والحكم هنا على **سلوك السكربت**: بيتشغّل فعلًا ببديل لـ`docker`، وبتتفحص
 * القيم اللي اتكتبت في `.env.production` واللي اتطبع على الشاشة — مش شكل النصّ.
 *
 * وبيتشغّل بـ`setsid -w` عن قصد: الأسرار بتتقرا من `/dev/tty` لما يكون فيه
 * طرفية ومن stdin لما مفيش، فمن غير `setsid` الفرع بيختلف بين جهاز وCI.
 */

const ROOT = resolve(import.meta.dirname, "../..");
const SCRIPT = join(ROOT, "scripts/set-otp-keys.sh");
const SH = readFileSync(SCRIPT, "utf8");

/** بيئة تشغيل كاملة: السكربت + `.env.production` + بدائل لـ`docker`/`sleep`. */
const world = (env: string, opts: { mode?: number; brokenPython?: boolean } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), "otpkeys-"));
  mkdirSync(join(dir, "scripts"));
  copyFileSync(SCRIPT, join(dir, "scripts/set-otp-keys.sh"));
  chmodSync(join(dir, "scripts/set-otp-keys.sh"), 0o755);
  writeFileSync(join(dir, ".env.production"), env);
  chmodSync(join(dir, ".env.production"), opts.mode ?? 0o600);
  writeFileSync(join(dir, "docker-compose.prod.yml"), "services:\n  api: {}\n");

  const bin = join(dir, "bin");
  mkdirSync(bin);
  // بديل docker: `logs` وحدها هي اللي بتطبع سطرًا فيه مفتاح وهمي — لأن دي
  // الوحيدة اللي السكربت بيمرّرها على الحجب. لو البديل طبعه في `up` كمان،
  // الاختبار يسقط على مسار مش موجود أصلًا (`up` ناتجه أسماء حاويات).
  writeFileSync(
    join(bin, "docker"),
    '#!/bin/sh\nfor a in "$@"; do [ "$a" = logs ] && { echo "api: using re_abcdef123456"; exit 0; }; done\necho "Container rachat-api-1 Started"\nexit 0\n',
  );
  writeFileSync(join(bin, "sleep"), "#!/bin/sh\nexit 0\n");
  chmodSync(join(bin, "docker"), 0o755);
  chmodSync(join(bin, "sleep"), 0o755);
  if (opts.brokenPython) {
    writeFileSync(join(bin, "python3"), "#!/bin/sh\nexit 7\n");
    chmodSync(join(bin, "python3"), 0o755);
  }
  return { dir, bin };
};

const run = (env: string, answers: string[], opts: { mode?: number; brokenPython?: boolean } = {}) => {
  const { dir, bin } = world(env, opts);
  let out = "";
  let code = 0;
  try {
    out = execFileSync("setsid", ["-w", "bash", "scripts/set-otp-keys.sh"], {
      cwd: dir,
      input: answers.join("\n") + "\n",
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    });
  } catch (e: any) {
    code = e.status ?? 1;
    out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
  return { out, code, env: readFileSync(join(dir, ".env.production"), "utf8"), dir };
};

/** القيمة زي ما Compose بيقراها: التعليق بيتشال **بس لو فيه قيمة قبله**. */
const composeValue = (env: string, k: string): string | null => {
  const raw = env.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1];
  if (raw === undefined) return null;
  const q = raw.match(/^\s*"([^"]*)"/);
  if (q) return q[1];
  return raw.replace(/\s+#.*$/, "").trim();
};

const BASE = `DOMAIN=raachateg.com
JWT_SECRET=x
EMAIL_FROM=Raa Chat <no-reply@raachateg.com>
`;

describe("set-otp-keys.sh — مفاتيح كود التحقق", () => {
  it("معايرة: السكربت بيسأل على المفتاحين وبيخلص بنجاح", () => {
    const r = run(BASE, ["re_test123456", "", "", ""]);
    expect(r.code, `السكربت فشل:\n${r.out}`).toBe(0);
    expect(r.out).toContain("Resend");
    expect(r.out).toContain("Twilio");
  });

  it("Enter على EMAIL_FROM بيبقي المرسِل الشغّال بايت ببايت (إصلاح ٢٢ أكتوبر)", () => {
    const r = run(BASE, ["re_test123456", "", "", ""]);
    expect(composeValue(r.env, "EMAIL_FROM")).toBe("Raa Chat <no-reply@raachateg.com>");
  });

  it("🔴 مرسِل جديد على دومين غير متحقَّق لازم يتقال عنه، حتى لو جه من الافتراضي", () => {
    // الحالة: حساب Resend اتضاف بعدين، فـ`EMAIL_FROM` مش موجود خالص
    // (setup-env.sh مابيكتبوش إلا لو Resend اتضبط فيه).
    // Enter هنا بيكتب `no-reply@$DOMAIN` — **دومين مش متحقَّق بالضرورة** —
    // فلازم تحذير يقول كده، مش «✅ Resend اتضبط» وخلاص.
    const r = run("DOMAIN=raachateg.com\nJWT_SECRET=x\n", ["re_test123456", "", "", ""]);
    expect(composeValue(r.env, "EMAIL_FROM")).toContain("raachateg.com");
    expect(r.out, "مرسِل جديد اتكتب بلا أي تحذير — ده عطل ٢٢ أكتوبر بالظبط").toMatch(
      /Verified|متحقَّق|set-email-from/,
    );
    expect(r.out, "لازم يسمّي السكربت الآمن").toContain("set-email-from.sh");
  });

  it("🔴 مرسِل مكتوب بالإيد لسه بياخد تحذيره", () => {
    const r = run(BASE, ["re_test123456", "Raa Chat <no-reply@other.com>", "", ""]);
    expect(composeValue(r.env, "EMAIL_FROM")).toBe("Raa Chat <no-reply@other.com>");
    expect(r.out).toContain("set-email-from.sh");
  });

  it("🔴 الدومين بيتقرا زي ما Compose بيقراه — التعليق مش جزء من القيمة", () => {
    // `.env.production.example` فيه `DOMAIN=example.com   # شرح` — فقراءة ساذجة
    // بتطلّع مرسِلًا فيه نصّ التعليق كله.
    const r = run("DOMAIN=raachateg.com     # الدومين الأساسي\nJWT_SECRET=x\n", [
      "re_test123456",
      "",
      "",
      "",
    ]);
    // 🔴 الحكم على **السطر الخام** مش على `composeValue`: الأخير بيشيل التعليق
    // بنفسه، فكان بيخبّي العطل بالظبط زي ما Compose بيخبّيه — وده بيطلّع مرسِلًا
    // مقطوعًا (`…raachateg.com` بلا `>` اللي يقفله) وResend بترفضه.
    const raw = r.env.match(/^EMAIL_FROM=(.*)$/m)?.[1] ?? "";
    expect(raw, "نصّ التعليق دخل جوه المرسِل").not.toContain("#");
    expect(raw, "نصّ التعليق دخل جوه المرسِل").not.toContain("الدومين الأساسي");
    expect(raw, "المرسِل اتقطع — مفيش > في آخره").toBe("Raa Chat <no-reply@raachateg.com>");
  });

  it("🔴 ولا سرّ بيتطبع على الشاشة", () => {
    const r = run(BASE, ["re_secret99887766", "", "ACsecret99887766", "tok_secret99887766", "+15550001111"]);
    expect(r.out).not.toContain("re_secret99887766");
    expect(r.out).not.toContain("tok_secret99887766");
    expect(r.out, "حتى اللي في لوج الحاوية بيتحجب").not.toContain("re_abcdef123456");
  });

  it("المفاتيح بتتكتب فعلًا والصلاحية 600", () => {
    const r = run(BASE, ["re_test123456", "", "ACtest123456", "tok_test123456", "+15550001111"]);
    expect(composeValue(r.env, "RESEND_KEY")).toBe("re_test123456");
    expect(composeValue(r.env, "TWILIO_SID")).toBe("ACtest123456");
    expect(composeValue(r.env, "TWILIO_TOKEN")).toBe("tok_test123456");
    expect(composeValue(r.env, "TWILIO_FROM")).toBe("+15550001111");
    expect(statSync(join(r.dir, ".env.production")).mode & 0o777).toBe(0o600);
  });

  it("🔴 وقوع في نصّ السكربت مايسيبش الملف مقروءًا للكل", () => {
    // الصلاحية بتتظبط قبل أي كتابة عشان كده: أي فشل بعدها (هنا python3 بيفشل
    // فـ`set -e` بتوقّف السكربت) بيسيب الملف 600 مش 644. والملف بيبدأ 644 زي
    // ما قالب منسوخ بالإيد بيبقى.
    const r = run(BASE, ["re_test123456", "", "", ""], { mode: 0o644, brokenPython: true });
    expect(r.code, "المفروض السكربت يقع هنا — وإلا الفحص بلا معنى").not.toBe(0);
    expect(statSync(join(r.dir, ".env.production")).mode & 0o777, "الملف فضل مقروءًا للكل بعد وقوع السكربت").toBe(
      0o600,
    );
  });

  it("تخطّي المفتاحين مابيكتبش ولا سطر", () => {
    const r = run(BASE, ["", "", ""]);
    expect(r.code).toBe(0);
    expect(composeValue(r.env, "RESEND_KEY")).toBeNull();
    expect(composeValue(r.env, "TWILIO_SID")).toBeNull();
  });

  it("🔴 الأسرار بتتقرا من /dev/tty لما يكون فيه طرفية (درس ١٦ أكتوبر)", () => {
    // `read` العادية جوه لصق متعدد السطور بتبلع السطور اللي بعدها، فالقيم تطلع
    // مبهدلة أو فاضية — حصل فعلًا مع `set-sms-keys.sh`. ستة سكربتات تانية
    // بتقرا من `/dev/tty`، وده كان آخر واحد لسه على `read` العادية.
    const code = SH.split("\n")
      .filter((l) => !/^\s*#/.test(l))
      .join("\n");
    expect(code, "معايرة: الحارس شغّال على نصّ فاضي").toContain("asks()");
    expect(code, "الأسرار لازم تتقرا من /dev/tty لما تكون موجودة").toContain("/dev/tty");
  });

  it("لازم يفشل من غير .env.production بدل ما يعمل واحد ناقص", () => {
    const dir = mkdtempSync(join(tmpdir(), "otpkeys-"));
    mkdirSync(join(dir, "scripts"));
    copyFileSync(SCRIPT, join(dir, "scripts/set-otp-keys.sh"));
    chmodSync(join(dir, "scripts/set-otp-keys.sh"), 0o755);
    let code = 0;
    let out = "";
    try {
      out = execFileSync("setsid", ["-w", "bash", "scripts/set-otp-keys.sh"], {
        cwd: dir,
        input: "\n\n\n",
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch (e: any) {
      code = e.status ?? 1;
      out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
    }
    expect(code).not.toBe(0);
    expect(out).toContain("setup-env.sh");
  });
});
