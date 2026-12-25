/**
 * **حوارس كارت طلب الإشعارات** (٢٥ ديسمبر ٢٠٢٦).
 *
 * السبب اللي خلّاه يتكتب: `enablePush()` كانت متناداة من **مكان واحد** (شاشة
 * الإشعارات)، فمحدش كان بيتسأل والإشعارات مقفولة عند الكل. والكارت ده هو
 * السؤال — فأي شرط من شروطه يسقط بيحوّله من «سؤال مرة واحدة» لإزعاج دائم أو
 * لمكوّن ميت.
 *
 * **والحكم على الكود بعد شيل التعليقات** — التعليق بيشرح الشرط فبيسمّيه
 * بالضرورة (تكرر ٤ مرات: `Capacitor.Plugins` · `|| true` في وظيفة الأندرويد ·
 * «فاضية» في `roomLive` · و`threadNameClass`).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
const read = (p: string) => strip(fs.readFileSync(path.join(ROOT, p), "utf8"));

const PROMPT = read("src/push/PushPrompt.tsx");
const APP = read("src/App.tsx");
const STORE = read("src/push/prompt.ts");

describe("كارت طلب الإشعارات", () => {
  it("الحارس بيقرا الملفات فعلًا", () => {
    expect(PROMPT.length).toBeGreaterThan(400);
    expect(APP.length).toBeGreaterThan(400);
  });

  /** مكوّن محدش بينادیه = ميزة ميتة في سكوت (درس `adsFor("story")`: موضع مباع
   *  بـ٢٥٠ ج/يوم وعمره ما ظهر لحد، ومفيش ولا خطأ في أي مكان). */
  it("🔴 الكارت مركَّب فعلًا في App", () => {
    expect(APP, "PushPrompt مش متنادى من App — مكوّن ميت").toMatch(/<PushPrompt\s*\/>/);
    expect(APP, "ولازم يتستورد").toMatch(/from "\.\/push\/PushPrompt"/);
  });

  /**
   * 🔴 `usePushState()` أول قيمة بترجّعها `"unsupported"` والحقيقية بتيجي بعد
   * `await`. فالشرط لازم يكون **على `"off"` بالتحديد**؛ أي صيغة بالنفي
   * (`!== "on"`) بتفرقع الكارت لجزء من الثانية في وش كل مستخدم — ومنهم اللي
   * مفعّلها أصلًا واللي الإذن عنده محروق. نفس درس `topupReady === false`.
   */
  it("🔴 بيظهر على حالة off وحدها", () => {
    expect(PROMPT, "الشرط لازم يكون pushState !== \"off\" في الخروج المبكر").toMatch(/pushState\s*!==\s*"off"/);
    expect(PROMPT, "ومفيش مقارنة بالنفي على on").not.toMatch(/pushState\s*!==\s*"on"/);
  });

  /** `ContactsPrompt` نفس الطبقة ونفس الـ`z` — فالاتنين مع بعض = كارت فوق كارت. */
  it("🔴 بيستنى دور كارت جهات الاتصال", () => {
    expect(PROMPT, "لازم يتأكد إن سؤال جهات الاتصال خلص").toMatch(/consentAsked\(\)/);
  });

  /**
   * 🔴 العلامة لازم تتكتب في **الحالتين** — وافق أو أجّل. لو اتكتبت في فرع
   * الموافقة وحده، اللي بيدوس «ليس الآن» بيشوف الكارت كل مرة يفتح فيها
   * التطبيق: إزعاج دائم، وده بالظبط اللي بيخلّي الناس تدوس «حظر» فيحرق الإذن
   * نهائيًا.
   */
  it("🔴 بيتسأل مرة واحدة — والعلامة بتتكتب في الحالتين", () => {
    expect(PROMPT, "لازم يقرا العلامة قبل ما يفتح").toMatch(/!pushAsked\(\)/);
    const close = PROMPT.match(/const close = \(\) => \{([\s\S]*?)\};/);
    expect(close, "مالقيتش دالة القفل — صلّحي الحارس").toBeTruthy();
    expect(close![1], "القفل لازم يكتب العلامة").toMatch(/setPushAsked\(\)/);
    // الزرارين الاتنين بيعدّوا على نفس القفل
    expect(PROMPT, "زرار «ليس الآن» لازم ينادي close").toMatch(/onClick=\{close\}/);
    expect(PROMPT, "وزرار التفعيل لازم ينادي close بعد enablePush").toMatch(/enablePush\(\)\.then\([\s\S]*?close\(\)/);
  });

  /** `localStorage` بيرمي في التصفّح الخاص ولو بيانات الموقع مقفولة — وكارت
   *  يظهر مرتين أهون من تطبيق مابيفتحش. */
  it("القراءة والكتابة جوه try", () => {
    expect(STORE, "pushAsked لازم تبقى جوه try").toMatch(/try \{[\s\S]*?getItem[\s\S]*?\} catch/);
    expect(STORE, "setPushAsked كذلك").toMatch(/try \{[\s\S]*?setItem[\s\S]*?\} catch/);
    expect(STORE, "والفشل بيرجّع true = مانسألش").toMatch(/catch \{\s*return true;/);
  });
});
