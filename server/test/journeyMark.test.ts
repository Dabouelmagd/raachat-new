/**
 * حوارس على **علامة الرحلة اليومية** وفحصها في المراقبة.
 *
 * والحكم على **السلوك** مش على شكل النصّ: كتلة الفحص بتتاخد من `monitor.sh`
 * نفسه بحدودها (عنوان لعنوان — مش نافذة بايتات، درس `turnCheck`) وبتتشغّل بـ`sh`
 * ببدائل لـ`ok`/`fail`/`cfg`. نفس نمط `deployPrune` و`backupDrive`.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MONITOR = fs.readFileSync(path.join(ROOT, "scripts/monitor.sh"), "utf8");
const MARK_LIB = path.join(ROOT, "scripts/lib/journeymark.sh");

let dir: string;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "journey-")); });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

const sh = (script: string) => execFileSync("sh", ["-c", script], { cwd: dir, encoding: "utf8" });

/** كتلة فحص الرحلة من monitor.sh، بحدودها: من عنوان ١١ لعنوان التنبيه */
function journeyBlock(): string {
  const start = MONITOR.indexOf("# ١١) الرحلة اليومية");
  const end = MONITOR.indexOf("# ── التنبيه", start);
  expect(start, "كتلة فحص الرحلة مش موجودة في monitor.sh").toBeGreaterThan(-1);
  expect(end, "نهاية الكتلة مش موجودة").toBeGreaterThan(start);
  return MONITOR.slice(start, end);
}

/** بيشغّل الكتلة ببدائل، ويرجّع السطور اللي اتطبعت */
function runBlock(opts: { mark?: string; email?: string; password?: string; maxAge?: number }): string {
  const pre = [
    `. ${JSON.stringify(MARK_LIB)}`,
    `JOURNEY_MARK=${JSON.stringify(path.join(dir, ".journey-last"))}`,
    `MAX_JOURNEY_AGE_H=${opts.maxAge ?? 26}`,
    `ok() { echo "OK|$1|$2"; }`,
    `fail() { echo "FAIL|$1|$2"; }`,
    // cfg بيقرا من .env.production — هنا بديل بسيط
    `cfg() { case "$1" in JOURNEY_EMAIL1) printf '%s' ${JSON.stringify(opts.email ?? "")};; JOURNEY_PASSWORD) printf '%s' ${JSON.stringify(opts.password ?? "")};; esac; }`,
  ].join("\n");
  if (opts.mark !== undefined) fs.writeFileSync(path.join(dir, ".journey-last"), opts.mark);
  return sh(`${pre}\n${journeyBlock()}`);
}

const nowEpoch = () => Math.floor(Date.now() / 1000);

describe("مكتبة العلامة", () => {
  it("بتكتب وبتقرا الملخّص والعمر", () => {
    const out = sh(`. ${JSON.stringify(MARK_LIB)}; JOURNEY_MARK=m; journey_mark_write "ok 12/12"; journey_mark_age_h m; journey_mark_summary m`);
    const [age, summary] = out.trim().split("\n");
    expect(Number(age)).toBe(0);
    expect(summary).toBe("ok 12/12");
  });

  it("🔴 العمر من الوقت المكتوب جوّه الملف — مش من mtime", () => {
    const old = nowEpoch() - 40 * 3600;
    const f = path.join(dir, "m");
    fs.writeFileSync(f, `${old} 2026-01-01 00:00:00UTC ok 12/12\n`);
    // touch بيخلّي mtime دلوقتي — ملف عمره ٤٠ ساعة بيبان طازة للي بيحكم بـmtime
    fs.utimesSync(f, new Date(), new Date());
    const age = Number(sh(`. ${JSON.stringify(MARK_LIB)}; journey_mark_age_h m`).trim());
    expect(age, "لو الحكم بـmtime، علامة قديمة بتبان طازة والمراقبة تقول تمام على رحلة واقفة").toBe(40);
  });

  it("الحالات الشاذة بترجّع سببًا مش رقمًا", () => {
    expect(sh(`. ${JSON.stringify(MARK_LIB)}; journey_mark_age_h nope`).trim()).toBe("missing");
    fs.writeFileSync(path.join(dir, "bad"), "مش-رقم شيء\n");
    expect(sh(`. ${JSON.stringify(MARK_LIB)}; journey_mark_age_h bad`).trim()).toBe("unreadable");
    fs.writeFileSync(path.join(dir, "fut"), `${nowEpoch() + 9999} x ok 1/1\n`);
    expect(sh(`. ${JSON.stringify(MARK_LIB)}; journey_mark_age_h fut`).trim()).toBe("future");
  });
});

