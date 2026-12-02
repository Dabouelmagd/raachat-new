/**
 * **رحلة المستخدم اليومية** — فحص إن التطبيق شغّال من ناحية المستخدم مش من ناحية البنية.
 *
 * ليه موجود (بطلب داليا ٢ ديسمبر ٢٠٢٦): `monitor.sh` فيه ١١ فحصًا كل ١٠ دقايق،
 * و**ولا واحد فيهم بيسجّل دخول**. كلهم بنية تحتية: الـAPI بيردّ · الكونتينرات شغّالة
 * · القاعدة بتردّ · القرص · النسخ · TURN · VAPID · الشهادة. فممكن يكونوا كلهم خضرا
 * والمستخدم مش قادر يدخل ولا يبعت رسالة.
 *
 * ⚠️ **وحدّ الفحص ده لازم يتقال**: الرحلة بتمشي بحساب **معروف وصحيح**، فهي بتمسك
 * الانقطاع (المصادقة بايظة · الرسائل مابتتبعتش · الترجمة واقعة) ومابتمسكش عطل
 * **تجربة الاستخدام**. مثال حقيقي: عطل ٢ ديسمبر (مستخدم مالوش كلمة سر بيحاول في
 * خانة كلمة سر للأبد) كان هيعدّي من الفحص ده كل يوم بنجاح — الـAPI كان سليمًا
 * تمامًا والمكسور كان إن بني آدم اتحط قدام طريق مستحيل ينجح.
 *
 * 🔴 **والدخول بكلمة سر مش بكود، عن قصد**: الكود متخزّن **مهشّرًا**
 * (`sha256(JWT_SECRET:target:code)` في `auth.ts:57`)، فمفيش طريق نقرا منه الكود.
 * والـ٦ أرقام ممكن تتكسر بالقوة في ملّي ثانية لأن السكربت عنده `JWT_SECRET` —
 * وده بالظبط اللي **مابنعملوش**: سكربت بيعكس أكواد التحقق وعايش على السيرفر هو
 * مولّد تجاوز مصادقة لو تسرّب. فمسار الكود بيتفحص **لحد ما ينفع**: الطلب بيرجّع
 * ٢٠٤ (يعني Resend قبلت الرسالة) — ومابيتأكّدش إنها وصلت (درس `queued`).
 */

export interface JourneyStep { name: string; ok: boolean; detail: string }

/** نداء HTTP مجرّد — الـCLI بيحقن `fetch`، والاختبار بيحقن supertest */
export interface JourneyHttp {
  get(path: string, token?: string): Promise<{ status: number; body: unknown }>;
  post(path: string, body: unknown, token?: string): Promise<{ status: number; body: unknown }>;
}

export interface JourneyCreds {
  /** الحسابان الثابتان — نفسهم كل يوم، مش حسابات جديدة كل مرة */
  email1: string; email2: string; password: string;
}

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * بتمشي الرحلة كلها وبترجّع **كل** الخطوات — الناجحة والفاشلة.
 *
 * مابتوقفش عند أول فشل عن قصد: «الدخول فشل» وحدها معلومة ناقصة، أما «الدخول فشل
 * والترجمة شغّالة والإعلانات شغّالة» فبتقول إن العطل في المصادقة مش في التطبيق كله.
 */
