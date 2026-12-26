/**
 * حوارس على **سكربت تقرير مساحة Docker** (`scripts/docker-disk-report.sh`).
 *
 * ليه حارس على سكربت تقرير: السيرفر مشترك، والتقرير ده بيتبعت لصاحب مشروع
 * تاني — وبالظبط لأنه بيعدّ الصور اللي «ينفع تتفضّى»، هو أول مكان حد مستعجل
 * هيضيف فيه `prune` بسطر («ما هو عدّها أصلًا»). السطر ده بيحوّل سكربت تقرير
 * لسكربت مسح على قرص فيه داتا ناس تانية، والأثر بيبان على مشروع تاني مش
 * علينا — نفس منطق فلاتر `deployPrune.test.ts`.
 *
 * والحكم بـ**قايمة سماح** مش بمنع المدمّر: المنع بيغطّي اللي فكّرنا فيه بس،
 * أما السماح فبيخلّي أي أمر docker جديد **لازم يتصنّف** وإلا الاختبار يسقط —
 * نفس نمط `MIN_MAJOR`/`KNOWN_NODE20` في حارس نسخ الـactions.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const REL = "scripts/docker-disk-report.sh";
const sh = fs.readFileSync(path.join(ROOT, REL), "utf8");

/**
 * الأوامر بس — من غير التعليقات. لازم، لأن تعليقات السكربت بتشرح إنه مافيهوش
 * `prune` ولا `rm`، فبتكتب الكلمات دي بالضرورة. نفس فخّ حوارس
 * `Capacitor.Plugins` و`threadNameClass` و`startNativePush`.
 */
const code = sh
  .split("\n")
  .filter((l) => !l.trim().startsWith("#"))
  .join("\n");

/** أوامر إدارة docker اللي الفعل الحقيقي بيجي بعدها (`docker image history`) */
const MGMT = new Set([
  "image", "system", "container", "volume", "network", "builder",
  "compose", "buildx", "context", "plugin", "trust", "node",
  "service", "stack", "swarm", "secret", "config",
]);

/**
 * كل نداء docker في السكربت، مرجَّع لاسم أمره الفعلي.
 *
 * 🔴 والمطابقة على **موضع الأمر** مش على الكلمة: أول نسخة كانت `\bdocker\b`
 * فلقطت الكلمة جوه نصوص الـ`echo` («docker daemon not reachable») وطلّعت
 * أوامر وهمية اسمها `daemon` و`not` و`totals`، فسقط الحارس على سكربت سليم.
 * فالكلمة لازم تيجي بعد بداية سطر أو `|` أو `;` أو `&` أو `$(` — وده كمان
 * بيلقط نداءات `$(docker …)` اللي جوه نصّ مقتبس، وهي أوامر حقيقية فعلًا.
 */
function dockerCalls(src: string): string[] {
  const out: string[] = [];
  const re = /(?:^|[|;&(]|\$\()\s*(?:xargs(?:\s+-\S+)*\s+)?docker\b([^|;&\n)]*)/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const toks = m[1]
      .trim()
      .split(/\s+/)
      // الفلاجات وإعادة التوجيه مش أوامر. (`command -v docker >/dev/null`
      // بيطلّع توكنات توجيه بس، فبيتخطّى بالكامل وده المطلوب.)
      .filter((t) => t && !t.startsWith("-") && !/^\d*[<>]/.test(t));
    if (!toks.length) continue;
    out.push(MGMT.has(toks[0]) && toks[1] ? `${toks[0]} ${toks[1]}` : toks[0]);
  }
  return out;
}

/** الأوامر المسموحة — كلها **قراءة**، ومفيش فيها ولا أمر بيغيّر حالة */
const READ_ONLY = new Set(["info", "ps", "images", "inspect", "image history", "system df"]);

describe("سكربت تقرير مساحة Docker", () => {
  it("كل أمر docker فيه من قايمة القراءة — وأي أمر جديد لازم يتصنّف", () => {
    const calls = dockerCalls(code);
    // لو الاستخراج ملقاش حاجة، الفحوص اللي تحت بتعدّي على مجموعة فاضية بلا
    // معنى — زي عدّاد `live` في فحص الصفحات القانونية.
    expect(calls.length, "الحارس ملقاش نداءات docker — شكل السكربت اتغيّر").toBeGreaterThanOrEqual(5);
    const unknown = [...new Set(calls)].filter((c) => !READ_ONLY.has(c));
    expect(
      unknown,
      `أمر docker مش في قايمة القراءة: ${unknown.join(", ")} — لو قراءة ضيفيه للقايمة، ولو بيغيّر حاجة فمكانه مش سكربت تقرير`,
    ).toEqual([]);
  });

  it("مفيش ولا فعل مدمّر — لا prune ولا rm ولا إيقاف حاويات", () => {
    // حارس زيادة على قايمة السماح: لو حد ضاف الفعل بشكل الحارس الأول
    // مابيلقطوش (متغيّر، سطر مقسوم)، الكلمة نفسها بتسقّطه.
    for (const bad of ["prune", "rmi", "docker rm", "docker kill", "docker stop", "compose down"]) {
      expect(code.includes(bad), `«${bad}» في سكربت تقرير = مسح على قرص مشترك`).toBe(false);
    }
  });

  it("مابيكتبش ولا ملف — ولا حتى مؤقت", () => {
    // قايمة الصور المستخدَمة بتتمرّر لـawk كمتغيّر مش كملف، عشان ادعاء «مفيش
    // حاجة بتتمسح» يبقى حرفيًّا بدل «فيه rm بس على ملف مؤقت».
    expect(/\brm\b/.test(code), "فيه rm في سكربت تقرير").toBe(false);
    expect(/\bmktemp\b/.test(code), "ملف مؤقت معناه trap ومعناه rm").toBe(false);
    expect(/\btrap\b/.test(code), "مفيش حاجة محتاجة تنضيف").toBe(false);
  });

  it("مكتوب في CLAUDE.md جنب باقي السكربتات", () => {
    // سكربت في الريبو محدش عارف إنه موجود = ملف ميت، نفس درس `adsFor("story")`.
    const md = fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8");
    expect(md.includes("docker-disk-report.sh"), "السكربت مش مذكور في CLAUDE.md").toBe(true);
  });

  it("بيقف لو الـdaemon مش شغّال بدل ما يطبع أقسامًا فاضية", () => {
    expect(code).toMatch(/docker info[^\n]*\|\|[^\n]*exit 1/);
  });
});
