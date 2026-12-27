/**
 * **الموقع التعريفي (`site/`) مطابق للصفحات المنشورة وللكود** (١٣ ديسمبر ٢٠٢٦).
 *
 * 🔴 **سبب وجوده: `site/` كان برّه مدى كل حارس في المشروع.** `test/site-check.mjs`
 * بيفحص **التخطيط والترميز** وبس (عرض النافذة، UTF-8، الجدول يبقى كروت على
 * الموبايل) ومابيقراش ولا كلمة من **معنى** النصّ، و`appMatchesTerms.test.ts`
 * بيلفّ على `src/` و`public/legal/` ومابيشوفش `site/`. والنتيجة إن الموقع عاش
 * أسابيع وهو:
 *   - بيقول «مفيش تشفير من طرف إلى طرف» **وسياسة الخصوصية المعتمدة من المحامي
 *     بتقول إن المكالمات مشفّرة تمامًا طرف لطرف** — مستندان منشوران بيتناقضوا
 *     في **ادعاء أمان**، وهو بالظبط نوع الادعاء اللي المستخدم بيتصرّف عليه.
 *   - وبيعلن مطابقة جهات الاتصال كميزة شغّالة، و**الكود مستحيل ينفّذها**.
 *   - وبيقول «جروبات» و«ستوري» بعد ما التطبيق كله بقى «المجموعات» و«القصص».
 *
 * وكل فحص هنا **مشروط بمصدره**: بيتأكد الأول إن الجملة لسه في الصفحة أو إن
 * الشرط لسه في الكود، فلو الفرضية اتغيّرت يومًا الاختبار **يسقط ويقول كده**
 * بدل ما يفضل بيحرس جملة بقت غلط (درس `OUR_DOMAINS` و`retentionDisclosure`).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

const SITE = read("site/index.html");
const PRIVACY = read("public/legal/privacy.html");

describe("الموقع التعريفي: ادعاء التشفير", () => {
  // الجمل منسوخة بالحرف من `privacy.html` (الصياغة اللي المحامي اعتمدها ٢٨ أكتوبر).
  const CLAIMS = [
    ["المكالمات مشفّرة (عربي)", "المكالمات الصوتية والمرئية مشفّرة تمامًا من طرف إلى طرف"],
    ["الرسائل غير مشفّرة (عربي)", "الرسائل النصية ليست مشفّرة من طرف إلى طرف"],
    ["المكالمات مشفّرة (إنجليزي)", "Voice and video calls are fully end-to-end encrypted"],
    ["الرسائل غير مشفّرة (إنجليزي)", "Text messages are not end-to-end encrypted"],
  ] as const;

  it("السياسة لسه بتقول الاتنين — وإلا الفرضية اتغيّرت", () => {
    for (const [name, s] of CLAIMS) {
      expect(PRIVACY, `«${name}» مش في privacy.html — الفرضية اتغيّرت، راجع الحارس`).toContain(s);
    }
  });

  it("الموقع بيقول نفس الاتنين في النسختين", () => {
    for (const [name, s] of CLAIMS) {
      expect(SITE, `الموقع مش بيقول «${name}» واللي السياسة بتقوله`).toContain(s);
    }
  });

  it("والموقع مافيهوش نفي مطلق للتشفير طرف لطرف", () => {
    // النفي المطلق كان منشورًا فعلًا، وهو مناقض لجملة المكالمات في السياسة.
    for (const bad of ["مفيش تشفير من طرف إلى طرف", "there is no end-to-end encryption"]) {
      expect(SITE, `«${bad}» ادعاء بينفي تشفير المكالمات اللي السياسة بتثبته`).not.toContain(bad);
    }
  });
});

describe("الموقع التعريفي: مطابقة جهات الاتصال", () => {
  /** كود السيرفر بلا التوليد وبلا تعليقات — التعليق بيشرح العطل فبيسمّيه بالضرورة. */
  function serverFiles(): { rel: string; code: string }[] {
    const out: { rel: string; code: string }[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
        const rel = `${d}/${e.name}`;
        if (e.isDirectory()) {
          if (e.name !== "generated") walk(rel);
        } else if (/\.ts$/.test(e.name)) {
          out.push({ rel, code: read(rel).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "") });
        }
      }
    };
    walk("server/src");
    return out;
  }
  const FILES = serverFiles();

  it("المطابقة لسه مقصورة على رقم متحقَّق — وإلا الفرضية اتغيّرت", () => {
    const contacts = FILES.find((f) => f.rel === "server/src/routes/contacts.ts");
    expect(contacts, "مفيش server/src/routes/contacts.ts").toBeTruthy();
    expect(
      contacts!.code.replace(/\s+/g, " "),
      "شرط `phoneVerifiedAt: { not: null }` اتشال من المطابقة — الفرضية اتغيّرت، راجع الحارس",
    ).toContain("phoneVerifiedAt: { not: null }");
  });

  it("ومفيش مسار في السيرفر بيحطّ `phoneVerifiedAt` بقيمة", () => {
    // ده هو اللي بيخلّي المطابقة **مستحيلة** النهاردة: كل كتابة `null`.
    const writes: string[] = [];
    for (const { rel, code } of FILES) {
      for (const m of code.matchAll(/phoneVerifiedAt\s*:\s*([^,}\n]+)/g)) {
        const v = m[1].trim();
        // `null` = كتابة بلا تحقّق · `{ not: null` = **قراءة** (فلتر المطابقة والبحث).
        if (!/^null\b/.test(v) && !/^\{\s*not:\s*null/.test(v)) writes.push(`${rel}: ${v}`);
      }
    }
    expect(
      writes,
      `فيه مسار بيحطّ رقمًا متحقَّقًا دلوقتي (${writes.join(" · ")}) — يبقى المطابقة بقت ممكنة، وكلام الموقع لازم يتحدّث معاها`,
    ).toEqual([]);
  });

  it("فالموقع مايدّعيش إن المطابقة شغّالة", () => {
    for (const bad of ["بنطابق جهات اتصالك", "We match your contacts"]) {
      expect(SITE, `«${bad}» بيوعد بميزة الكود مابينفّذهاش`).not.toContain(bad);
    }
    // الصياغة العربية بقت فصحى مع تحويل الصفحة كلها (٢٧ ديسمبر ٢٠٢٦) — نفس المعنى،
    // والجملة دي **مننا** مش منقولة من صفحة قانونية، فبتتحدّث مع النصّ.
    for (const s of ["مطابقة جهات الاتصال غير مفعّلة", "Contact matching is not switched on yet"]) {
      expect(SITE, `الموقع لازم يقول صراحةً إن المطابقة مش مفعّلة: «${s}»`).toContain(s);
    }
  });
});

