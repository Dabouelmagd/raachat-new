/**
 * ترجمة أكواد أخطاء السيرفر لنصّ بلغة الواجهة.
 *
 * 🔴 ليه الملف ده موجود: `AuthScreen` كان بيعرض `(e as Error).message` **زي ما هي**،
 * ورسائل السيرفر كلها عربي — فاللي فاتح التطبيق بالإنجليزي كان بياخد خطأ عربي على
 * شاشة إنجليزية بالكامل (اتشاف على جهاز حقيقي: شاشة English ورسالة «الإيميل أو
 * كلمة السر غلط»). والمستخدم الصيني أو الفرنسي أسوأ.
 *
 * دالة خالصة **بلا أي import** — عشان تتجرّب لوحدها من غير بيئة Vite، نفس نمط
 * `admin/src/fileUrl.js` و`src/contacts/errorKind.ts`.
 *
 * بترجّع `[ar, en]` واللي بينادي بيعدّيها على `t()`، أو `null` لو الكود مش معروف —
 * ووقتها الواجهة بترجع لرسالة السيرفر (أحسن من نصّ عام يخفي السبب).
 */
export type AuthErrorText = readonly [ar: string, en: string];

const MAP: Record<string, AuthErrorText> = {
  // 🔴 رسالة واحدة لتلات حالات عن قصد (كلمة سر غلط · حساب مش موجود · حساب مالوش
  // كلمة سر) — الرد الموحَّد بيمنع إن المسار يبقى وسيلة لمعرفة مين عنده حساب.
  // فالنصّ بيقول للمستخدم **الطريق البديل** بدل ما يحاول يفرّق بين التلاتة.
  bad_credentials: [
    "الإيميل أو كلمة السر غلط. ولو ما عملتش كلمة سر أصلًا، ادخل بكود على بريدك.",
    "Wrong email or password. If you never set a password, sign in with a code sent to your email.",
  ],
  invalid_code: ["الكود غلط أو انتهت صلاحيته — اطلب كودًا جديدًا.", "That code is wrong or expired — ask for a new one."],
  birth_date_required: ["دي أول مرة تدخل بالإيميل ده، فمحتاجين تاريخ ميلادك. وكودك لسه صالح.", "This is your first sign-in with this email, so we need your date of birth. Your code is still valid."],
  under_age: ["رع شات للبالغين — ١٨ سنة أو أكثر.", "Raa Chat is for adults — 18 or older."],
  invalid_birth_date: ["تاريخ الميلاد مش صحيح.", "That date of birth isn't valid."],
  invalid_target: ["الإيميل مش مكتوب صح.", "That email doesn't look right."],
  invalid_name: ["اكتب اسمًا من حرفين على الأقل وبلا كلمات مخالفة.", "Enter a name of at least two characters, with no objectionable words."],
  objectionable: ["الاسم ده مخالف لقواعد المجتمع في رع شات.", "That name breaks the Raa Chat community rules."],
  already_registered: ["الإيميل ده مسجّل بالفعل — ادخل بكلمة السر.", "This email is already registered — sign in with your password."],
  needs_password_setup: ["الإيميل ده له حساب بيدخل بكود. ادخل بالكود، وبعدها اعمل كلمة سر من «الحساب ← الأمان».", "This email has an account that signs in with a code. Sign in with the code, then set a password from Account → Security."],
  registration_closed: ["التسجيل الجديد مقفول مؤقتًا.", "New registrations are closed for now."],
  account_suspended: ["الحساب ده موقوف. للاستفسار: info@datalifeai.com", "This account is suspended. To ask about it: info@datalifeai.com"],
  channel_unavailable: ["الطريقة دي مش متاحة دلوقتي — استخدم البريد الإلكتروني.", "That method isn't available right now — please use email."],
  too_many: ["محاولات كتير في وقت قصير — استنى دقيقة وحاول تاني.", "Too many attempts — wait a minute and try again."],
  no_account: ["مفيش حساب بالإيميل ده.", "There's no account with this email."],
  email_required: ["الحساب ده مالوش إيميل. ضيفه من «الحساب» عشان توصلك الأكواد.", "This account has no email. Add one from Account so codes can reach you."],
};

/** `code` من رد السيرفر → نصّ بلغة الواجهة، أو `null` لو مش معروف. */
export function authErrorText(code: unknown): AuthErrorText | null {
  return (typeof code === "string" && MAP[code]) || null;
}

/** الأكواد المعروفة — للاختبارات ولأي حارس عايز يقارنها بأكواد السيرفر. */
export const KNOWN_AUTH_ERRORS = Object.keys(MAP);
