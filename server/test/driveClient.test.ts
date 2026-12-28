/**
 * `client_id` خاص لرفع النسخ على جوجل درايف (`scripts/set-drive-client.sh`).
 *
 * الاختبارات **بتشغّل السكربت فعلًا** على ملف إعداد rclone مؤقت ببديل لـ`rclone`
 * — فالحكم على **اللي اتكتب في الملف واللي اتراجع**، مش على شكل النصّ. نفس نمط
 * `emailFrom.test.ts` و`backupDrive.test.ts`.
 *
 * 🔴 وأهم تلات حاجات متفحوصة هنا:
 *   ١) **السرّ مابيظهرش ولا بيدخل سطر الأوامر** — البديل بيسجّل كل `argv` بتاعته،
 *      والفحص إن السرّ مش فيها ولا في ناتج السكربت. `ps` بيعرض الأوامر لكل
 *      مستخدمي السيرفر المشترك، وفيه أتوميشن مشروع تاني بصلاحية root عليه.
 *   ٢) **ريموت المشروع التاني مابيتلمسش** — `homeme-offsite` موجود فعلًا في نفس
 *      الملف على السيرفر، والقاعدة إن أي شغل مايلمسش مشروعًا تانيًا. الفحص
 *      بمقارنة بايت ببايت.
 *   ٣) **التراجع** — أي فشل في الفحص الإيجابي بيرجّع الملف زي ما كان بالظبط،
 *      فالرفع الشغّال مايقفش بسبب محاولة ضبط فشلت.
 *
 * 🔴 والسكربت بيتشغّل بـ`setsid -w`: بيقرا الأسرار من `/dev/tty` لما يكون فيه
 * طرفية وبيرجع لـstdin لما مفيش. من غير `setsid` الفرع بيختلف بين جهازي وبين
 * الـCI (الطرفية بتتورّث)، فالاختبار يعدّي هنا ويعلّق هناك — أو العكس.
 */
import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SCRIPT = path.join(ROOT, "scripts/set-drive-client.sh");
const HELPER = path.join(ROOT, "scripts/lib/rcloneconf.py");

const CID = "1234567890-abcdefghijklmnop.apps.googleusercontent.com";
const SECRET = "GOCSPX-sEcReT-vAlUe-0123456789";
/** توكن بشكل rclone الحقيقي — ومعاه `refresh_token` وإلا التجديد مستحيل */
const TOKEN = '{"access_token":"ya29.FAKE","token_type":"Bearer","refresh_token":"1//FAKEREFRESH","expiry":"2030-06-01T00:00:00.000000000Z"}';

