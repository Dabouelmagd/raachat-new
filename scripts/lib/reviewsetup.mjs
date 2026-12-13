#!/usr/bin/env node
/**
 * بيعمل (أو بيحدّث) **حساب مراجعة آبل** جوه حاوية الـ API، ومعاه محتوى يشوفه.
 *
 * ليه موجود: خانة `Sign-In Information` في App Store Connect لازم يكون فيها
 * إيميل وكلمة سر **شغّالين على الإنتاج** — ومن غيرهم المراجع مايقدرش يدخل
 * والنسخة بترجع مرفوضة. والبيانات اللي كانت متسجّلة هناك رقم موبايل وكلمة سر،
 * والدخول بقى **بالإيميل** من ٣ نوفمبر ٢٠٢٦ — يعني مستحيل تشتغل.
 *
 * 🔴 وليه معاه محتوى: تطبيق محادثات المراجع يدخله ويلاقيه **فاضي** بيترفض تحت
 * «App completeness» (٢٫١) — دي من أشهر أسباب الرفض. فبنزرع محادثة فردية
 * وجروب وقناة عشان يجرّب التلات أنواع فعلًا.
 *
 * ليه مباشرةً على القاعدة مش بـ`/auth/register`: التسجيل بيتطلّب كود تحقق
 * بيروح على الإيميل، والحسابات دي **مالهاش صناديق بريد**، والكود متخزّن مهشّرًا
 * فمفيش طريق نقراه. نفس طريقة `journeysetup` و`setBirthDate`: الاتصال من
 * `dist/db.js` نفسه، والتهشير من `dist/lib/password.js` — عشان كلمة السر
 * تتهشّر بنفس الدالة اللي الدخول بيتحقق بيها بالظبط.
 *
 * 🔴 والحسابان **مالهمش رقم تليفون** عن قصد: `unseedDemo` بيتعرّف على حسابات
 * الديمو بـ`DEMO_PHONES` (شوفي `lib/demoScope.ts`)، فدول خارج نطاقه تمامًا —
 * «شيل الحسابات الوهمية» مستحيل يمسحهم ولا يمسح محادثاتهم.
 *
 * وبينضم لـ`createdById` بتاع كل محادثة حساب موجود، فمفيش جروب بيفضل بلا مالك.
 *
 * ⚠️ ومابيطبعش ولا قيمة سر — الناتج كلمة واحدة (`DONE`) أو تقرير `--check`.
 */
const DB_LIB = process.env.RC_DB_LIB || "/app/dist/db.js";
const CFG = process.env.RC_CONFIG_LIB || "/app/dist/config.js";
const PW_LIB = process.env.RC_PASSWORD_LIB || "/app/dist/lib/password.js";
const url = (p) => (p.startsWith("/") ? `file://${p}` : p);

const mode = (process.env.REVIEW_MODE || "setup").trim();
const password = process.env.REVIEW_PASSWORD || "";
const domain = (process.env.REVIEW_DOMAIN || "").trim();
if (!domain) { console.error("❌ REVIEW_DOMAIN ناقص"); process.exit(1); }
if (mode === "setup" && password.length < 12) {
  console.error("❌ كلمة السر قصيرة — ١٢ حرفًا على الأقل"); process.exit(1);
}

async function need(path, what) {
  try { return await import(url(path)); }
  catch (e) { console.error(`❌ مش قادر أحمّل ${what} من ${path} — شغّلي ده جوه حاوية الـ API. (${e.message})`); process.exit(1); }
}
const { createDb } = await need(DB_LIB, "اتصال القاعدة");
const { loadConfig } = await need(CFG, "إعدادات السيرفر");
const pw = mode === "setup" ? await need(PW_LIB, "تهشير كلمة السر") : {};
const { hashPassword, verifyPassword } = pw;

const EMAIL = `review@${domain}`;
const PEER_EMAIL = `review-peer@${domain}`;
// أسماء صريحة: أي حد يشوفهم في لوحة الإدارة يعرف إنهم مش مستخدمين حقيقيين
const NAME = "حساب المراجعة";
const PEER_NAME = "زميل المراجعة";
const GROUP_NAME = "مجموعة المراجعة";
const CHANNEL_NAME = "قناة المراجعة";

const db = createDb(loadConfig().DATABASE_URL);

/** وقت قبل كذا دقيقة من دلوقتي — عشان الرسايل تبان متفرّقة مش كلها في نفس الثانية */
const ago = (min) => new Date(Date.now() - min * 60_000);

async function report() {
  const me = await db.user.findUnique({ where: { email: EMAIL }, select: { id: true, passwordHash: true, deletedAt: true } });
  if (!me) { console.log("MISSING — حساب المراجعة مش موجود"); return; }
  if (me.deletedAt) { console.log("DELETED — الحساب موجود بس ممحو"); return; }
  if (!me.passwordHash) { console.log("NO-PASSWORD — الحساب موجود ومفيش له كلمة سر، فالدخول مستحيل"); return; }
  const rows = await db.membership.findMany({
    where: { userId: me.id },
    select: { thread: { select: { type: true, name: true, _count: { select: { messages: true } } } } },
  });
  // الحكم على **المحتوى اللي المراجع هيشوفه**، مش على وجود الحساب:
  // حساب سليم في تطبيق فاضي هو بالظبط سبب الرفض اللي السكربت ده موجود يمنعه.
  const msgs = rows.reduce((n, r) => n + r.thread._count.messages, 0);
  const kinds = [...new Set(rows.map((r) => r.thread.type))].sort().join("+") || "—";
  console.log(`OK email=${EMAIL} threads=${rows.length} kinds=${kinds} messages=${msgs}`);
  if (rows.length === 0 || msgs === 0) console.log("⚠️ الحساب شغّال إنما التطبيق هيبان فاضي قدام المراجع");
}

