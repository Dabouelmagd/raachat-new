#!/usr/bin/env node
/**
 * حارس قاموس الصيني والفرنسي (`src/i18n/dict.ts`).
 *
 * 🔴 ليه الحارس ده موجود: `translateEn` في `src/i18n/index.ts` بتدوّر على النصّ
 * الإنجليزي في القاموس، ولو ملقتهوش **بترجّع الإنجليزي زي ما هو**. يعني أي نصّ
 * واجهة جديد بيظهر للمستخدم الصيني أو الفرنسي **بالإنجليزي، في سكوت**: مفيش خطأ
 * ولا تحذير ولا أثر في أي لوج. ولما اتقيس لأول مرة (٣ ديسمبر ٢٠٢٦) كان **٤٨٧ من
 * ٨٨٣** نصًّا بلا ترجمة — يعني أكتر من نصّ التطبيق.
 *
 * 🔴 والاستخراج بمحلّل TypeScript نفسه مش بـregex — درس تحويل الفصحى (٢٦ أكتوبر):
 * الاستخراج سطرًا سطرًا بيسقّط النداءات الموزّعة على أكتر من سطر، والاستخراج على
 * علامتي التنصيص بيسقّط حرفيّات القوالب (backticks).
 *
 * 🔴 و**أسماء الدالة مش واحدة**: `useT()` بتتسمّى `t` في ٥٢ ملف و`tx` في ٣ و`tt`
 * في واحد، ومعاها `tr` المستوردة. أول نسخة من الفحص كانت بتدوّر على `t`/`tr` بس
 * فسقّطت ٢٠ نصًّا، و**بانت كأن مداخل القاموس بتاعتها ميتة** (نفس عائلة درس
 * «الحارس بيوافق على الصح والغلط القريب»). فالأسماء بتتجمع من الكود: أي متغيّر
 * قيمته `useT()`، زائد `tr`.
 *
 * وفي حالات النصّ بيوصل لـ t() من **بيانات** (مصفوفة أو كائن) مش من نداء مباشر —
 * زي `t(item.label[0], item.label[1])` — فالملفات دي مكتوبة في `DATA_FILES`.
 *
 * التشغيل: `node scripts/check-i18n.mjs` (في الـCI، في وظيفة الواجهة).
 */
// ⚠️ بيتشغّل من **جذر الريبو** (وظيفة الواجهة في الـCI، بعد `npm ci`) — زي
// `check-phrases.mjs` بالظبط. ومينفعش يتشغّل من طقم السيرفر: `server/` عنده
// TypeScript ٧ اللي الـAPI بتاعته اتنقلت لـ`typescript/unstable/*`، والجذر على
// ٥ اللي فيه `createSourceFile` مباشرةً.
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");

/**
 * ملفات بيانات: النصّ فيها بيتحط في مصفوفة أو كائن وبعدين بيتبعت لـ t() من خلال
 * متغيّر، فالمحلّل مش هيشوفه كنداء. أي ملف جديد من النوع ده يتضاف هنا، وإلا
 * نصوصه بتفضل بلا ترجمة بلا ما الحارس ياخد باله.
 */
const DATA_FILES = new Set([
  "src/App.tsx",
  "src/components/BottomNav.tsx",
  "src/components/ReportReasons.tsx",
  "src/components/emojis.ts",
  "src/components/OccasionSticker.tsx",
  "src/media/camFilters.ts",
  "src/theme/wallpapers.ts",
  "src/theme/bubbles.ts",
  "src/screens/AuthScreen.tsx",
  "src/screens/ChatScreen.tsx",
  "src/auth/authErrors.ts",
  "src/search/engine.ts",
  "src/screens/ChatsScreen.tsx",
]);

/**
 * ملفات مسموح فيها نداء ترجمة نصّه جايّ من متغيّر، ومكتوب جنبها **البيانات
 * بتاعته رايحة منين** — لأن الحارس بيقرا البيانات هناك. أي ملف تاني فيه نداء
 * زي ده بيفشّل الفحص، وده المقصود: الملف اللي مش هنا ولا في `DATA_FILES`
 * نصوصه **برّه الحارس في سكوت**.
 */
