/**
 * **الرحلة اليومية** — بتتشغّل هنا على تطبيق سليم، والمفروض **كل** خطوة تعدّي.
 *
 * 🔴 ده بيت القصيد في الملف ده: خطوة بتنادي مسارًا **مش موجود** بتفشل كل يوم إلى
 * الأبد، والتنبيه اليومي الكاذب بيدرّب الواحد إنه يتجاهل التنبيهات — فيضيع
 * التنبيه الحقيقي لما ييجي. (نفس عطل فحص TURN اللي كان بيضرب على اسم مالوش DNS
 * فبقى أحمر دايمًا وأعمى عن أي عطل حقيقي.) فالاختبار ده هو اللي بيثبّت إن كل
 * مسار في الرحلة **موجود وشكل رده زي ما الرحلة متوقّعة**.
 *
 * وفعلًا مسك واحدًا وأنا بكتبه: الرحلة كانت بتنادي `/groups/public` — والمسار
 * الحقيقي `/threads/public`.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { startTestEnv } from "./helpers.js";
import { journeySummary, runJourney, type JourneyHttp } from "../src/lib/journey.js";
import { todayCairo } from "../src/lib/cairo.js";

let env: Awaited<ReturnType<typeof startTestEnv>>;
beforeAll(async () => { env = await startTestEnv(); }, 120_000);
afterAll(async () => { await env?.stop(); }, 60_000);

const adultBirth = () => {
  const [y, m, d] = todayCairo().split("-").map(Number);
  const b = new Date(Date.UTC(y!, m! - 1, d!));
  b.setUTCFullYear(b.getUTCFullYear() - 30);
  return b.toISOString().slice(0, 10);
};

const EMAIL1 = "journey1@example.com";
const EMAIL2 = "journey2@example.com";
const PASSWORD = "journey-password-123";

/** نفس شكل `JourneyHttp` بالظبط، بس بـsupertest بدل fetch */
const http: JourneyHttp = {
  async get(path, token) {
    const r = token
      ? await request(env.app).get(path).set("Authorization", `Bearer ${token}`)
      : await request(env.app).get(path);
    return { status: r.status, body: r.body };
  },
  async post(path, body, token) {
    const q = request(env.app).post(path).send(body as object);
    const r = token ? await q.set("Authorization", `Bearer ${token}`) : await q;
    return { status: r.status, body: r.body };
  },
};

const register = async (target: string, name: string) => {
  await request(env.app).post("/auth/otp/request").send({ channel: "email", target }).expect(204);
  const code = env.sent.filter((s) => s.target === target).at(-1)!.code;
  await request(env.app).post("/auth/register")
    .send({ target, code, name, password: PASSWORD, birthDate: adultBirth() }).expect(201);
};

describe("الرحلة اليومية على تطبيق سليم", () => {
  beforeAll(async () => {
    await register(EMAIL1, "فحص يومي ١");
    await register(EMAIL2, "فحص يومي ٢");
  }, 60_000);

  it("🔴 كل خطوة بتعدّي — فمفيش تنبيه كاذب كل يوم", async () => {
    const steps = await runJourney(http, { email1: EMAIL1, email2: EMAIL2, password: PASSWORD });
    const bad = steps.filter((s) => !s.ok);
    expect(bad.map((s) => `${s.name}: ${s.detail}`).join("\n"), "خطوة بتفشل على تطبيق سليم = تنبيه يومي كاذب").toEqual("");
    expect(steps.length, "لازم تمشي الرحلة كلها مش تقف في النص").toBeGreaterThanOrEqual(12);
    expect(journeySummary(steps)).toMatch(/^ok \d+\/\d+$/);
  }, 60_000);

  it("الرحلة بتغطّي الحاجات اللي داليا طلبتها بالاسم", async () => {
    const steps = await runJourney(http, { email1: EMAIL1, email2: EMAIL2, password: PASSWORD });
    const names = steps.map((s) => s.name);
    for (const want of ["login:1", "send", "receive", "read-receipt", "translate", "discover:/threads/public", "discover:/channels", "ads:catalog"]) {
      expect(names, `الرحلة لازم تشمل ${want}`).toContain(want);
    }
  }, 60_000);

  it("كلمة سر غلط = الرحلة بتقول «الدخول فشل» ومابتوقفش عند أول فشل", async () => {
    const steps = await runJourney(http, { email1: EMAIL1, email2: EMAIL2, password: "wrong-password" });
    const login = steps.find((s) => s.name === "login:1");
    expect(login?.ok, "لازم تفشل").toBe(false);
    expect(login?.detail).toMatch(/bad_credentials/);
    // 🔴 ومع كده الخطوات اللي مش محتاجة دخول لازم تكون اتفحصت — «الدخول فشل»
    // وحدها معلومة ناقصة، و«الدخول فشل والقنوات شغّالة» بتحدّد العطل في المصادقة.
    expect(steps.find((s) => s.name === "auth:channels")?.ok, "القنوات مابتحتاجش دخول").toBe(true);
    expect(steps.find((s) => s.name === "otp:request")?.ok, "طلب الكود مابيحتاجش دخول").toBe(true);
    expect(journeySummary(steps)).toMatch(/^fail \d+\/\d+:/);
  }, 60_000);

  it("الملخّص سطر واحد وفيه أسماء الفاشل بس", () => {
    expect(journeySummary([{ name: "a", ok: true, detail: "" }])).toBe("ok 1/1");
    expect(journeySummary([{ name: "a", ok: true, detail: "" }, { name: "b", ok: false, detail: "" }]))
      .toBe("fail 1/2: b");
  });
});