async function upsertUser(email, name, hash) {
  const birthDate = new Date("1990-01-01T00:00:00.000Z"); // بالغ وثابت — دول مش بني آدمين
  const found = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (found) {
    await db.user.update({ where: { email }, data: { passwordHash: hash, name, birthDate, modStatus: "active", deletedAt: null } });
    return found.id;
  }
  const made = await db.user.create({ data: { email, name, birthDate, passwordHash: hash, wallet: { create: {} } }, select: { id: true } });
  return made.id;
}

/** بيضيف رسايل لمحادثة **لو كانت فاضية بس** — فإعادة التشغيل مابتكرّرش الكلام */
async function fillIfEmpty(threadId, lines) {
  const n = await db.message.count({ where: { threadId } });
  if (n > 0) return;
  for (const [authorId, text, min] of lines) {
    await db.message.create({ data: { threadId, authorId, text, createdAt: ago(min) } });
  }
}

async function setup() {
  const hash = await hashPassword(password);
  const meId = await upsertUser(EMAIL, NAME, hash);
  const peerId = await upsertUser(PEER_EMAIL, PEER_NAME, hash);

  // ١) محادثة فردية — نفس `dmKey` اللي `POST /threads` بيبنيه (`routes/threads.ts`)،
  //    وإلا التطبيق يعمل محادثة تانية جنبها أول ما المراجع يفتحها.
  const dmKey = [meId, peerId].sort().join(":");
  const dm = await db.thread.upsert({
    where: { dmKey }, update: {},
    create: { type: "dm", dmKey, createdById: peerId, members: { create: [{ userId: meId }, { userId: peerId }] } },
    select: { id: true },
  });
  await fillIfEmpty(dm.id, [
    [peerId, "أهلًا بك في رع شات 👋", 95],
    [meId, "شكرًا، التطبيق يبدو رائعًا", 92],
    [peerId, "جرّب الترجمة الفورية من زرّ الترجمة في أعلى المحادثة", 60],
    [meId, "تمام، سأجرّبها الآن", 58],
    [peerId, "وتقدر تبعث رسالة صوتية أو تبدأ مكالمة من أعلى الشاشة", 20],
  ]);

  // ٢) جروب
  let group = await db.thread.findFirst({ where: { type: "group", name: GROUP_NAME, createdById: peerId }, select: { id: true } });
  if (!group) {
    group = await db.thread.create({
      data: {
        type: "group", name: GROUP_NAME, createdById: peerId,
        members: { create: [{ userId: peerId, role: "owner" }, { userId: meId, role: "member" }] },
      },
      select: { id: true },
    });
  }
  await fillIfEmpty(group.id, [
    [peerId, "مرحبًا بالجميع في المجموعة", 80],
    [meId, "شكرًا على الإضافة", 75],
    [peerId, "يمكنكم إنشاء استطلاع من زرّ المرفقات", 40],
  ]);

  // ٣) قناة — مالكها الزميل والمراجع **مشترك**، فيشوف شريط «للقراءة فقط»
  //    وده أوضح عرض لفرق القناة عن الجروب.
  let ch = await db.thread.findFirst({ where: { type: "channel", name: CHANNEL_NAME, createdById: peerId }, select: { id: true } });
  if (!ch) {
    ch = await db.thread.create({
      data: {
        type: "channel", name: CHANNEL_NAME, about: "قناة تعريفية بمزايا التطبيق",
        createdById: peerId, isPublic: true,
        members: { create: [{ userId: peerId, role: "owner" }, { userId: meId, role: "member" }] },
      },
      select: { id: true },
    });
  }
  await fillIfEmpty(ch.id, [
    [peerId, "القنوات للنشر من صاحب القناة فقط، والمشتركون يقرأون ويتفاعلون", 70],
    [peerId, "جرّب الغرف الصوتية من تبويب الغرف", 30],
  ]);

  // علامات القراءة: المراجع يفتح التطبيق فيلاقي رسايل غير مقروءة في الفردية
  // (فيشوف العدّاد والاسم الغامق) والباقي مقروء — مش كله غير مقروء ولا كله مقروء.
  const now = new Date();
  await db.membership.updateMany({ where: { userId: meId, threadId: { in: [group.id, ch.id] } }, data: { lastReadAt: now, lastDeliveredAt: now } });
  await db.membership.updateMany({ where: { userId: peerId }, data: { lastReadAt: now, lastDeliveredAt: now } });

  // 🔴 فحص إيجابي بعد الكتابة، **بنفس دالة الدخول نفسها**: بنقرا الهاش من
  // القاعدة تاني (مش من المتغيّر اللي لسه حاسبينه) ونمرّره على `verifyPassword`
  // اللي `auth.ts:243` بيتحقق بيها بالظبط. من غير ده ممكن الحساب يتكتب وكلمة
  // السر ماتشتغلش، ومانعرفش غير لما المراجع يجرّب — وساعتها يبقى ردّ رفض.
  const back = await db.user.findUnique({ where: { email: EMAIL }, select: { passwordHash: true } });
  if (!(await verifyPassword(password, back?.passwordHash))) {
    console.error("❌ الحساب اتكتب إنما الدخول بكلمة السر دي مش شغّال — متكتبيهاش في App Store Connect");
    process.exit(2);
  }

  console.log("DONE");
}

try {
  if (mode === "check") await report();
  else await setup();
} catch (e) {
  console.error(`❌ فشل: ${e.message}`);
  process.exit(1);
} finally {
  await db.$disconnect();
}
