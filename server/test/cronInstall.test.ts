/**
 * حوارس على **سكربتات تثبيت الكرون التلاتة** — وهي كانت بلا أي اختبار
 * (`install-monitor-cron.sh` · `install-backup-cron.sh` · `install-journey-cron.sh`).
 *
 * والسيرفر **مشترك**، فالعطل هنا مش بيوقّف رع شات — بيوقّف مشروعًا تانيًا:
 *   • `| crontab -` بيكتب **فوق جدول المستخدم كله**، فأي مشروع تاني في الجدول يضيع.
 *   • واسم ملف في `/etc/cron.d` فيه **نقطة** بيتسكّت في صمت (دليل Debian بتاع cron:
 *     الأسماء لازم تكون حروف وأرقام و`_` و`-` وبس، و«any file containing dots will
 *     be ignored») — يعني التثبيت يقول ✅ والكرون عمره ما بيشتغل.
 *
 * والحكم على **اللي بيتكتب فعلًا**: كتلة التوليد بتتاخد من كل سكربت بحدودها
 * وبتتشغّل بـ`sh` على مجلد مؤقت بمتغيّراتها محقونة — نفس نمط `deployPrune`
 * و`journeyMark` و`backupDrive`.
 *
 * 🔴 **وفحص الـ`crontab` بيقرا النصّ الخام بالتعليقات عن قصد** — عكس قاعدة
 * «الحكم على الكود بعد شيل التعليقات» في باقي الحوارس. السبب إن الخطر هنا **هو**
 * التعليق نفسه: أمر مكتوب في ترويسة سكربت هو أمر حد هيلزقه (درس `> [!WARNING]`
 * و«code block للأوامر اللي بتتلزق في الشِل وبس»).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SCRIPTS = path.join(ROOT, "scripts");

/** السكربتات التلاتة: الملف · متغيّر وجهة الكرون · المتغيّرات اللي الكتلة محتاجاها. */
const INSTALLERS = [
  { file: "install-monitor-cron.sh", destVar: "DEST", env: { EVERY: "10" } },
  { file: "install-backup-cron.sh", destVar: "DEST", env: { AT: "40 4" } },
  { file: "install-journey-cron.sh", destVar: "CRON", env: { AT: "20 3 * * *" } },
] as const;

const read = (f: string) => fs.readFileSync(path.join(SCRIPTS, f), "utf8");

/** قيمة متغيّر مُسنَد حرفيًا في السكربت (`DEST=/etc/cron.d/x`). */
function literal(src: string, name: string): string {
  const m = new RegExp(`^${name}=(\\S+)`, "m").exec(src);
  if (!m) throw new Error(`مفيش إسناد لـ${name}`);
  return m[1];
}

/**
 * الميعاد الافتراضي من `AT="${AT:-...}"` — ومابيتقراش بـ`literal` لأن القيمة
 * **فيها مسافات** (`40 4`)، فـ`(\S+)` بتقطعها وترجّع `"${AT:-40`. الفحص الأول
 * عدّى بالغلط القريب ده (القيمتان اختلفتا، إنما مش القيمتين الحقيقيتين).
 */
function atDefault(src: string): string {
  const m = /^AT="\$\{AT:-([^}]+)\}"/m.exec(src);
  if (!m) throw new Error("ملقيتش الميعاد الافتراضي");
  return m[1];
}

/** الدقيقة والساعة من ميعاد كرون. */
const hhmm = (at: string) => at.trim().split(/\s+/).slice(0, 2).join(" ");

/**
 * كتلة التوليد: من أول سطر بيفتح الكتابة في ملف الكرون لحد سطر `touch "$LOG"`.
 * بحدودها — مش نافذة بايتات (درس `turnCheck`).
 */
function writeBlock(src: string, destVar: string): string {
  const start = src.search(new RegExp(`^(\\{|cat > "\\$${destVar}" <<EOF)$`, "m"));
  const endMatch = /^touch "\$LOG".*$/m.exec(src);
  if (start < 0 || !endMatch) throw new Error("ملقيتش كتلة التوليد");
  const end = endMatch.index + endMatch[0].length;
  if (end <= start) throw new Error("حدود الكتلة مقلوبة");
  return src.slice(start, end);
}

