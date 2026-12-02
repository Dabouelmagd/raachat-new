#!/usr/bin/env node
/**
 * بيعمل (أو بيحدّث) حسابَي **الفحص اليومي** جوه حاوية الـ API.
 *
 * ليه مباشرةً على القاعدة مش بـ`/auth/register`: التسجيل بيتطلّب كود تحقق،
 * والكود بيروح على الإيميل — وحسابات الفحص دي **مالهاش صناديق بريد**. والكود
 * متخزّن مهشّرًا فمفيش طريق نقراه. نفس طريقة `seed-demo` و`setBirthDate`:
 * الاتصال من `dist/db.js` نفسه، والتهشير من `dist/lib/password.js` — عشان
 * كلمة السر تتهشّر بنفس الدالة اللي الدخول بيتحقق بيها بالظبط.
 *
 * 🔴 والحسابان **مالهمش رقم تليفون** عن قصد: `unseedDemo` بيتعرّف على حسابات
 * الديمو بـ`DEMO_PHONES` (شوفي `lib/demoScope.ts`)، فالحسابان دول خارج نطاقه
 * تمامًا — «شيل الحسابات الوهمية» مش هيمسحهم بالغلط.
 *
 * واسمهما «فحص يومي ١/٢» عشان أي حد يشوفهما في اللوحة يعرف إنهما مش مستخدمين.
 * وتاريخ ميلادهما بالغ، فالقاعدة «كل حساب في الإنتاج سنّه محدَّد» تفضل صحيحة.
 *
 * ⚠️ ومابيطبعش ولا قيمة سر — الناتج كلمة واحدة.
 * التشغيل: $DC exec -T -e JOURNEY_PASSWORD -e JOURNEY_DOMAIN=... api node --input-type=module - < journeysetup.mjs
 */
const DB_LIB = process.env.RC_DB_LIB || "/app/dist/db.js";
const CFG = process.env.RC_CONFIG_LIB || "/app/dist/config.js";
const PW_LIB = process.env.RC_PASSWORD_LIB || "/app/dist/lib/password.js";
const url = (p) => (p.startsWith("/") ? `file://${p}` : p);

const password = process.env.JOURNEY_PASSWORD || "";
const domain = (process.env.JOURNEY_DOMAIN || "").trim();
if (password.length < 12) { console.error("❌ كلمة السر قصيرة — ١٢ حرفًا على الأقل"); process.exit(1); }
if (!domain) { console.error("❌ JOURNEY_DOMAIN ناقص"); process.exit(1); }

async function need(path, what) {
  try { return await import(url(path)); }
  catch (e) { console.error(`❌ مش قادر أحمّل ${what} من ${path} — شغّلي ده جوه حاوية الـ API. (${e.message})`); process.exit(1); }
}
const { createDb } = await need(DB_LIB, "اتصال القاعدة");
const { loadConfig } = await need(CFG, "إعدادات السيرفر");
const { hashPassword } = await need(PW_LIB, "تهشير كلمة السر");

const db = createDb(loadConfig().DATABASE_URL);
try {
  const hash = await hashPassword(password);
  // تاريخ ثابت وبالغ — الحسابان دول مش بني آدمين، والمطلوب بس إن السنّ محدَّد
  const birthDate = new Date("1990-01-01T00:00:00.000Z");
  for (const [n, email] of [[1, `journey1@${domain}`], [2, `journey2@${domain}`]]) {
    const name = `فحص يومي ${n}`;
    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      // إعادة التشغيل بتحدّث كلمة السر وبس — مابتعملش حسابًا تانيًا
      await db.user.update({ where: { email }, data: { passwordHash: hash, name, birthDate, modStatus: "active" } });
    } else {
      await db.user.create({ data: { email, name, birthDate, passwordHash: hash, wallet: { create: {} } } });
    }
  }
  console.log("DONE");
} catch (e) {
  console.error(`❌ فشل: ${e.message}`);
  process.exit(1);
} finally {
  await db.$disconnect();
}
