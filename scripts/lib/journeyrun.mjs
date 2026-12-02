/**
 * بيشغّل الرحلة اليومية **جوه حاوية الـapi** — بيتبعت على stdin زي
 * `turncheck.mjs` و`pushprobe.mjs` و`orphanprobe.mjs` (فمفيش حاجة تتحط في الصورة).
 *
 * المنطق كله في `dist/lib/journey.js` — نفس الكود اللي `server/test/journey.test.ts`
 * بيجرّبه على تطبيق سليم ويتأكد إن كل خطوة بتعدّي. فالسكربت ده نداء HTTP وطباعة وبس.
 *
 * بيكلّم `127.0.0.1:4000` جوه الحاوية — الـapi نفسه مباشرةً، بلا Caddy ولا نجنكس
 * ولا شبكة برّانية (و`monitor.sh` بيفحص الاتنين دول أصلًا). ومعناه كمان إن الفحص
 * **مابيحتاجش** يوصل للدومين من بره، وده مهم لأن أي جهة تانية ممكن تكون محجوبة.
 *
 * الخروج: 0 = كل الخطوات عدّت · 2 = فيه خطوة فاشلة · 3 = الإعداد ناقص.
 * والطباعة: أول سطر ملخّص (`ok N/N` أو `fail K/N: ...`) وبعده سطر لكل خطوة.
 * ⚠️ ومفيش ولا قيمة سر في الناتج — كلمة السر بتدخل من البيئة ومابتتطبعش أبدًا.
 */
const email1 = process.env.JOURNEY_EMAIL1 ?? "";
const email2 = process.env.JOURNEY_EMAIL2 ?? "";
const password = process.env.JOURNEY_PASSWORD ?? "";

if (!email1 || !email2 || !password) {
  console.log("setup-missing: JOURNEY_EMAIL1/JOURNEY_EMAIL2/JOURNEY_PASSWORD");
  process.exit(3);
}

const BASE = process.env.JOURNEY_BASE ?? "http://127.0.0.1:4000";

const call = async (method, path, body, token) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  let parsed = {};
  const text = await r.text();
  if (text) { try { parsed = JSON.parse(text); } catch { parsed = {}; } }
  return { status: r.status, body: parsed };
};

const http = {
  get: (path, token) => call("GET", path, undefined, token),
  post: (path, body, token) => call("POST", path, body, token),
};

let runJourney, journeySummary;
// كل استيراد لوحده عشان الرسالة تسمّي المودیول اللي فشل فعلًا — مش أول واحد
// (درس `set-birthdate`: «مش لاقي setBirthDate.js» والحقيقة إن prisma هو اللي فشل).
try {
  ({ runJourney, journeySummary } = await import("/app/dist/lib/journey.js"));
} catch (e) {
  console.log(`import-failed: /app/dist/lib/journey.js — ${e.message}`);
  process.exit(3);
}

const steps = await runJourney(http, { email1, email2, password });
console.log(journeySummary(steps));
for (const s of steps) console.log(`${s.ok ? "  ok" : "  FAIL"} ${s.name}: ${s.detail}`);
process.exit(steps.every((s) => s.ok) ? 0 : 2);
