import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, copyFileSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/**
 * حارس `scripts/set-banned-words.sh` — السكربت نفسه، مش مكتباته.
 *
 * المكتبتان (`bannedcheck.mjs` و`bannedprobe.mjs`) متفحوصتان في
 * `bannedWords.test.ts`، و**السكربت كان بلا أي اختبار** — وهو اللي بيقرّر
 * إيه اللي يتكتب في `.env.production` وإمتى تتطبع ✅.
 *
 * الحكم هنا على **سلوكه**: إيه اللي اتكتب في الملف، إيه اللي اتطبع، وبكام خرج —
 * مش على شكل نصّه. بديل لـ`docker` بيحاكي الحاوية: `run` بيشغّل الفحص القبلي
 * فعلًا، و`exec` بيشغّل الفاحص بـ`BANNED_WORDS` **المقروء من الملف** (زي ما
 * الحاوية بتاخده)، و`up -d api` بيقول Started.
 */

const ROOT = resolve(import.meta.dirname, "../..");
const SCRIPT = join(ROOT, "scripts/set-banned-words.sh");
const SH = readFileSync(SCRIPT, "utf8");
/**
 * الكود بعد شيل التعليقات — التعليق اللي بيشرح عطلًا بيسمّيه بالضرورة.
 * **والأسطر المكمَّلة بـ`\` بتتلمّ في سطر واحد**: الحكم على الأمر مش على السطر.
 * من غير اللمّ ده، `$DC exec … \` في سطر و`node …` في اللي بعده بيتقرا
 * «نداء node على المضيف» — وهو جوه حاوية (سقط فعلًا على سكربت سليم).
 */