/** بيشغّل كتلة التوليد بـ`sh` على مجلد مؤقت، وبيرجّع اللي اتكتب. */
function runBlock(file: string, destVar: string, env: Record<string, string>) {
  const src = read(file);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cron-"));
  try {
    const dest = path.join(dir, path.basename(literal(src, destVar)));
    const log = path.join(dir, "test.log");
    execFileSync("sh", ["-c", writeBlock(src, destVar)], {
      encoding: "utf8",
      env: { ...process.env, ...env, [destVar]: dest, LOG: log, HERE: "/opt/rachat", DIR: "/opt/rachat" },
    });
    return { content: fs.readFileSync(dest, "utf8"), logExists: fs.existsSync(log) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("سكربتات تثبيت الكرون — السيرفر مشترك", () => {
  it("🔴 مفيش ولا سكربت بيصبّ في `crontab` (بيكتب فوق جدول المشاريع التانية)", () => {
    const offenders: string[] = [];
    for (const f of fs.readdirSync(SCRIPTS)) {
      if (!f.endsWith(".sh")) continue;
      const src = fs.readFileSync(path.join(SCRIPTS, f), "utf8");
      src.split("\n").forEach((line, i) => {
        // الصبّ في crontab هو الخطر (بيستبدل الجدول كله). والذكر **بين علامتين
        // مائلتين** كلام مش أمر، فبيتشال قبل الفحص — من غير كده التعليق اللي
        // بيحذّر من الأمر بيسقّط الحارس على ملف متصلَّح (الفخّ ده حصل فعلًا هنا،
        // وهو نفس عائلة درس حارس `Capacitor.Plugins`).
        const code = line.replace(/`[^`]*`/g, "");
        if (/\|\s*crontab\b/.test(code)) offenders.push(`scripts/${f}:${i + 1}`);
      });
    }
    expect(
      offenders,
      `أمر بيصبّ في crontab — بيستبدل جدول root كله فمشاريع السيرفر التانية تضيع. استخدمي ملف في /etc/cron.d:\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("الحارس شايف السكربتات فعلًا (مش بيعدّي على مجموعة فاضية)", () => {
    const shells = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith(".sh"));
    expect(shells.length, "ملقيتش سكربتات في scripts/ — الفحص اللي فوق بلا معنى").toBeGreaterThan(10);
  });

  it.each(INSTALLERS)("$file — وجهته في /etc/cron.d واسمها بلا نقطة", ({ file, destVar }) => {
    const dest = literal(read(file), destVar);
    expect(dest, `${file}: الوجهة لازم تكون في /etc/cron.d`).toMatch(/^\/etc\/cron\.d\//);
    const name = path.basename(dest);
    // دليل Debian بتاع cron: الأسماء زي run-parts — حروف وأرقام و_ و- وبس،
    // و«any file containing dots will be ignored» **في صمت**.
    expect(
      name,
      `${file}: اسم ملف الكرون «${name}» فيه حرف برّه [A-Za-z0-9_-] — كرون هيتجاهله في صمت والتثبيت هيقول ✅`,
    ).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each(INSTALLERS)("$file — بيرفض غير root قبل أي كتابة", ({ file }) => {
    const src = read(file);
    const rootGate = src.search(/\[ "\$\(id -u\)" = "0" \]/);
    const firstWrite = src.search(/^(\{|cat > "\$(DEST|CRON)" <<EOF)$/m);
    expect(rootGate, `${file}: مفيش فحص root`).toBeGreaterThan(-1);
    expect(firstWrite, `${file}: ملقيتش كتلة الكتابة`).toBeGreaterThan(-1);
    expect(rootGate, `${file}: فحص root جايّ بعد الكتابة`).toBeLessThan(firstWrite);
  });

  it.each(INSTALLERS)("$file — بيكتب PATH وحقل المستخدم root في السطر", ({ file, destVar, env }) => {
    const { content, logExists } = runBlock(file, destVar, env);
    // كرون بيشتغل بـPATH مختصر مافيهوش /usr/local/bin، وdocker في /usr/bin.
    expect(content, `${file}: الملف المولَّد مافيهوش PATH=`).toMatch(/^PATH=\/.*\/usr\/bin/m);
    // صيغة /etc/cron.d فيها حقل مستخدم بعد الخمس خانات — من غيره كرون بيرفض السطر.
    const job = content.split("\n").find((l) => / root /.test(l));
    expect(job, `${file}: مفيش سطر فيه حقل المستخدم root`).toBeTruthy();
    expect(job!.split(/\s+/).slice(0, 6)[5], `${file}: حقل المستخدم مش في مكانه السادس`).toBe("root");
    expect(logExists, `${file}: ملف اللوج ما اتعملش`).toBe(true);
  });

  it("الرحلة والنسخ مش بيتزاحموا على نفس الساعة (سيرفر ٤ جيجا مشترك)", () => {
    const backup = hhmm(atDefault(read("install-backup-cron.sh")));
    const journey = hhmm(atDefault(read("install-journey-cron.sh")));
    // الاستخراج نفسه لازم يبان صح، وإلا المقارنة بتعدّي على قيمتين مقطوعتين.
    expect(backup, "ميعاد النسخ مش «دقيقة ساعة»").toMatch(/^\d+ \d+$/);
    expect(journey, "ميعاد الرحلة مش «دقيقة ساعة»").toMatch(/^\d+ \d+$/);
    expect(
      journey,
      `الرحلة والنسخ على نفس الميعاد (${journey} UTC) — هيتزاحموا على سيرفر مشترك`,
    ).not.toBe(backup);
  });
});
