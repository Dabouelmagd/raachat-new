import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { startTestEnv } from "./helpers.js";
import { seedDemo, unseedDemo } from "../src/seed-demo.js";

/**
 * **حساب مراجعة آبل.** خانة `Sign-In Information` في App Store Connect كان
 * فيها رقم موبايل وكلمة سر، والدخول بقى **بالإيميل** من ٣ نوفمبر ٢٠٢٦ — يعني
 * المراجع مايقدرش يدخل والنسخة ترجع مرفوضة.
 *
 * والفحص الحاسم هنا **مش إن الصفّ اتكتب** — هو إن `POST /auth/login` بالقيم
 * دي بيرجّع ٢٠٠ فعلًا، وإن التطبيق **مش فاضي** بعدها (تطبيق محادثات فاضي سبب
 * رفض معروف تحت ٢٫١). ومعاهم إن مسح الحسابات التجريبية مستحيل يلمسه.
 *
 * والسكربت نفسه بيتشغّل مش الدالة بس — درس `setBirthDate`: الدالة عدّت في
 * الاختبارات والسكربت وقع في أول تشغيل حقيقي.
 */
let env: Awaited<ReturnType<typeof startTestEnv>>;
beforeAll(async () => { env = await startTestEnv(); }, 120_000);
afterAll(async () => { await env?.stop(); }, 60_000);

const ROOT = path.resolve(import.meta.dirname, "../..");
const SRC = path.join(ROOT, "scripts/lib/reviewsetup.mjs");
const src = () => fs.readFileSync(SRC, "utf8");
const DOMAIN = "test.local";
const EMAIL = `review@${DOMAIN}`;
const PASS = "كلمة-سر-المراجعة-الطويلة";

const run = (extra: Record<string, string>) =>
  new Promise<{ code: number; out: string }>((resolve) => {
    const child = execFile("node", ["--import", "tsx", "--input-type=module", "-"],
      { encoding: "utf8", cwd: path.join(ROOT, "server"), env: {
        ...process.env,
        DATABASE_URL: env.dbUrl, JWT_SECRET: "test-secret-test-secret",
        RC_DB_LIB: path.join(ROOT, "server/src/db.ts"),
        RC_CONFIG_LIB: path.join(ROOT, "server/src/config.ts"),
        RC_PASSWORD_LIB: path.join(ROOT, "server/src/lib/password.ts"),
        REVIEW_DOMAIN: DOMAIN,
        ...extra,
      } },
      (err, so, se) => resolve({ code: err ? ((err as { code?: number }).code ?? 1) : 0, out: so + se }));
    child.stdin!.write(src()); child.stdin!.end();
  });

const setup = (password = PASS) => run({ REVIEW_MODE: "setup", REVIEW_PASSWORD: password });
const check = () => run({ REVIEW_MODE: "check" });

const reviewThreads = async () => {
  const me = await env.ctx.db.user.findUnique({ where: { email: EMAIL }, select: { id: true } });
  if (!me) return [];
  return env.ctx.db.membership.findMany({
    where: { userId: me.id },
    select: { thread: { select: { id: true, type: true, _count: { select: { messages: true } } } } },
  });
};

describe("حساب مراجعة آبل", () => {
  it("🔴 بيعمل حسابًا المراجع **يدخل بيه فعلًا** — مش صفّ في القاعدة وبس", async () => {
    const r = await setup();
    expect(r.out).toContain("DONE");
    expect(r.code).toBe(0);

    // الفحص الحقيقي: نفس المسار اللي المراجع هيمشي فيه
    const login = await request(env.app).post("/auth/login").send({ target: EMAIL, password: PASS }).expect(200);
    expect(login.body.accessToken).toBeTruthy();
    const me = await request(env.app).get("/me").set({ Authorization: `Bearer ${login.body.accessToken}` }).expect(200);
    expect(me.body.name).toBe("حساب المراجعة");
  }, 90_000);

  it("🔴 والتطبيق **مش فاضي** قدامه — فردية وجروب وقناة وفيهم كلام", async () => {
    const rows = await reviewThreads();
    const kinds = rows.map((r) => r.thread.type).sort();
    expect(kinds).toEqual(["channel", "dm", "group"]);
    const msgs = rows.reduce((n, r) => n + r.thread._count.messages, 0);
    // تطبيق محادثات فاضي = رفض تحت «App completeness» (٢٫١)
    expect(msgs).toBeGreaterThanOrEqual(10);
  }, 60_000);

  it("إعادة التشغيل مابتعملش حسابًا تاني ولا بتكرّر الكلام", async () => {
    const before = await reviewThreads();
    const beforeMsgs = before.reduce((n, r) => n + r.thread._count.messages, 0);
    const users = await env.ctx.db.user.count({ where: { email: { endsWith: `@${DOMAIN}` } } });

    const r = await setup();
    expect(r.code).toBe(0);

    const after = await reviewThreads();
    expect(after.length).toBe(before.length);
    expect(after.reduce((n, x) => n + x.thread._count.messages, 0)).toBe(beforeMsgs);
    expect(await env.ctx.db.user.count({ where: { email: { endsWith: `@${DOMAIN}` } } })).toBe(users);
    // والدخول لسه شغّال بعد إعادة التشغيل
    await request(env.app).post("/auth/login").send({ target: EMAIL, password: PASS }).expect(200);
  }, 90_000);

  it("🔴 «شيل الحسابات الوهمية» مستحيل يلمسه — مالوش رقم تليفون", async () => {
    await seedDemo(env.ctx.db);
    const before = await reviewThreads();
    expect(before.length).toBe(3); // الفرضية قايمة قبل المسح

    await unseedDemo(env.ctx.db);

    // الحساب ومحادثاته ورسايله كلها لسه مكانها
    const after = await reviewThreads();
    expect(after.length).toBe(3);
    expect(after.reduce((n, x) => n + x.thread._count.messages, 0))
      .toBe(before.reduce((n, x) => n + x.thread._count.messages, 0));
    await request(env.app).post("/auth/login").send({ target: EMAIL, password: PASS }).expect(200);
  }, 90_000);

  it("`--check` بيقول الحالة الحقيقية بلا كتابة", async () => {
    const r = await check();
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^OK /m);
    expect(r.out).toMatch(/kinds=channel\+dm\+group/);
    // ومابيحذّرش طالما فيه محتوى
    expect(r.out).not.toMatch(/هيبان فاضي/);
  }, 60_000);

  it("بيرفض كلمة سر قصيرة ومابيكتبش حاجة", async () => {
    const r = await setup("قصيرة");
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/قصيرة/);
  }, 60_000);

  it("**مابيستوردش `@prisma/client`** — الـ client مولَّد في مسار مخصّص", () => {
    // التعليقات بتشرح الأسباب فبتذكر الأسماء — فبنشيلها قبل الفحص
    const code = src().replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code, "الاستيراد ده بيفشل في حاوية الإنتاج").not.toMatch(/@prisma\/client/);
    expect(code).toMatch(/createDb/);
    expect(code).toMatch(/async function need/);
  });

  it("🔴 الحسابان مالهمش `phone` في الكود — ده اللي بيخرّجهم من نطاق مسح الديمو", () => {
    const code = src().replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code, "أي `phone` هنا بيدخّلهم نطاق `unseedDemo`").not.toMatch(/\bphone\b/);
  });
});