describe("الموقع التعريفي: المصطلحات", () => {
  /**
   * الاستثناء الوحيد **مكتوب بسببه ومستهلِكه** (نمط `STORE_ONLY` في
   * `legalLinks.test.ts`): «إعلان بين الستوريز» هو **اسم الموضع الإعلاني** زي
   * ما هو في `DEFAULT_PLACEMENTS` وفي لوحة الإدارة وفي عروض الأسعار. تغييره في
   * الموقع وحده بيخلّي اللي بيبيع يقرا اسمًا والمعلن يشوف اسمًا تاني؛ وتغييره
   * في الكود كمان **مابيحدّثش الصفوف الموجودة** في القاعدة (`skipDuplicates`
   * على المفاتيح الناقصة بس). فهو قرار بيع مش مصطلح واجهة.
   */
  const PLACEMENT_NAME = "إعلان بين الستوريز";

  it("اسم الموضع المستثنى مطابق للكود — وإلا الاستثناء بقى بلا سند", () => {
    const inv = read("server/src/lib/adsInventory.ts");
    expect(
      inv,
      `«${PLACEMENT_NAME}» مش في DEFAULT_PLACEMENTS — يا إما الاسم اتغيّر فالاستثناء يتشال، يا إما الموضع اتشال`,
    ).toContain(`name: "${PLACEMENT_NAME}"`);
  });

  it("مفيش «جروب» ولا «ستوري» في النسخة العربية", () => {
    // التطبيق بقى «المجموعات» و«القصص» من تحويل الفصحى (٢٦ أكتوبر)، والصفحات
    // القانونية كذلك. والإنجليزي بيفضل Groups/Stories عن قصد — واجهة التطبيق
    // الإنجليزية نفسها كده (قرار ٢٨ أكتوبر).
    const stripped = SITE.split(PLACEMENT_NAME).join("");
    const hits = [...stripped.matchAll(/جروب[^\s<]*|ستوري[^\s<]*/g)].map((m) => m[0]);
    expect(hits, `مصطلحات قديمة لسه في الموقع: ${hits.join(" · ")}`).toEqual([]);
  });
});

/**
 * 🔴 **مقاس الـ`<img>` في الصفحة لازم يطابق اللي السكربت بيطلّعه فعلًا.**
 * المتصفح بيحجز مكان الصورة من `width`/`height` قبل ما تتحمّل، فلو الاتنين
 * اختلفوا عن ملف الـPNG الصفحة **بتقفز أو بتتمطّ** — بلا أي خطأ في أي مكان.
 * والكلام ده كان **تعليقًا في `site-shot.mjs`** وبس، والتعليق مابيحرسش.
 */