const CODE = SH.split("\n")
  .filter((l) => !/^\s*#/.test(l))
  .join("\n")
  .replace(/\\\n\s*/g, " ");

const GOOD = "مسيئهاولي\nمسيئهتانيه\n";

type Opts = { mode?: number; probeFailFirst?: number; forceWorking?: boolean; noContainer?: boolean };

const world = (env: string, opts: Opts = {}) => {
  const dir = mkdtempSync(join(tmpdir(), "rc-banned-"));
  mkdirSync(join(dir, "scripts/lib"), { recursive: true });
  copyFileSync(SCRIPT, join(dir, "scripts/set-banned-words.sh"));
  for (const f of ["bannedcheck.mjs", "bannedprobe.mjs"]) {
    copyFileSync(join(ROOT, "scripts/lib", f), join(dir, "scripts/lib", f));
  }
  writeFileSync(join(dir, ".env.production"), env, { mode: opts.mode ?? 0o600 });
  writeFileSync(join(dir, "docker-compose.prod.yml"), "services:\n  api: {}\n");

  // فلتر مبسّط بنفس قاعدة السيرفر (تطابق جزء من النص بعد التطبيع). الفلتر
  // الحقيقي متفحوص في bannedWords.test.ts؛ اللي يهمّ هنا سلوك السكربت.
  writeFileSync(
    join(dir, "filter.mjs"),
    `import { norm } from "./scripts/lib/bannedcheck.mjs";
export function assertClean(ctx, ...texts) {
  const words = String(ctx.config.BANNED_WORDS || "").split(",").map((w) => w.trim()).filter(Boolean);
  for (const t of texts) { const n = norm(String(t || "")); for (const w of words) if (n.includes(w)) throw new Error("banned"); }
}
`,
  );

  const bin = join(dir, "bin");
  mkdirSync(bin);
  // الاستقصاء بينام بين المحاولات — بلا البديل ده كل تشغيلة فاشلة تاخد ٤٠ ثانية
  writeFileSync(join(bin, "sleep"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  writeFileSync(
    join(bin, "docker"),
    `#!/bin/sh
for a in "$@"; do
  case "$a" in
    run)  exec node --input-type=module - ;;
    exec) break ;;
    up)   echo "Container rachat-api-1 Started"; exit 0 ;;
  esac
done
# فرع exec: حاوية الـ api
${opts.noContainer ? 'echo "Error: No such container: rachat-api-1" >&2; exit 1' : ""}
N=0; [ -f calls ] && N=$(cat calls)
N=$((N+1)); echo "$N" > calls
[ "$N" -le ${opts.probeFailFirst ?? 0} ] && { echo "api is starting" >&2; exit 1; }
if grep -q '^BANNED_WORDS=' .env.production; then
  BANNED_WORDS=$(sed -n 's/^BANNED_WORDS=//p' .env.production | head -1)
  ${opts.forceWorking ? 'BANNED_WORDS="مسييهاولي"' : ""}
  export BANNED_WORDS
fi
RC_FILTER_LIB="$PWD/filter.mjs"; export RC_FILTER_LIB
exec node --input-type=module -
`,
    { mode: 0o755 },
  );
  return { dir, bin };
};

const run = (env: string, args: string[], answers: string[] = [], opts: Opts = {}) => {
  const { dir, bin } = world(env, opts);
  let out = "";
  let code = 0;
  try {
    out = execFileSync("setsid", ["-w", "bash", "scripts/set-banned-words.sh", ...args], {
      cwd: dir,
      input: answers.join("\n") + (answers.length ? "\n" : ""),
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    });
  } catch (e) {
    const err = e as { status?: number; stdout?: string; stderr?: string };
    code = err.status ?? -1;
    out = (err.stdout ?? "") + (err.stderr ?? "");
  }
  const envOut = readFileSync(join(dir, ".env.production"), "utf8");
  const calls = existsSync(join(dir, "calls")) ? Number(readFileSync(join(dir, "calls"), "utf8")) : 0;
  return { out, code, env: envOut, dir, calls, mode: statSync(join(dir, ".env.production")).mode & 0o777 };
};

const listFile = (dir: string, text: string) => {
  const p = join(dir, "list.txt");
  writeFileSync(p, text);
  return p;
};

/** يكتب القايمة ويشغّل السكربت عليها */
const setList = (env: string, text: string, opts: Opts = {}) => {
  const { dir, bin } = world(env, opts);
  const p = listFile(dir, text);
  let out = "";
  let code = 0;
  try {
    out = execFileSync("setsid", ["-w", "bash", "scripts/set-banned-words.sh", p], {
      cwd: dir,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    });
  } catch (e) {
    const err = e as { status?: number; stdout?: string; stderr?: string };
    code = err.status ?? -1;
    out = (err.stdout ?? "") + (err.stderr ?? "");
  }
  return {
    out,
    code,
    env: readFileSync(join(dir, ".env.production"), "utf8"),
    calls: existsSync(join(dir, "calls")) ? Number(readFileSync(join(dir, "calls"), "utf8")) : 0,
    mode: statSync(join(dir, ".env.production")).mode & 0o777,
  };
};

const BASE = "DOMAIN=raachateg.com\nJWT_SECRET=x\nRESEND_KEY=re_secret123456\n";
const value = (env: string) => env.match(/^BANNED_WORDS=(.*)$/m)?.[1];

describe("ضبط قايمة الكلمات الممنوعة", () => {
  it("معايرة: القايمة السليمة بتتكتب والفلتر بيتأكد جوه الحاوية", () => {
    const r = setList(BASE, GOOD);
    expect(r.code, r.out).toBe(0);
    expect(value(r.env)).toBe("مسييهاولي,مسييهتانيه");
    expect(r.calls, "الفاحص ما اتشغّلش جوه الحاوية").toBeGreaterThan(0);
    expect(r.out).toMatch(/الفلتر شغّال جوه الـ API/);
  });

  it("**القايمة بتعدّي في بيئة العملية مش على الشاشة ولا في سطر الأوامر**", () => {
    const r = setList(BASE, GOOD);
    expect(r.code, r.out).toBe(0);
    // ولا كلمة من القايمة في أي ناتج — ده وعد مكتوب في ترويسة السكربت
    expect(r.out).not.toContain("مسيئهاولي");
    expect(r.out).not.toContain("مسييهاولي");
    expect(r.out).not.toContain("re_secret123456");
  });

  it("🔴 الفحص القبلي جوه حاوية مؤقتة — **مفيش node على المضيف**", () => {
    // ده كان الموضع الوحيد في كل scripts/ اللي بينادي node على السيرفر نفسه،
    // والسيرفر بيبني كله جوه Docker فوجود node عليه مش مضمون.
    const hostNode = CODE.split("\n").filter((l) => /(^|[^-])\bnode\s/.test(l) && !/\$DC|docker/.test(l));
    expect(hostNode, `نداء node على المضيف: ${hostNode.join(" | ")}`).toHaveLength(0);
    expect(CODE).toMatch(/run --rm --no-deps[^\n]*bannedcheck\.mjs|run --rm --no-deps[\s\S]{0,200}bannedcheck\.mjs/);
  });

  it("🔴 القايمة اللي بتحجب كلامًا سليمًا: **مفيش حاجة اتكتبت**", () => {
    const r = setList(BASE, "الجنسيه\nمسيئهتانيه\n");
    expect(r.code).not.toBe(0);
    expect(value(r.env), "اتكتبت قايمة بتحجب كلامًا مشروعًا").toBeUndefined();
    expect(r.calls, "الـapi اتعاد تشغيله رغم إن الفحص القبلي سقط").toBe(0);
  });

  it("🔴 بيستنى الـapi لحد ما يقوم بدل انتظار ثابت — `sleep 5` كانت بتكذب", () => {
    // الـapi بياخد وقتًا مختلفًا حسب حمل السيرفر المشترك. بالانتظار الثابت
    // السكربت كان بيطلّع ❌ على سيرفر **سليم** لسه بيقوم (نفس درس TURN).
    const r = setList(BASE, GOOD, { probeFailFirst: 3 });
    expect(r.code, r.out).toBe(0);
    expect(r.calls, "ما استقصاش — خرج من أول محاولة").toBeGreaterThan(3);
  });

  it("بيفشل لو الـapi ما قامش خالص، والقايمة مكتوبة والرسالة بتقولها", () => {
    const r = setList(BASE, GOOD, { probeFailFirst: 99 });
    expect(r.code).not.toBe(0);
    expect(r.out).toMatch(/اتكتبت بس الفلتر مش مؤكَّد/);
    expect(value(r.env)).toBe("مسييهاولي,مسييهتانيه");
  });

  it("الصلاحية 600 حتى لو السكربت وقع في نصّه على ملف كان 644", () => {
    const r = setList(BASE, "الجنسيه\n", { mode: 0o644 });
    expect(r.code).not.toBe(0);
    expect(r.mode, "الملف فيه JWT_SECRET ومفتاح Resend وفضل مقروءًا للكل").toBe(0o600);
  });
});

describe("إيقاف الفلتر (--off)", () => {
  it("🔴 **بفحص إيجابي إن الإيقاف وصل للعملية** — مش بمجرد إن الأمر عدّى", () => {
    // forceWorking = الحاوية لسه شايفة القايمة القديمة (الإيقاف ماوصلش).
    const r = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--off"], ["نعم"], { forceWorking: true });
    expect(r.code).not.toBe(0);
    expect(r.out).not.toMatch(/✅ الفلتر اتوقف/);
    expect(r.out).toMatch(/الإيقاف ما اتأكدش/);
  });

  it("بينجح لما الفاحص يقول إن القايمة بقت فاضية فعلًا", () => {
    const r = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--off"], ["نعم"]);
    expect(r.code, r.out).toBe(0);
    expect(value(r.env)).toBe("");
    expect(r.out).toMatch(/✅ الفلتر اتوقف/);
  });

  it("بيقبل «نعم» و«أيوه» زي ما بيقبل yes — السؤال بالعربي", () => {
    for (const ans of ["نعم", "أيوه", "ايوة", "yes"]) {
      const r = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--off"], [ans]);
      expect(r.code, `${ans}: ${r.out}`).toBe(0);
    }
  });

  it("أي إجابة تانية = مفيش حاجة اتغيّرت", () => {
    const r = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--off"], ["لأ"]);
    expect(r.code, r.out).toBe(0);
    expect(value(r.env), "القايمة اتفضّيت بلا موافقة").toBe("مسييهاولي");
    expect(r.calls, "الـapi اتعاد تشغيله بلا موافقة").toBe(0);
  });
});

describe("وضع القراءة (--check)", () => {
  it("🔴 الحكم في كود الخروج — تلات حالات بتلات أكواد مش كلها صفر", () => {
    // `|| true` القديمة كانت بتخلّي «شغّال» و«القايمة فاضية» و«الحاوية واقفة»
    // كلهم يخرجوا بصفر: عدّاد نجاح واحد لتلات حالات علاجها مختلف.
    const working = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--check"]);
    expect(working.code, working.out).toBe(0);

    const empty = run(BASE + "BANNED_WORDS=\n", ["--check"]);
    expect(empty.code, empty.out).toBe(2);

    const down = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--check"], [], { noContainer: true });
    expect(down.code, down.out).toBe(1);
    expect(down.out).toMatch(/الحاوية|الـ api/);
  });

  it("مابيكتبش حاجة", () => {
    const r = run(BASE + "BANNED_WORDS=مسييهاولي\n", ["--check"]);
    expect(r.env).toBe(BASE + "BANNED_WORDS=مسييهاولي\n");
  });
});
