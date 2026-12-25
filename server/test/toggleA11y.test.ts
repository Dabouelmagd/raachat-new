import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * 🔴 كل مفتاح (toggle) في التطبيق لازم **يعرّف نفسه** لقارئ الشاشة.
 *
 * العطل اللي اتصلح (٢٦ ديسمبر ٢٠٢٦): `ToggleRow` في `AccountScreen.tsx` كان
 * `<button>` **بلا `role="switch"` وبلا `aria-checked` وبلا أي اسم** — الاسم في
 * `<span>` **جنبه** مش جوّه الزرار. فقارئ الشاشة كان بيقول «زرار» وخلاص: اللي
 * بيستخدمه مايعرفش المفتاح ده بتاع إيه ولا هو مفتوح ولا مقفول، في شاشة فيها
 * مفاتيح الثيم والشكل. و`Row` في شاشة الإشعارات كان بيعملها صح من الأول — فده
 * مكانش جهلًا بالنمط، ده **موضع واحد فات**، وده بالظبط اللي الحارس بيمنعه.
 *
 * والفحص على **السلوك اللي المستخدم بيسمعه** مش على شكل الكلاسات:
 *   (أ) أي زرار `role="switch"` لازم معاه `aria-checked` — من غيرها الحالة
 *       مابتتقالش أصلًا.
 *   (ب) ولازم **اسم**: يا إما `aria-label`، يا إما نصّ جوّه الزرار نفسه. اللي
 *       اسمه برّه الزرار (في `<span>` شقيق) **لازم** `aria-label`.
 *   (ج) وأي «سكّة» مفتاح (الشكل البيضاوي بالكرة) لازم تكون جوّه زرار
 *       `role="switch"` — عشان مفتاح جديد يتبني بالشكل وينسى الدور مايعدّيش.
 */

const ROOT = path.resolve(__dirname, "../..");

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(e.name)) out.push(p);
  }
  return out;
}

/**
 * 🔴 الحكم على الكود **بعد شيل التعليقات** — ودرس تكرر وأنا بكتب الحارس ده:
 * أول نسخة سقطت على `AccountScreen.tsx` **المتصلَّح**، لأن التعليق اللي فوق
 * الزرار بيشرح الإصلاح فبيكتب `role="switch"` بالضرورة، فالفحص لقاه جوّه
 * التعليق ودوّر على `<button>` قبله فملقاش. نفس فخّ حارس `Capacitor.Plugins`
 * وحارس `threadNameClass` وحارس `startNativePush`: **التعليق اللي بيشرح العطل
 * بيسمّي العطل**. و`(?<!:)` عشان `https://` ماتتحسبش تعليقًا.
 */
const strip = (s: string) =>
  s
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(?<!:)\/\/[^\n]*/g, " ");

const FILES = walk(path.join(ROOT, "src")).map((p) => ({
  rel: path.relative(ROOT, p),
  code: strip(fs.readFileSync(p, "utf8")),
}));

/** جسم الزرار المحيط بموضع معيّن: من `<button` اللي قبله لـ`</button>` اللي بعده. */
function buttonAround(code: string, idx: number): string | null {
  const start = code.lastIndexOf("<button", idx);
  if (start === -1) return null;
  const end = code.indexOf("</button>", idx);
  if (end === -1) return null;
  return code.slice(start, end);
}

/** الزرار بعد شيل قيم الخصائص — اللي يفضل فيه هو النصّ اللي المستخدم بيقراه. */
function textOnly(btn: string): string {
  return btn
    .replace(/[\w-]+=\{[^}]*\}/g, " ")
    .replace(/[\w-]+="[^"]*"/g, " ");
}

/** سكّة المفتاح: الشكل البيضاوي اللي الكرة بتتحرك فيه (الشكلان المستخدمان). */
const TRACK = /h-[56] w-(?:11|9)[^"`]*rounded-full/g;

describe("كل مفتاح في التطبيق بيعرّف نفسه لقارئ الشاشة", () => {
  it("كل زرار role=\"switch\" معاه aria-checked", () => {
    const bad: string[] = [];
    for (const { rel, code } of FILES) {
      for (const m of code.matchAll(/role="switch"/g)) {
        const btn = buttonAround(code, m.index!);
        if (btn && !btn.includes("aria-checked")) bad.push(rel);
      }
    }
    expect(bad, `مفاتيح بلا aria-checked — قارئ الشاشة مش هيقول مفتوح ولا مقفول: ${bad.join(", ")}`).toEqual([]);
  });

  it("كل مفتاح ليه اسم — aria-label أو نصّ جوّه الزرار", () => {
    const bad: string[] = [];
    for (const { rel, code } of FILES) {
      for (const m of code.matchAll(/role="switch"/g)) {
        const btn = buttonAround(code, m.index!);
        if (!btn) continue;
        const named = btn.includes("aria-label") || /\bt\(/.test(textOnly(btn));
        if (!named) bad.push(rel);
      }
    }
    expect(bad, `مفاتيح بلا اسم — قارئ الشاشة بيقول «زرار» وخلاص: ${bad.join(", ")}`).toEqual([]);
  });

  it("كل سكّة مفتاح جوّه زرار role=\"switch\"", () => {
    const bad: string[] = [];
    for (const { rel, code } of FILES) {
      for (const m of code.matchAll(TRACK)) {
        const btn = buttonAround(code, m.index!);
        // مش جوه زرار خالص = مش مفتاح (شكل تاني) — بنحكم على اللي جوه زرار بس.
        if (btn && !btn.includes('role="switch"')) bad.push(`${rel}:${m.index}`);
      }
    }
    expect(bad, `شكل مفتاح جوّه زرار من غير role="switch" — بيتقرا زرارًا عاديًا: ${bad.join(", ")}`).toEqual([]);
  });

  it("الحارس شايف مفاتيح فعلًا (مايعدّيش على مجموعة فاضية)", () => {
    // من غير الفحص ده، أي تغيير في شكل المفاتيح بيخلّي الحوارس فوق تعدّي على
    // **لا شيء** وتطلع خضرا بلا معنى — نفس درس عدّاد `live` في الصفحات القانونية.
    const switches = FILES.reduce((n, f) => n + [...f.code.matchAll(/role="switch"/g)].length, 0);
    const tracks = FILES.reduce((n, f) => n + [...f.code.matchAll(TRACK)].length, 0);
    expect(switches, "مفيش ولا مفتاح اتلقى — شكل المفاتيح اتغيّر والحوارس بقت بلا هدف").toBeGreaterThanOrEqual(5);
    expect(tracks, "مفيش ولا سكّة مفتاح اتلقت — نفس الكلام").toBeGreaterThanOrEqual(3);
  });

  it("شاشة الحساب وشاشة الإشعارات متطابقتان في الثلاثة", () => {
    // الاتنين فيهم مفتاح اسمه **برّه** الزرار (في `<span>` شقيق)، فالاتنين
    // **لازم** `aria-label` — ودي الحالة اللي فاتت ٥٨ يومًا في شاشة الحساب.
    for (const rel of ["src/screens/AccountScreen.tsx", "src/screens/NotificationsScreen.tsx"]) {
      const code = FILES.find((f) => f.rel === rel)!.code;
      const i = code.indexOf('role="switch"');
      expect(i, `${rel}: مفيش role="switch"`).toBeGreaterThan(-1);
      const btn = buttonAround(code, i)!;
      expect(btn, `${rel}: مفيش aria-checked`).toContain("aria-checked");
      expect(btn, `${rel}: مفيش aria-label — واسم المفتاح برّه الزرار`).toContain("aria-label");
    }
  });
});