const made: string[] = [];
afterEach(() => { for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

/** ملف إعداد فيه ريموت مشروع تاني **قبل** بتاعنا وواحد بعده — الفحص على الاتنين */
const CONF_FIXTURE = `# ملف إعداد rclone
[homeme-offsite]
type = drive
scope = drive.file
client_id = homeme-project.apps.googleusercontent.com
client_secret = GOCSPX-homeme-secret
token = {"access_token":"HOMEME","refresh_token":"HOMEMEREFRESH","expiry":"2030-01-01T00:00:00Z"}

[rachat-drive]
type = drive
scope = drive.file
token = {"access_token":"OLD","refresh_token":"OLDREFRESH","expiry":"2030-01-01T00:00:00Z"}

[some-other-project]
type = s3
provider = Wasabi
`;

type Opts = {
  /** rclone authorize بيفشل فيرجع بلا توكن (مسار اللصق اليدوي) */
  authorizeFails?: boolean;
  /** rcat بيفشل — الرفع نفسه مش شغّال بالمفتاح الجديد */
  rcatFails?: boolean;
  /** cat بيرجّع محتوى مختلف — الملف وصل ناقصًا */
  catWrong?: boolean;
  /** lsd بيرجّع مجلدات — يعني النطاق اتوسّع برّه drive.file */
  lsdDirs?: boolean;
  /** التوكن اللي authorize بيطلّعه */
  token?: string;
  /** مفيش ريموت بتاعنا في الملف خالص */
  conf?: string;
};

function world(opts: Opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rc-client-"));
  made.push(dir);
  const bin = path.join(dir, "bin");
  const drive = path.join(dir, "drive");
  fs.mkdirSync(bin, { recursive: true });
  fs.mkdirSync(drive, { recursive: true });
  fs.mkdirSync(path.join(dir, "scripts/lib"), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(dir, "scripts/set-drive-client.sh"));
  fs.copyFileSync(HELPER, path.join(dir, "scripts/lib/rcloneconf.py"));
  fs.writeFileSync(path.join(dir, ".env.production"), "JWT_SECRET=x\nBACKUP_KEY=test-backup-key\n");

  const conf = path.join(dir, "rclone.conf");
  fs.writeFileSync(conf, opts.conf ?? CONF_FIXTURE);

  const tok = (opts.token ?? TOKEN).replace(/'/g, "'\\''");
  // البديل بيسجّل **كل** معاملاته في ملف — ده دليل إن السرّ مش في سطر الأوامر
  fs.writeFileSync(path.join(bin, "rclone"), `#!/bin/sh
printf '%s\\n' "$*" >> '${dir}/rclone-argv'
D='${drive}'
sub="$1"; shift
case "$sub" in
  config) [ "$1" = file ] && { echo "Configuration file is stored at:"; echo '${conf}'; exit 0; }; exit 0 ;;
  authorize)
    ${opts.authorizeFails ? 'echo "couldn\'t get auth" >&2; exit 1' : `
    echo "If your browser does not open automatically go to the following link: http://127.0.0.1:53682/auth?state=xx" >&2
    echo "Paste the following into your remote machine --->"
    printf '%s\\n' '${tok}'
    echo "<---End paste"
    exit 0`} ;;
  lsd) ${opts.lsdDirs ? `echo "         -1 2026-01-01 00:00:00        -1 My Drive Folder"` : ":"}; exit 0 ;;
  lsf) tgt=$(printf '%s' "$1" | sed 's#^[^:]*:##'); [ -d "$D/$tgt" ] && (cd "$D/$tgt" && ls -1 2>/dev/null); exit 0 ;;
  rcat) tgt=$(printf '%s' "$1" | sed 's#^[^:]*:##')
    ${opts.rcatFails ? 'cat > /dev/null; exit 1' : 'mkdir -p "$(dirname "$D/$tgt")"; cat > "$D/$tgt"; exit 0'} ;;
  cat) tgt=$(printf '%s' "$1" | sed 's#^[^:]*:##')
    ${opts.catWrong ? 'echo "DIFFERENT"; exit 0' : 'cat "$D/$tgt" 2>/dev/null; exit 0'} ;;
  deletefile) tgt=$(printf '%s' "$1" | sed 's#^[^:]*:##'); rm -f "$D/$tgt"; exit 0 ;;
esac
exit 0
`);
  fs.chmodSync(path.join(bin, "rclone"), 0o755);
  return { dir, bin, conf, drive, before: fs.readFileSync(conf, "utf8") };
}

type W = ReturnType<typeof world>;

function run(w: W, args: string[] = [], input = "") {
  const r = spawnSync("setsid", ["-w", "bash", path.join(w.dir, "scripts/set-drive-client.sh"), ...args], {
    cwd: w.dir, encoding: "utf8", input, timeout: 30_000,
    env: { ...process.env, PATH: `${w.bin}:${process.env.PATH}`, DRIVE_FOLDER: "bk" },
  });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") };
}

/** معاملات rclone زي ما البديل سجّلها — سطر لكل نداء */
const argv = (w: W) =>
  fs.existsSync(path.join(w.dir, "rclone-argv"))
    ? fs.readFileSync(path.join(w.dir, "rclone-argv"), "utf8")
    : "";

/** جسم مقطع واحد من ملف الإعداد (بترويسته) */
function section(text: string, name: string) {
  const parts = text.split(/^(?=\[)/m);
  return parts.find((p) => p.startsWith(`[${name}]`)) ?? "";
}
const confNow = (w: W) => fs.readFileSync(w.conf, "utf8");
const keyOf = (text: string, name: string, key: string) =>
  new RegExp(`^${key}\\s*=\\s*(.*)$`, "m").exec(section(text, name))?.[1]?.trim();

describe("client_id خاص لدرايف", () => {
  it("بيكتب المفتاح والسرّ والتوكن، وبيعدّي الفحص الإيجابي", () => {
    const w = world();
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.out).toContain("DRIVE-CLIENT-OK");
    expect(r.code).toBe(0);
    const after = confNow(w);
    expect(keyOf(after, "rachat-drive", "client_id")).toBe(CID);
    expect(keyOf(after, "rachat-drive", "client_secret")).toBe(SECRET);
    expect(keyOf(after, "rachat-drive", "token")).toContain("1//FAKEREFRESH");
  });

  it("🔴 السرّ مابيظهرش في ناتج السكربت ولا في سطر أوامر rclone", () => {
    const w = world();
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.out).toContain("DRIVE-CLIENT-OK");
    // الناتج ممكن يتلزق في شات أو يتبعت، والـargv بيبان في `ps` لكل مستخدمي السيرفر
    expect(r.out).not.toContain(SECRET);
    expect(argv(w)).not.toContain(SECRET);
    // والتوكن نفسه سرّ (فيه refresh_token دائم)
    expect(r.out).not.toContain("1//FAKEREFRESH");
    expect(argv(w)).not.toContain("1//FAKEREFRESH");
  });

  it("🔴 ريموت المشروع التاني مابيتلمسش — مقارنة بايت ببايت", () => {
    const w = world();
    run(w, [], `${CID}\n${SECRET}\n`);
    const after = confNow(w);
    expect(section(after, "homeme-offsite")).toBe(section(w.before, "homeme-offsite"));
    expect(section(after, "some-other-project")).toBe(section(w.before, "some-other-project"));
  });

  it("🔴 بيزوّد تاريخ انتهاء التوكن للماضي فالتجديد يتجرّب فورًا مش بعد ساعة", () => {
    const w = world();
    run(w, [], `${CID}\n${SECRET}\n`);
    const t = JSON.parse(keyOf(confNow(w), "rachat-drive", "token")!);
    expect(new Date(t.expiry).getTime()).toBeLessThan(Date.now());
    // والـrefresh_token لازم يفضل زي ما هو وإلا التجديد نفسه مستحيل
    expect(t.refresh_token).toBe("1//FAKEREFRESH");
  });

  it("🔴 الرفع لو فشل بالمفتاح الجديد: الإعداد بيرجع زي ما كان بالظبط", () => {
    const w = world({ rcatFails: true });
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("بنرجّع الإعداد القديم");
    expect(confNow(w)).toBe(w.before);
  });

  it("🔴 الملف لو رجع مختلفًا عن اللي اترفع: تراجع كمان", () => {
    const w = world({ catWrong: true });
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.code).not.toBe(0);
    expect(confNow(w)).toBe(w.before);
  });

  it("🔴 النطاق لو اتوسّع برّه drive.file: تراجع ورسالة صريحة", () => {
    const w = world({ lsdDirs: true });
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("النطاق اتوسّع");
    expect(confNow(w)).toBe(w.before);
  });

  it("توكن بلا refresh_token بيترفض ومفيش حاجة بتتكتب", () => {
    const w = world({ token: '{"access_token":"ya29.X","token_type":"Bearer","expiry":"2030-01-01T00:00:00Z"}' });
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("refresh_token");
    expect(confNow(w)).toBe(w.before);
  });

  it("Client ID بشكل غلط بيترفض قبل ما يتسأل على السرّ", () => {
    const w = world();
    const r = run(w, [], "just-a-random-string\n");
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("apps.googleusercontent.com");
    expect(confNow(w)).toBe(w.before);
    // ومفيش ولا نداء authorize اتعمل
    expect(argv(w)).not.toContain("authorize");
  });

  it("سرّ قصير بيترفض", () => {
    const w = world();
    const r = run(w, [], `${CID}\nshort\n`);
    expect(r.code).not.toBe(0);
    expect(confNow(w)).toBe(w.before);
    expect(argv(w)).not.toContain("authorize");
  });

  it("لو الموافقة فشلت بيسأل على التوكن بالإيد وبيكمّل", () => {
    const w = world({ authorizeFails: true });
    const r = run(w, [], `${CID}\n${SECRET}\n${TOKEN}\n`);
    expect(r.out).toContain("DRIVE-CLIENT-OK");
    expect(keyOf(confNow(w), "rachat-drive", "client_id")).toBe(CID);
  });

  it("مفيش ريموت بتاعنا = وقوف بلا كتابة", () => {
    const w = world({ conf: "[homeme-offsite]\ntype = drive\n" });
    const r = run(w, [], `${CID}\n${SECRET}\n`);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("مفيش ريموت");
    expect(confNow(w)).toBe(w.before);
  });

  it("--check بيقول إن المفتاح مش متضبط ومابيكتبش حاجة", () => {
    const w = world();
    const r = run(w, ["--check"]);
    expect(r.code).toBe(0);
    expect(r.out).toContain("مش** متضبط");
    expect(confNow(w)).toBe(w.before);
  });

  it("--check بعد الضبط بيقول متضبط ومابيعرضش السرّ", () => {
    const w = world();
    run(w, [], `${CID}\n${SECRET}\n`);
    const r = run(w, ["--check"]);
    expect(r.out).toContain("client_id خاص متضبط");
    expect(r.out).toContain("النطاق لسه محصورًا");
    expect(r.out).not.toContain(SECRET);
    expect(r.out).not.toContain(CID); // حتى المفتاح العام مابنطبعوش — الطول بس
  });

  it("معامل مش معروف بيترفض", () => {
    const w = world();
    const r = run(w, ["--force"]);
    expect(r.code).not.toBe(0);
    expect(confNow(w)).toBe(w.before);
  });
});

describe("حارس rcloneconf.py", () => {
  function helper(conf: string, args: string[], env: Record<string, string> = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rc-conf-"));
    made.push(dir);
    const p = path.join(dir, "rclone.conf");
    fs.writeFileSync(p, conf);
    const r = spawnSync("python3", [HELPER, ...args.map((a) => (a === "CONF" ? p : a))], {
      encoding: "utf8", env: { ...process.env, ...env }, timeout: 15_000,
    });
    return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? ""), text: fs.readFileSync(p, "utf8") };
  }

  it("القيمة بتتاخد من البيئة — ومن غيرها بيقف", () => {
    const r = helper(CONF_FIXTURE, ["set", "CONF", "rachat-drive", "client_id"]);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("RCCONF_CLIENT_ID");
    expect(r.text).toBe(CONF_FIXTURE);
  });

  it("قيمة فيها سطر جديد بتترفض — بتكسر ملف الإعداد", () => {
    const r = helper(CONF_FIXTURE, ["set", "CONF", "rachat-drive", "token"], { RCCONF_TOKEN: "a\nb" });
    expect(r.code).not.toBe(0);
    expect(r.text).toBe(CONF_FIXTURE);
  });

  it("السرّ بحروف خاصة بيتكتب بالحرف", () => {
    const odd = "GOCSPX-a/b+c\\d$e&f";
    const r = helper(CONF_FIXTURE, ["set", "CONF", "rachat-drive", "client_secret"], { RCCONF_CLIENT_SECRET: odd });
    expect(r.code).toBe(0);
    expect(keyOf(r.text, "rachat-drive", "client_secret")).toBe(odd);
  });
});