const DYNAMIC_OK = new Map(Object.entries({
  "src/App.tsx": "src/App.tsx (مصفوفة التبويبات)",
  "src/components/BottomNav.tsx": "src/components/BottomNav.tsx",
  "src/components/CameraSheet.tsx": "src/media/camFilters.ts",
  "src/components/ReportReasons.tsx": "src/components/ReportReasons.tsx",
  "src/components/WallpaperSheet.tsx": "src/theme/wallpapers.ts + src/theme/bubbles.ts",
  "src/screens/AuthScreen.tsx": "src/screens/AuthScreen.tsx + src/auth/authErrors.ts",
  "src/screens/ChatScreen.tsx": "src/components/emojis.ts + src/components/OccasionSticker.tsx",
  "src/screens/ChatsScreen.tsx": "src/screens/ChatsScreen.tsx (مصفوفة FILTERS)",
  "src/search/engine.ts": "src/search/engine.ts",
}));

/**
 * نصوص **مش محتاجة ترجمة** ومعاها السبب. الحارس بيرفض أي نصّ مش في القاموس ولا
 * هنا — فالاستثناء لازم يتكتب بسببه، مايعديش في سكوت (نفس نمط `STORE_ONLY` في
 * `legalLinks.test.ts`).
 */
const SKIP = new Map(Object.entries({
  A: "حرف أول لصورة الحساب (بيانات ديمو)",
  E: "حرف أول لصورة الحساب (بيانات ديمو)",
  F: "حرف أول لصورة الحساب (بيانات ديمو)",
  R: "حرف أول لصورة الحساب (بيانات ديمو)",
  M: "حرف أول لصورة الحساب (بيانات ديمو)",
  W: "حرف أول لصورة الحساب (بيانات ديمو)",
  Y: "حرف أول لصورة الحساب (بيانات ديمو)",
  G: "حرف أول لصورة الحساب (بيانات ديمو)",
  D: "حرف أول لصورة الحساب (بيانات ديمو)",
  J: "حرف أول لصورة الحساب (بيانات ديمو)",
  K: "حرف أول لصورة الحساب (بيانات ديمو)",
  N: "حرف أول لصورة الحساب (بيانات ديمو)",
  P: "حرف أول لصورة الحساب (بيانات ديمو)",
  S: "حرف أول لصورة الحساب (بيانات ديمو)",
  T: "حرف أول لصورة الحساب (بيانات ديمو)",
  Ra: "حرف أول لصورة الحساب (بيانات ديمو)",
  "Raa Chat": "اسم المنتج — مابيتترجمش",
  WhatsApp: "اسم منتج — مابيتترجمش",
  "Nour Hassan": "اسم شخص في بيانات الديمو",
  "01xxxxxxxxx": "نصّ توضيحي لشكل رقم الموبايل",
  "…": "علامة ترقيم",
  "nsw-bity& : ḥmt nswt 👑 : a very long group name for testing": "اسم اختبار للأسماء الطويلة",
  "rgba(11,31,74,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(110,140,50,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(150,50,40,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(150,70,30,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(20,110,170,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(29,78,158,.85)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
  "rgba(41,128,185,.9)": "لون يُرسم على الكانفا في camFilters — مش نصّ واجهة",
}));

/**
 * 🔴 نصّ إنجليزي واحد مستخدَم لمعنيين عربيين مختلفين.
 *
 * القاموس **مفتاحه الإنجليزي**، فالحالة دي بتدّي **ترجمة واحدة للاتنين** —
 * وواحد منهم بيطلع غلط في الصيني والفرنسي، **بلا أي خطأ**. نفس درس `Bonjour`
 * في `check-phrases.mjs` (الترجمة المكرّرة بتشيل اللي قبلها في سكوت)، إنما من
 * الناحية التانية.
 *
 * القياس الأول (٣ ديسمبر ٢٠٢٦): **٢٨ حالة**، منها ٢٣ فرق «ال» التعريف أو صياغة
 * — بلا أي أثر — و**٥ معانٍ مختلفة فعلًا**. وتفريق المعنيين بيتطلّب **تغيير نصّ
 * إنجليزي يراه العميل**، فده قرار داليا ومش تعديلًا تقنيًا.
 *
 * فالقايمة هنا **بتجمّد الحالات المعروفة** وتخلّي أي حالة **جديدة** تفشّل الفحص:
 * من غيرها كل شاشة جديدة ممكن تزوّد ترجمة غلط بلا ما حد ياخد باله.
 *
 * والمفتاح اللي في `SKIP` مستثنى تلقائيًا — مالوش مدخل في القاموس أصلًا فمفيش
 * ترجمة تطلع غلط.
 */