describe("الموقع التعريفي: لقطتا الجهازين", () => {
  const SHOT = read("test/site-shot.mjs");
  const FILES = [...SHOT.matchAll(/width:\s*(\d+),\s*height:\s*(\d+),\s*scale:\s*(\d+),\s*out:\s*"([^"]+)"/g)]
    .map((m) => ({ px: { w: +m[1] * +m[3], h: +m[2] * +m[3] }, out: m[4] }));

  it("السكربت لسه بيطلّع لقطتين — وإلا الفرضية اتغيّرت", () => {
    expect(FILES.map((f) => f.out).sort(), "مقاسات السكربت مش مقروءة من SHOTS").toEqual([
      "app-chats.png",
      "app-tablet.png",
    ]);
  });

  for (const f of FILES) {
    it(`${f.out}: الملف موجود بمقاسه، والصفحة بتحجز نفس المقاس`, () => {
      const buf = fs.readFileSync(path.join(ROOT, "site", f.out));
      expect(
        { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) },
        `مقاس ${f.out} مش زي اللي السكربت بيطلّعه — شغّلي node test/site-shot.mjs`,
      ).toEqual({ w: f.px.w, h: f.px.h });

      // كل `<img>` بيعرض الملف ده في النسختين (عربي وإنجليزي).
      const tags = [...SITE.matchAll(new RegExp(`<img src="${f.out}"[^>]*>`, "g"))].map((m) => m[0]);
      expect(tags.length, `المفروض <img> واحدة لكل نسخة من ${f.out}`).toBe(2);
      for (const t of tags) {
        expect(t, `${f.out}: ناقصه width/height — المتصفح هيحجز مكانًا غلط`).toMatch(
          new RegExp(`width="${f.px.w}"\\s+height="${f.px.h}"`),
        );
      }
    });
  }
});

describe("الموقع التعريفي: زرار الـAPK", () => {
  it("لو الموقع بيوزّع APK جنب نسخة بلاي، بيحذّر من تعارض التوقيع", () => {
    const hasApk = SITE.includes("releases/latest/download/raachat.apk");
    const hasPlay = SITE.includes("play.google.com/store/apps/details");
    expect(hasApk && hasPlay, "الموقع مابيوزّعش الاتنين — الفرضية اتغيّرت، راجع الحارس").toBe(true);

    // الـAPK موقَّع بمفتاح تطوير، واسم الحزمة بقى نفس بلاي من ٢٦ نوفمبر ٢٠٢٦،
    // فالتثبيت فوق بعضه **بيترفض** («App not installed») بلا أي سبب ظاهر.
    const appId = read("mobile/capacitor.config.ts").match(/appId:\s*["']([^"']+)["']/)?.[1];
    expect(appId, "مفيش appId في capacitor.config.ts").toBe("com.datalife.raachat");

    for (const s of [
      "إن كانت نسخة جوجل بلاي مثبَّتة على جهازك، فاحذفها أولًا",
      "If the Google Play version is installed on your device, uninstall it first",
    ]) {
      expect(SITE, `ناقص تحذير تعارض التوقيع: «${s}»`).toContain(s);
    }
  });
});

describe("الموقع التعريفي: زمن الاستجابة", () => {
  /**
   * 🔴 **المحامي (٥ نوفمبر ٢٠٢٦): «يُحظر تمامًا نشر رقم زمني محدد»** — أي رقم
   * ننشره بيبقى **التزامًا تعاقديًا صريحًا** بيعرّض الشركة للتعويض عند أي تأخير
   * تشغيلي. والنصّ المعتمد في `community.html` بيقول «في أقرب وقت ممكن» بلا رقم.
   *
   * والحارس ده موجود لأن **قسم «اتصل بنا» هو بالظبط المكان اللي حد هيكتب فيه
   * «نرد خلال ٢٤ ساعة»** وهو بيعيد تصميمه — و`site/` برّه مدى حارس
   * `legal.spec.ts` اللي بيمنعها في الصفحات القانونية.
   *
   * ومشروط بمصدره: بيتأكد الأول إن الصياغة المعتمدة لسه في `community.html`،
   * فلو السياسة اتغيّرت يومًا الاختبار يسقط ويقول إن الفرضية اتغيّرت.
   */
  const COMMUNITY = read("public/legal/community.html");

  it("مفيش رقم زمني منشور للرد، بالعربي ولا بالإنجليزي", () => {
    expect(
      COMMUNITY,
      "الصياغة المعتمدة بلا رقم مش في community.html — الفرضية اتغيّرت، راجع الحارس",
    ).toContain("في أقرب وقت ممكن");

    // مهلة الاعتراض (٣٠ يومًا) مهلة **للمستخدم** مش وعدًا مننا، فمستثناة في
    // الصفحات القانونية — وهي مش مذكورة في الموقع أصلًا.
    const ar = /(نرد|الرد|نراجع|المراجعة|نجيب)[^.\n]{0,24}خلال[^.\n]{0,14}[٠-٩0-9]/;
    const en = /(repl|respond|response|review)[^.\n]{0,24}within[^.\n]{0,14}\d/i;

    expect(ar.test(SITE), `الموقع بينشر زمن استجابة بالعربي: «${SITE.match(ar)?.[0]}»`).toBe(false);
    expect(en.test(SITE), `الموقع بينشر زمن استجابة بالإنجليزي: «${SITE.match(en)?.[0]}»`).toBe(false);
  });
});
