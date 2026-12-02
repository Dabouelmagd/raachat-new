/**
 * **اسم العرض عند إنشاء الحساب** — المسارين، والفلتر، وترتيب الحارس مع الكود.
 *
 * فيه تلات حاجات الملف ده موجود عشانها:
 *
 * 1. **الاسم في مسار الكود** (٢ ديسمبر ٢٠٢٦): `verifyOtp` كان بيعمل الحساب باسم
 *    `target.split("@")[0]` — يعني `hshawky2017@gmail.com` اسمه الظاهر لكل الناس
 *    «hshawky2017». ومع بقاء الكود هو المسار الافتراضي، ده بقى حال **أغلب**
 *    الحسابات الجديدة مش حالة نادرة.
 *
 * 2. **🔴 الفلتر كان على مسار واحد بس**: `PATCH /me` بيمرّر الاسم على
 *    `assertClean` (`routes/me.ts:30`) و`registerWithPassword` **مكانش** — يعني
 *    اسم فيه كلمة ممنوعة بيعدّي وقت التسجيل ويتعرض لكل الناس، وبعدين صاحبه
 *    مايقدرش يعدّله لأن `PATCH /me` بيرفضه. نفس نمط «الحارس على مسار واحد يبان
 *    مطبَّقًا وهو متخطّى بخطوة» (أسماء المجموعات والغرف والقنوات قبل كده).
 *
 * 3. **ترتيب الحارس مع استهلاك الكود**: الاسم المرفوض **مايحرقش الكود** — غير
 *    كده المستخدم يكتب اسمًا فيه كلمة ممنوعة، يترفض، وبعدين يلاقي الكود بايظ
 *    فيستنى كودًا جديدًا على غلطة اسم. نفس مبدأ تاريخ الميلاد في `adultOnly`.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { startTestEnv } from "./helpers.js";
import { todayCairo } from "../src/lib/cairo.js";

let env: Awaited<ReturnType<typeof startTestEnv>>;
beforeAll(async () => { env = await startTestEnv(); }, 120_000);
afterAll(async () => { await env?.stop(); }, 60_000);

/** تاريخ ميلاد بالغ محسوب من يوم القاهرة (نفس سبب `adultOnly`: UTC بيقلب الحدود) */
const adultBirth = () => {
  const [y, m, d] = todayCairo().split("-").map(Number);
  const base = new Date(Date.UTC(y!, m! - 1, d!));
  base.setUTCFullYear(base.getUTCFullYear() - 30);
  return base.toISOString().slice(0, 10);
};

const codeFor = async (target: string) => {
  await request(env.app).post("/auth/otp/request").send({ channel: "email", target }).expect(204);
  return env.sent.filter((s) => s.target === target).at(-1)!.code;
};

const nameOf = async (email: string) =>
  (await env.ctx.db.user.findUnique({ where: { email }, select: { name: true } }))?.name;

describe("الاسم في مسار الكود", () => {
  it("الاسم المبعوت هو اللي بيتسجّل — مش الجزء اللي قبل الـ@", async () => {
    const target = "hshawky2017@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "حسام شوقي" }).expect(200);
    expect(await nameOf(target)).toBe("حسام شوقي");
  });

  it("من غير اسم: بيتشتقّ من الإيميل — الاحتياطي لسه شغّال", async () => {
    const target = "fallbackname@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth() }).expect(200);
    expect(await nameOf(target)).toBe("fallbackname");
  });

  it("الاسم بيتشذّب، والمسافات الزايدة مابتتخزّنش", async () => {
    const target = "trimmed@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "  داليا  " }).expect(200);
    expect(await nameOf(target)).toBe("داليا");
  });

  it("🔴 اسم فيه كلمة ممنوعة مرفوض — و**الكود مابيضيعش**", async () => {
    const target = "dirtyname@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "أنا كلمةممنوعة" }).expect(400);
    // مفيش حساب اتعمل
    expect(await nameOf(target)).toBeUndefined();
    // و**نفس الكود** بيشتغل بعد تصحيح الاسم — ده بيت القصيد
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "اسم نضيف" }).expect(200);
    expect(await nameOf(target)).toBe("اسم نضيف");
  });

  it("اسم من حرف واحد مرفوض بـ invalid_name، والكود لسه صالح", async () => {
    const target = "shortname@example.com";
    const code = await codeFor(target);
    const r = await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "د" }).expect(400);
    expect(r.body.code).toBe("invalid_name");
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code, birthDate: adultBirth(), name: "دي" }).expect(200);
  });

  it("الحساب الموجود: الاسم المبعوت مع الدخول مابيغيّرش اسمه", async () => {
    const target = "existingname@example.com";
    const first = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code: first, birthDate: adultBirth(), name: "الاسم الأصلي" }).expect(200);
    const again = await codeFor(target);
    await request(env.app).post("/auth/otp/verify")
      .send({ channel: "email", target, code: again, name: "اسم مدسوس" }).expect(200);
    expect(await nameOf(target)).toBe("الاسم الأصلي");
  });
});

describe("الفلتر على التسجيل بكلمة سر", () => {
  it("🔴 اسم فيه كلمة ممنوعة مرفوض — كان بيعدّي قبل ٢ ديسمبر ٢٠٢٦", async () => {
    const target = "dirtypass@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/register")
      .send({ target, code, name: "badword هنا", password: "password-123", birthDate: adultBirth() }).expect(400);
    expect(await nameOf(target)).toBeUndefined();
  });

  it("والاسم النضيف بيعدّي بنفس الكود", async () => {
    const target = "cleanpass@example.com";
    const code = await codeFor(target);
    await request(env.app).post("/auth/register")
      .send({ target, code, name: "اسم نضيف", password: "password-123", birthDate: adultBirth() }).expect(201);
    expect(await nameOf(target)).toBe("اسم نضيف");
  });
});