const SAME_MEANING = new Map(Object.entries({
  // ——— فرق «ال» أو صياغة: الترجمة الواحدة صحيحة للاتنين ———
  Attachment: "«المرفق» و«مرفق» — نفس المعنى",
  "Change password": "«تغيير كلمة السر» و«غيّر كلمة السر» — نفس المعنى",
  Chat: "«محادثة» و«دردشة» و«الدردشة» — نفس المعنى",
  Chats: "«الدردشات» (تبويب) و«محادثات» — نفس المعنى",
  Color: "«لون» و«اللون»",
  Done: "«تم» و«تمام»",
  Emerald: "«زمردي» (لون فقاعة) و«زمرد» (خلفية) — نفس اللون",
  Groups: "«المجموعات» و«مجموعات»",
  Join: "«انضمام» للمجموعة و«دخول» للغرفة — Join صحيحة للاتنين",
  "Live translation": "«الترجمة الفورية» و«ترجمة فورية»",
  members: "«أعضاء» و«عضو» — العربي بيصرّف مع العدد والإنجليزي لأ",
  Missed: "«الفائتة» و«فائتة»",
  "New account with a password": "«سرّ» و«سر» — نفس الكلمة",
  Next: "«التالي» و«التالية» — تذكير وتأنيث لنفس الكلمة",
  "Phone number": "«رقم الموبايل» و«رقم الهاتف»",
  Rooms: "«الغرف» و«غرف»",
  Search: "«بحث» و«البحث»",
  "Search contacts": "«بحث في…» و«ابحث في…»",
  "Sending…": "«جاري» و«جارٍ» — نفس الكلمة",
  Services: "«خدمات» و«الخدمات»",
  Settings: "«الإعدادات» و«إعدادات»",
  "Something went wrong, try again":
    "⚠️ «حدث خطأ، حاول مرة أخرى» (فصحى) و«حصل خطأ، حاول تاني» (عامية في AuthScreen) — " +
    "بقية عامية فاتت من تحويل الفصحى ٢٦ أكتوبر. نفس المعنى فالترجمة سليمة، والتوحيد قرار داليا.",
  "Voice message": "«رسالة صوتية» و«تسجيل صوتي»",
  // ——— ⏸️ معانٍ مختلفة فعلًا — الترجمة الواحدة غلط في أحدهما. قرار داليا ———
  Answer: "⏸️ «رد» (على مكالمة) و«الإجابة» (نتيجة بحث) — معنيان مختلفان",
  Clear: "⏸️ «إلغاء التحديد» و«مسح» — معنيان مختلفان",
  From: "⏸️ «المُرسِل» (معلومات الرسالة) و«من» (فلتر البحث)",
  Privacy: "⏸️ «الخصوصية» و«سياسة الخصوصية» — التانية المفروض Privacy Policy",
  Sent: "⏸️ «وقت الإرسال» (عنوان) و«أُرسِلت» (حالة على الفقاعة) — مترجَمة بمعنى الفقاعة لأنها الأظهر",
}));

const walk = (d, o = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, o);
    else if (/\.tsx?$/.test(e.name)) o.push(p);
  }
  return o;
};
const lit = (n) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : null);
const tpl = (n, sf) => {
  if (!ts.isTemplateExpression(n)) return null;
  let s = n.head.text;
  for (const sp of n.templateSpans) s += "${" + sp.expression.getText(sf) + "}" + sp.literal.text;
  return s;
};
const isAr = (s) => /[؀-ۿ]/.test(s);

