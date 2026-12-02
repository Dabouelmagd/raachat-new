import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { startTestEnv } from "./helpers.js";

let env: Awaited<ReturnType<typeof startTestEnv>>;
beforeAll(async () => { env = await startTestEnv(); }, 120_000);
afterAll(async () => { await env?.stop(); }, 60_000);
const api = () => request(env.app);

describe("مطابقة جهات الاتصال", () => {
  it("يطابق بصيغ مختلفة، يستثني نفسي والمحظور، ومحتاج تسجيل دخول", async () => {
    const me = await env.login("01095000001", "أنا"), a = await env.login("01095000002", "صديق"), b = await env.login("01095000003", "محظور");
    await api().post("/contacts/match").send({ phones: ["01095000002"] }).expect(401);
    await api().post("/blocks").set(me.auth).send({ userId: b.user.id }).expect(204);
    const r = (await api().post("/contacts/match").set(me.auth).send({ phones: ["+20 109 5000002", "01095000001", "01095000003", "01000000000"] }).expect(200)).body;
    expect(r.onApp.map((u: any) => u.id)).toEqual([a.user.id]);
    expect(r.onApp[0]).not.toHaveProperty("phone");
    expect(r.notOnApp).toEqual(expect.arrayContaining(["01095000001", "01095000003", "01000000000"]));
    expect(r.notOnApp).not.toContain("+20 109 5000002");
  });

  /**
   * 🔴 الرد والمسار مايختلفوش (٢ ديسمبر ٢٠٢٦، بلاغ «مزامنة الأصدقاء لم تتفعل»).
   *
   * لو `/contacts/ready` قال «متاحة» والمطابقة بترجع فاضية دايمًا، المستخدم
   * يدّي صلاحية جهات اتصاله ويطلعله «مفيش حد من جهات اتصالك على التطبيق» — جملة
   * صحيحة حرفيًا وكاذبة في معناها. ولو العكس، مزامنة شغّالة يفضل مكتوب عليها
   * «غير متاحة». فالاختبار بيسأل الجاهزية **ويطابق فعلًا** في الحالتين.
   *
   * والحالة الفاضية هي **حالة الإنتاج الحقيقية**: `phoneVerifiedAt` مافيش مسار
   * في السيرفر بيحطّه (`POST /me/phone` بيكتب `null` صراحةً)، والقياس في ٤
   * نوفمبر طلّع صفر رقم على كل الحسابات.
   */
  it("🔴 جاهزية المطابقة = نتيجة المطابقة فعلًا، في الحالتين", async () => {
    const me = await env.login("01095100001", "أنا");
    const friend = await env.login("01095100002", "صديق");

    // (١) فيه رقم متحقَّق → جاهزة، والمطابقة بتلاقيه
    expect((await api().get("/contacts/ready").set(me.auth).expect(200)).body.ready).toBe(true);
    const hit = (await api().post("/contacts/match").set(me.auth).send({ phones: ["01095100002"] }).expect(200)).body;
    expect(hit.onApp.map((u: { id: string }) => u.id)).toEqual([friend.user.id]);

    // (٢) مفيش ولا رقم متحقَّق (حالة الإنتاج) → مش جاهزة، والمطابقة فاضية
    await env.ctx.db.user.updateMany({ data: { phoneVerifiedAt: null } });
    expect((await api().get("/contacts/ready").set(me.auth).expect(200)).body.ready).toBe(false);
    const miss = (await api().post("/contacts/match").set(me.auth).send({ phones: ["01095100002"] }).expect(200)).body;
    expect(miss.onApp, "الرقم المكتوب بالإيد مابيدخلش المطابقة").toEqual([]);
    expect(miss.notOnApp).toContain("01095100002");

    await api().get("/contacts/ready").expect(401);
  });
});

/**
 * مفتاح محدش بيقراه بيبوظ في سكوت: لو الشاشة بطّلت تسأل عن الجاهزية، نرجع لنفس
 * البلاغ — زرار مزامنة بيشتغل ويطلّع «مفيش حد» على مطابقة مستحيلة.
 */
describe("شاشة الأصدقاء بتقرا جاهزية المطابقة", () => {
  const ROOT = path.resolve(import.meta.dirname, "../..");
  // 🔴 بعد شيل التعليقات: التعليقات نفسها بتشرح العطل فبتذكر الاسم والشرط،
  // فحارس على الملف الخام بيعدّي على كود شال النداء وسابه في تعليق.
  const code = (p: string) =>
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/(?<!:)\/\/[^\n]*/g, "");

  it("🔴 بتنادي `matchReady` فعلًا", () => {
    expect(code("src/screens/FriendsScreen.tsx")).toMatch(/matchReady\(\)/);
  });

  it("🔴 والحكم بـ`ready === false` مش `!ready` — `null` معناها الرد لسه ما جاش", () => {
    const s = code("src/screens/FriendsScreen.tsx");
    expect(s, "لازم تعرض رسالة «غير متاحة» على `ready === false` بالظبط").toMatch(/ready === false/);
    expect(s, "ومنعرضش زرار المزامنة إلا لما تكون مش مرفوضة").toMatch(/ready !== false/);
  });

  it("‏`matchReady` بتاخد القرار من السيرفر مش مكتوب في الواجهة", () => {
    expect(code("src/contacts/device.ts")).toMatch(/\/contacts\/ready/);
  });
});