export async function runJourney(http: JourneyHttp, creds: JourneyCreds): Promise<JourneyStep[]> {
  const steps: JourneyStep[] = [];
  const add = (name: string, ok: boolean, detail: string) => { steps.push({ name, ok, detail }); return ok; };

  // ١) مسار الكود: الطلب بيرجّع ٢٠٤ — يعني الكود اتولّد واتسلّم للمزوّد فعلًا.
  //    ومابيثبتش إن الإيميل وصل؛ ده بيتشاف في لوحة Resend وحدها.
  try {
    const r = await http.post("/auth/otp/request", { channel: "email", target: creds.email1 });
    add("otp:request", r.status === 204, r.status === 204 ? "٢٠٤ — الكود اتولّد واتبعت للمزوّد" : `رجّع ${r.status}`);
  } catch (e) { add("otp:request", false, `نداء فشل: ${(e as Error).message}`); }

  // ٢) خيار الدخول بالبريد مفتوح (لو اتقفل، كل المستخدمين بيتحبسوا برّه)
  try {
    const r = await http.get("/auth/channels");
    const email = obj(r.body).email === true;
    add("auth:channels", r.status === 200 && email, r.status === 200 ? `email=${String(obj(r.body).email)} phone=${String(obj(r.body).phone)}` : `رجّع ${r.status}`);
  } catch (e) { add("auth:channels", false, `نداء فشل: ${(e as Error).message}`); }

  // ٣) الدخول الفعلي بالحسابين
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  for (const [key, email] of [["1", creds.email1], ["2", creds.email2]] as const) {
    try {
      const r = await http.post("/auth/login", { target: email, password: creds.password });
      const b = obj(r.body);
      const tok = str(b.accessToken);
      const id = str(obj(b.user).id);
      if (r.status === 200 && tok && id) { tokens[key] = tok; ids[key] = id; }
      add(`login:${key}`, Boolean(tokens[key]), tokens[key] ? "دخل وأخد توكن" : `رجّع ${r.status} — ${str(obj(r.body).code) || "بلا كود"}`);
    } catch (e) { add(`login:${key}`, false, `نداء فشل: ${(e as Error).message}`); }
  }

  // ٤) الجلسة شغّالة فعلًا: /me بيرجّع نفس الحساب
  if (tokens["1"]) {
    try {
      const r = await http.get("/me", tokens["1"]);
      const same = str(obj(r.body).id) === ids["1"];
      add("me", r.status === 200 && same, same ? "الجلسة بترجّع نفس الحساب" : `رجّع ${r.status}`);
    } catch (e) { add("me", false, `نداء فشل: ${(e as Error).message}`); }
  }

  // ٥) رسالة من الأول للتاني — وبتوصل فعلًا
  let threadId = "";
  let messageId = "";
  if (tokens["1"] && ids["2"]) {
    try {
      const r = await http.post("/threads", { type: "dm", memberIds: [ids["2"]] }, tokens["1"]);
      threadId = str(obj(r.body).id);
      add("thread", Boolean(threadId), threadId ? "المحادثة جاهزة" : `رجّع ${r.status}`);
    } catch (e) { add("thread", false, `نداء فشل: ${(e as Error).message}`); }
  }
  if (threadId && tokens["1"]) {
    const text = `فحص يومي ${new Date().toISOString().slice(0, 16)}`;
    try {
      const r = await http.post(`/threads/${threadId}/messages`, { text }, tokens["1"]);
      messageId = str(obj(r.body).id);
      add("send", Boolean(messageId), messageId ? "الرسالة اتبعتت" : `رجّع ${r.status}`);
    } catch (e) { add("send", false, `نداء فشل: ${(e as Error).message}`); }
  }
  if (threadId && messageId && tokens["2"]) {
    try {
      const r = await http.get(`/threads/${threadId}/messages`, tokens["2"]);
      const list = Array.isArray(r.body) ? r.body : (obj(r.body).items as unknown[] ?? []);
      const got = list.some((m) => str(obj(m).id) === messageId);
      add("receive", got, got ? "الطرف التاني شافها" : `مش موجودة في ${list.length} رسالة`);
    } catch (e) { add("receive", false, `نداء فشل: ${(e as Error).message}`); }
  }
  // ٦) علامة القراءة بتتحدّث — ده اللي كان مكسورًا في ١٨ أكتوبر والأعمدة كلها سليمة
  if (threadId && messageId && tokens["2"] && tokens["1"]) {
    try {
      await http.post(`/threads/${threadId}/read`, {}, tokens["2"]);
      const r = await http.get(`/threads/${threadId}/messages`, tokens["1"]);
      const list = Array.isArray(r.body) ? r.body : (obj(r.body).items as unknown[] ?? []);
      const mine = list.find((m) => str(obj(m).id) === messageId);
      const read = obj(mine).read === true;
      add("read-receipt", read, read ? "اتقرت ظهرت عند الباعت" : "الرسالة اتقرت والعلامة ما اتحدّثتش");
    } catch (e) { add("read-receipt", false, `نداء فشل: ${(e as Error).message}`); }
  }

  // ٧) الترجمة — بتثبّت إن حاوية libretranslate عايشة (النصّ مابيخرجش من السيرفر)
  if (tokens["1"]) {
    try {
      const r = await http.post("/translate", { text: "صباح الخير", to: "en" }, tokens["1"]);
      const out = str(obj(r.body).text);
      // ٥٠١ = مش مفعّلة (حالة معروفة مش عطل) · ٥٠٢ = المزوّد واقع
      const known = r.status === 501;
      add("translate", r.status === 200 ? Boolean(out) : known,
        r.status === 200 ? `رجّعت: ${out.slice(0, 40)}` : known ? "٥٠١ — الترجمة مش مفعّلة (حالة معروفة)" : `رجّع ${r.status}`);
    } catch (e) { add("translate", false, `نداء فشل: ${(e as Error).message}`); }
  }

  // ٨) اكتشاف المجموعات والقنوات بيردّ
  if (tokens["1"]) {
    for (const path of ["/threads/public", "/channels"]) {
      try {
        const r = await http.get(path, tokens["1"]);
        add(`discover:${path}`, r.status === 200, r.status === 200 ? "بيردّ" : `رجّع ${r.status}`);
      } catch (e) { add(`discover:${path}`, false, `نداء فشل: ${(e as Error).message}`); }
    }
  }

  // ٩) كتالوج الإعلانات — المعلن دافع، فصمته عطل بيكلّف فلوس
  if (tokens["1"]) {
    try {
      const r = await http.get("/ads/catalog", tokens["1"]);
      add("ads:catalog", r.status === 200, r.status === 200 ? "بيردّ" : `رجّع ${r.status}`);
    } catch (e) { add("ads:catalog", false, `نداء فشل: ${(e as Error).message}`); }
  }

  return steps;
}

/** سطر واحد يتطبع: عدد الناجح والفاشل وأسماء الفاشل */
export function journeySummary(steps: JourneyStep[]): string {
  const bad = steps.filter((s) => !s.ok);
  return bad.length === 0
    ? `ok ${steps.length}/${steps.length}`
    : `fail ${bad.length}/${steps.length}: ${bad.map((s) => s.name).join(",")}`;
}