/** كل نصّ إنجليزي ممكن يوصل لـ t()/tr() وقت التشغيل */
export function collectUiStrings(root = SRC) {
  const reach = new Map(); // en -> {ar, files:Set}
  const blind = [];        // نداءات مش قادرين نقرا نصّها، وملفها مش في DATA_FILES
  const put = (en, ar, file) => {
    if (!en || !en.trim()) return;
    if (!reach.has(en)) reach.set(en, { ar, files: new Set(), arabic: new Set() });
    reach.get(en).files.add(file);
    reach.get(en).arabic.add(ar);
  };
  for (const f of walk(root)) {
    const rel = path.relative(ROOT, f);
    if (rel === "src/i18n/dict.ts") continue;
    const sf = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const isData = DATA_FILES.has(rel);
    const names = new Set(["tr"]);
    const collect = (n) => {
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer &&
          ts.isCallExpression(n.initializer) && ts.isIdentifier(n.initializer.expression) &&
          n.initializer.expression.text === "useT") names.add(n.name.text);
      ts.forEachChild(n, collect);
    };
    collect(sf);
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && names.has(n.expression.text) && n.arguments.length >= 2) {
        const ar = lit(n.arguments[0]) ?? tpl(n.arguments[0], sf);
        const en = lit(n.arguments[1]) ?? tpl(n.arguments[1], sf);
        if (ar !== null && en !== null) put(en, ar, rel);
        // 🔴 النداء اللي نصّه جايّ من متغيّر مابينقراش من هنا — ولو سكتنا عليه
        // تبقى نصوص الملف ده **خارج الحارس في سكوت**. حصل فعلًا: `FILTERS` في
        // ChatsScreen كانت `[key, ar, en]` و«Favorites» فضلت إنجليزي في
        // الصيني والفرنسي والحارس أخضر. فالحل إن الملف يتحط في DATA_FILES
        // (فبيتقرا بياناته) أو الحارس يفشل ويسمّيه.
        else if (!DYNAMIC_OK.has(rel)) blind.push({ file: rel, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, text: n.getText(sf).slice(0, 80).replace(/\s+/g, " ") });
      }
      if (isData) {
        if (ts.isObjectLiteralExpression(n)) {
          let ar = null, en = null;
          for (const pr of n.properties) {
            if (!ts.isPropertyAssignment(pr) || !pr.name) continue;
            const k = ts.isIdentifier(pr.name) || ts.isStringLiteral(pr.name) ? pr.name.text : null;
            if (k === "ar") ar = lit(pr.initializer);
            if (k === "en") en = lit(pr.initializer);
          }
          if (ar !== null && en !== null && isAr(ar)) put(en, ar, rel);
        }
        if (ts.isArrayLiteralExpression(n) && n.elements.length >= 2 && n.elements.length <= 4) {
          const v = n.elements.map(lit);
          if (v.every((x) => x !== null)) {
            for (let i = 0; i < v.length - 1; i++) if (isAr(v[i]) && !isAr(v[i + 1]) && v[i + 1].trim()) put(v[i + 1], v[i], rel);
          }
        }
        if (ts.isCallExpression(n) && n.arguments.length >= 2) {
          const v = n.arguments.map(lit);
          for (let i = 0; i < v.length - 1; i++) {
            const a = v[i], b = v[i + 1];
            if (a && b && isAr(a) && !isAr(b) && b.trim() && !b.startsWith("/")) put(b, a, rel);
          }
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { reach, blind };
}

/** قراءة DICT من المصدر مباشرةً (الملف TS فمينفعش import) */
export function readDict() {
  const p = path.join(SRC, "i18n/dict.ts");
  const sf = ts.createSourceFile(p, fs.readFileSync(p, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let objText = null;
  const fd = (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === "DICT" && n.initializer) objText = n.initializer.getText(sf);
    ts.forEachChild(n, fd);
  };
  fd(sf);
  if (!objText) throw new Error("مالقيتش كائن DICT في src/i18n/dict.ts");
  return (0, eval)("(" + objText + ")");
}

export function checkI18n() {
  const { reach, blind } = collectUiStrings();
  const DICT = readDict();
  const keys = Object.keys(DICT);
  // المفتاح اللي فيه ${...} قالب — نفس تحويل translateEn بالظبط
  const patterns = keys.filter((k) => k.includes("${")).map((k) => {
    const parts = k.split(/\$\{(.*?)\}/);
    let re = "";
    parts.forEach((p, i) => { re += i % 2 ? "(.+?)" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    return new RegExp("^" + re + "$", "s");
  });

  const missing = [], half = [];
  for (const [en, info] of reach) {
    const hit = DICT[en];
    if (hit) {
      if (!hit.zh || !hit.fr) half.push({ en, zh: !!hit.zh, fr: !!hit.fr });
      continue;
    }
    if (!en.includes("${") && patterns.some((r) => r.test(en))) continue;
    if (SKIP.has(en)) continue;
    missing.push({ en, ar: info.ar, file: [...info.files][0] });
  }
  // استثناء مكتوب لنصّ بقى موجود في القاموس = سطر ميت
  const deadSkip = [...SKIP.keys()].filter((k) => DICT[k]);

  // 🔴 نصّ إنجليزي واحد لمعنيين عربيين = ترجمة واحدة غلط في أحدهما
  const collisions = [];
  for (const [en, info] of reach) {
    if (info.arabic.size < 2) continue;
    if (SKIP.has(en)) continue;            // مالوش مدخل فمفيش ترجمة تغلط
    if (SAME_MEANING.has(en)) continue;
    collisions.push({ en, arabic: [...info.arabic], file: [...info.files][0] });
  }
  // مدخل في SAME_MEANING بقى بلا تضارب = سطر ميت بيضلّل اللي بيقراه
  const deadSame = [...SAME_MEANING.keys()].filter((k) => (reach.get(k)?.arabic.size ?? 0) < 2);

  return { reach: reach.size, dict: keys.length, missing, half, deadSkip, blind, collisions, deadSame };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = checkI18n();
  let bad = false;
  for (const m of r.missing) {
    bad = true;
    console.error(`❌ مفيش ترجمة: ${JSON.stringify(m.en)}  (${m.file})`);
  }
  for (const h of r.half) {
    bad = true;
    console.error(`❌ مدخل ناقص: ${JSON.stringify(h.en)} — ${h.zh ? "" : "zh "}${h.fr ? "" : "fr "}فاضي`);
  }
  for (const b of r.blind) {
    bad = true;
    console.error(`❌ نداء ترجمة نصّه من متغيّر وملفه مش في DYNAMIC_OK: ${b.file}:${b.line}  ${b.text}`);
  }
  for (const k of r.deadSkip) {
    bad = true;
    console.error(`❌ ${JSON.stringify(k)} في SKIP وفي القاموس مع بعض — شيليه من SKIP`);
  }
  for (const c of r.collisions) {
    bad = true;
    console.error(
      `❌ نصّ إنجليزي واحد لمعنيين: ${JSON.stringify(c.en)} ← ${c.arabic.map((a) => JSON.stringify(a)).join(" · ")}  (${c.file})\n` +
      `   القاموس مفتاحه الإنجليزي، فالترجمة واحدة للاتنين — غيّري الإنجليزي، أو اكتبيه في SAME_MEANING بسببه.`,
    );
  }
  for (const k of r.deadSame) {
    bad = true;
    console.error(`❌ ${JSON.stringify(k)} في SAME_MEANING وهو مابقاش متضاربًا — شيليه`);
  }
  if (bad) {
    console.error(`\nنصوص الواجهة: ${r.reach} · مداخل القاموس: ${r.dict} · ناقص: ${r.missing.length} · تضارب جديد: ${r.collisions.length}`);
    process.exit(1);
  }
  console.log(
    `✅ القاموس كامل — ${r.reach} نصّ واجهة، ${r.dict} مدخل، ${SKIP.size} استثناء بسببه، ` +
    `${SAME_MEANING.size} تضارب معروف (منهم ${[...SAME_MEANING.values()].filter((v) => v.startsWith("⏸️")).length} مستنيين قرار).`,
  );
}