describe("فحص الرحلة في monitor.sh", () => {
  it("مش متظبط = مفيش فحص خالص (حالة معروفة مش عطل)", () => {
    expect(runBlock({ email: "", password: "" }).trim()).toBe("");
  });

  it("علامة طازة وناجحة = ok", () => {
    const out = runBlock({ email: "a@b.c", password: "x", mark: `${nowEpoch() - 3600} t ok 12/12\n` });
    expect(out).toMatch(/^OK\|journey\|/);
    expect(out).toContain("ok 12/12");
  });

  it("🔴 علامة طازة وفاشلة = fail — مش «قديمة»", () => {
    const out = runBlock({ email: "a@b.c", password: "x", mark: `${nowEpoch() - 3600} t fail 2/12: login:1,send\n` });
    expect(out).toMatch(/^FAIL\|journey\|/);
    expect(out, "لازم يسمّي الخطوات الفاشلة في التنبيه نفسه").toContain("login:1,send");
  });

  it("علامة قديمة = fail (الكرون واقف) حتى لو نتيجتها كانت ناجحة", () => {
    const out = runBlock({ email: "a@b.c", password: "x", mark: `${nowEpoch() - 40 * 3600} t ok 12/12\n` });
    expect(out).toMatch(/^FAIL\|journey\|/);
    expect(out, "نتيجة أول امبارح مابتقولش إن التطبيق شغّال النهاردة").toMatch(/الكرون اليومي واقف/);
  });

  it("مفيش علامة خالص = fail وبيقول يثبّت الكرون", () => {
    const out = runBlock({ email: "a@b.c", password: "x" });
    expect(out).toMatch(/^FAIL\|journey\|/);
    expect(out).toMatch(/install-journey-cron/);
  });
});

describe("daily-journey.sh", () => {
  const SCRIPT = fs.readFileSync(path.join(ROOT, "scripts/daily-journey.sh"), "utf8");

  it("🔴 بيكتب العلامة في الفشل كمان — مش في النجاح بس", () => {
    // لو العلامة اتكتبت في النجاح بس، الرحلة اللي بتفشل كل يوم تبان **قديمة**
    // بدل ما تبان **فاشلة** — رسالتان مختلفتان تمامًا للي بيقرا التنبيه.
    const write = SCRIPT.indexOf("journey_mark_write");
    expect(write).toBeGreaterThan(-1);
    const before = SCRIPT.slice(0, write);
    expect(before, "الكتابة لازم تكون برّه أي شرط نجاح").not.toMatch(/if\s+\[\s+"\$RC"\s*=\s*"0"\s*\][^\n]*\n[^\n]*journey_mark_write/);
    expect(SCRIPT).toMatch(/العلامة بتتكتب في الحالتين/);
  });

  it("بيقفل stdin — وإلا بيعلّق للأبد لما يتشغّل بالإيد", () => {
    expect(SCRIPT, "درس ٤ نوفمبر: docker compose exec -T بيستنى stdin يقفل").toMatch(/^exec < \/dev\/null$/m);
  });

  it("مابيستخدمش sed في كتابة .env.production — كلمة السر ممكن تبوّظه", () => {
    const put = SCRIPT.slice(SCRIPT.indexOf("put_key()"), SCRIPT.indexOf("if [ \"$MODE\" = \"--setup\" ]"));
    expect(put, "قيمة فيها | أو & أو \\ بتكسر الاستبدال").not.toMatch(/\bsed\b/);
  });

  it("كلمة السر بتتمرّر من البيئة مش من سطر الأوامر", () => {
    // `-e NAME=value` بيبان في ps على سيرفر مشترك؛ `-e NAME` بياخدها من البيئة
    expect(SCRIPT).toMatch(/-e JOURNEY_PASSWORD(?!=)/);
    expect(SCRIPT).not.toMatch(/-e JOURNEY_PASSWORD=/);
  });
});
