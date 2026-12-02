import { useEffect, useRef, useState } from "react";
import { LEGAL } from "../legal";
import { Mail, Phone, ArrowRight, Eye, EyeOff } from "lucide-react";
import { HorusMark } from "../components/Header";
import { LangSwitch } from "../components/LangSwitch";
import { useDir, useT, num } from "../i18n";
import { ArrowLeft } from "lucide-react";
import { API_ON, api, getRemember, loginWithPassword, registerWithPassword, requestOtp, resetPassword, setRemember, verifyOtp } from "../api/client";
import { authErrorText, type AuthErrorText } from "../auth/authErrors";

// كود التحقق في وضع الديمو (مفيش سيرفر، فمفيش رسالة بتتبعت)
export const MOCK_OTP = "123456";

/**
 * - `otp`: **الافتراضي** — إيميل + كود، وبيدخل وبيعمل حساب جديد بنفس المسار
 *   (`verifyOtp` بيعمل الحساب لو الإيميل جديد، وبيسأل الاسم وتاريخ الميلاد وقتها).
 * - `login`: إيميل + كلمة سر — للي عامل كلمة سر بنفسه.
 * - `signup`: اسم + إيميل + كلمة سر من أول مرة.
 * - `forgot`: كود على الإيميل + كلمة سر جديدة.
 *
 * 🔴 ليه الكود هو الافتراضي (اتغيّر ٢ ديسمبر ٢٠٢٦ بطلب داليا «التسجيل أسهل وأسرع
 * وأوضح»): التسجيل بكلمة سر كان بيطلب **خمس حاجات** (اسم · إيميل · كلمة سر ·
 * تاريخ ميلاد · كود) والدخول بكلمة السر بيفشل بـ`bad_credentials` لأي حساب
 * **مالوش كلمة سر أصلًا** — وده حال أي حساب اتعمل قبل ١٢ أكتوبر أو اتعمل بكود،
 * فصاحبه ممكن يقعد يحاول للأبد. ومسار الكود مابيفشلش في الحالة دي خالص، وكان
 * مخبّي في لينك رمادي صغير تحت الشاشة.
 */
type Mode = "login" | "signup" | "forgot" | "otp";
type Method = "phone" | "email";

const MIN_PASS = 8;

export default function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("otp");
  const [step, setStep] = useState<"form" | "code">("form");
  /** «تذكّرني» — بيختار مكان تخزين الجلسة (شوفي `setRemember` في api/client) */
  const [remember, setRememberUi] = useState(getRemember);
  /** الدخول بكلمة السر فشل → بنعرض طريق الكود كزرار واضح مش لينك صغير */
  const [offerCode, setOfferCode] = useState(false);
  const [method, setMethod] = useState<Method>("email"); // في وضع الكود بس
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [pass, setPass] = useState("");
  /**
   * تاريخ الميلاد — **رع شات ١٨+**. مطلوب لإنشاء أي حساب جديد: في «حساب جديد»
   * بيبان في الفورم، وفي «دخول بكود» بيبان **بس** لو السيرفر قال `birth_date_required`
   * (يعني الكود ده هيعمل حساب جديد). والسيرفر **مابيستهلكش الكود** في الحالة دي،
   * فنفس الكود بيشتغل بعد ما المستخدم يكتب تاريخه.
   */
  const [birth, setBirth] = useState("");
  const [needBirth, setNeedBirth] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const t = useT();
  const Back = useDir() === "rtl" ? ArrowRight : ArrowLeft;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  /**
   * **تركيز خانة الكود الأولى بعد الرسم، مش بمؤقّت.**
   *
   * كان في `sendCode`: `setTimeout(() => refs.current[0]?.focus(), 50)` — لأن
   * الخانة لسه ما اترسمتش وقت النداء. والمؤقّت ده كان **بيسرق التركيز
   * متأخرًا**: تحت أي بطء (جهاز مشغول · تحميل) بيولع بعد ما المستخدم يكون بدأ
   * يكتب، فالرقم اللي بيكتبه ينزل في **الخانة الأولى** ويمسح اللي فيها — ومفيش
   * أي رسالة خطأ. اتعاد إنتاجه: ١ من ١٢٠ تشغيلة تحت حمل، والصورة طلعت «خانة ١
   * فيها رقم خانة ٢» وخانة ٢ فاضية. ودي كانت سبب تذبذب اختبارين من غير ما حد
   * يعرف السبب.
   *
   * الـ effect بيشتغل **بعد** الـ commit فالـ ref موجود، ومفيش تأخير يلحق
   * المستخدم. والقاعدة: مفيش `setTimeout` لتركيز عنصر — الـ effect هو المكان.
   */
  useEffect(() => {
    if (step === "code") refs.current[0]?.focus();
  }, [step]);
  /**
   * قنوات التحقق المتاحة من السيرفر. SMS **مش شغّال في الإنتاج**، فخيار «التليفون»
   * كان طريق مسدود: المستخدم يكتب رقمه ويستنى كود عمره ما هييجي. دلوقتي الخيار
   * بيتقفل بقرار السيرفر — ولما SMS يتفعّل بيرجع لوحده من غير نشر واجهة.
   * في وضع الديمو (مفيش API) الاتنين متاحين.
   */
  const [channels, setChannels] = useState<{ phone: boolean; email: boolean }>({ phone: true, email: true });
  useEffect(() => {
    if (!API_ON) return;
    let alive = true;
    void api<{ phone: boolean; email: boolean }>("/auth/channels", { auth: false })
      .then((c) => { if (alive) { setChannels(c); if (!c.phone) setMethod("email"); } })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (step !== "code" || seconds <= 0) return;
    const h = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(h);
  }, [step, seconds]);

  const codeChannel: Method = mode === "otp" ? method : "email";
  const target = codeChannel === "phone" ? value.replace(/\s/g, "") : value.trim().toLowerCase();
  const targetOk = codeChannel === "phone" ? /^01[0-9]{9}$/.test(target) : /^\S+@\S+\.\S+$/.test(target);
  const passOk = pass.length >= MIN_PASS;
  /** السن بالسنين الكاملة من `yyyy-mm-dd` (تقويم المتصفح — السيرفر هو الحكم النهائي بتوقيت القاهرة) */
  const ageOf = (v: string) => {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return -1;
    const now = new Date();
    let a = now.getFullYear() - d.getUTCFullYear();
    const m = now.getMonth() - d.getUTCMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getUTCDate())) a--;
    return a;
  };
  const birthOk = ageOf(birth) >= 18 && ageOf(birth) <= 120;
  const formOk =
    mode === "login" ? targetOk && pass.length > 0
    : mode === "signup" ? targetOk && passOk && name.trim().length >= 2 && birthOk
    : targetOk; // forgot · otp

  const go = (m: Mode) => { setMode(m); setStep("form"); setError(""); setPass(""); setBirth(""); setNeedBirth(false); setOfferCode(false); setDigits(Array(6).fill("")); };
  /**
   * الخطأ بلغة الواجهة. `authErrorText` بيترجم الكود المعروف، ولو مش معروف بنرجع
   * لرسالة السيرفر — أحسن من نصّ عام يخفي السبب الحقيقي عن المستخدم وعننا.
   */
  const fail = (e: unknown) => {
    const pair = authErrorText((e as { code?: string }).code);
    setError(pair ? t(pair[0], pair[1]) : (e as Error).message || t("حصل خطأ، حاول تاني", "Something went wrong, try again"));
    setBusy(false);
  };
  /**
   * 🔴 لازم **قبل** أي نداء بيعمل جلسة: `setSession` بيكتب في المخزن اللي التفضيل
   * بيقوله، فلو اتظبط بعد الدخول الجلسة بتكون اتكتبت في المكان الغلط خلاص.
   */
  const applyRemember = () => setRemember(remember);

  /** يطلب كود ويروح لخطوة الكود (التسجيل · النسيان · الدخول بكود) */
  const sendCode = async () => {
    setError("");
    if (API_ON) {
      setBusy(true);
      try { await requestOtp(codeChannel, target); } catch (e) { return fail(e); }
      setBusy(false);
    }
    setDigits(Array(6).fill(""));
    setSeconds(30);
    setStep("code");
    // لو إحنا أصلًا في خطوة الكود (إعادة إرسال) الخانة مرسومة فالتركيز فوري.
    // وأول دخول للخطوة بيتولّى عليه الـ effect تحت — **مفيش مؤقّت**.
    refs.current[0]?.focus();
  };

  const submitForm = async () => {
    setError("");
    setOfferCode(false);
    applyRemember();
    if (mode === "login") {
      if (!API_ON) return onDone(); // ديمو: مفيش سيرفر يتحقق
      setBusy(true);
      try { await loginWithPassword(target, pass); onDone(); } catch (e) {
        fail(e);
        // الرد موحَّد فمستحيل نعرف هل كلمة السر غلط ولا الحساب مالوش كلمة سر —
        // فبنعرض الطريق اللي بينجح في الحالتين بدل ما نخمّن.
        if ((e as { code?: string }).code === "bad_credentials") setOfferCode(true);
      }
      return;
    }
    await sendCode(); // signup · forgot · otp
  };

  /** الكود كامل: السلوك بيختلف حسب المود */
  const useCode = async (full: string) => {
    if (!API_ON) {
      if (full === MOCK_OTP) setTimeout(onDone, 300);
      else setError(t("الكود غير صحيح، حاول مرة أخرى", "Incorrect code, please try again"));
      return;
    }
    setBusy(true);
    applyRemember();
    try {
      if (mode === "signup") await registerWithPassword(target, full, name.trim(), pass, birth);
      else if (mode === "forgot") await resetPassword(target, full, pass);
      // حساب جديد بكود: بنبعت الاسم كمان عشان مايتشتقّش من الإيميل (`nameFromEmail`
      // بترجّع الجزء قبل الـ@، وده بيبقى اسم العرض الظاهر لكل الناس).
      else await verifyOtp(codeChannel, target, full, needBirth ? birth : undefined, needBirth ? name.trim() || undefined : undefined);
      onDone();
    } catch (e) {
      const code = (e as { code?: string }).code;
      // حساب جديد بكود: السيرفر عايز تاريخ الميلاد و**الكود لسه صالح** — فبنطلبه
      // ومابنفضّيش الخانات، والمستخدم يضغط «تأكيد» بنفس الكود.
      if (code === "birth_date_required") {
        setNeedBirth(true);
        fail(e);
        return;
      }
      fail(e);
      // الاسم أو التاريخ المرفوض **مابيحرقش الكود** على السيرفر، فبنسيب الخانات
      // مليانة عشان «تأكيد» يشتغل بنفس الكود بعد التصحيح.
      if (code !== "under_age" && code !== "invalid_birth_date" && code !== "invalid_name" && code !== "objectionable") {
        setDigits(Array(6).fill(""));
        refs.current[0]?.focus();
      }
    }
  };

  /**
   * بيحطّ أرقام في الخانات من موضع `from` ويكمّل اللي بعدها.
   * **اللصق لازم يملا الخانات كلها**: المستخدم بينسخ الكود من الإيميل ويلزقه في
   * أول خانة — وقبل كده كان بيتحط رقم واحد بس والباقي يضيع، فيضطر يكتبه بإيده.
   * وده كمان بيمسك الكيبورد اللي بيكتب الكود كله في خانة واحدة (autofill).
   */
  const fillFrom = (from: number, raw: string) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) return;
    const next = [...digits];
    for (let k = 0; k < typed.length && from + k < 6; k++) next[from + k] = typed[k]!;
    setDigits(next);
    setError("");
    const last = Math.min(from + typed.length, 6) - 1;
    refs.current[Math.min(last + 1, 5)]?.focus();
    // «نسيت كلمة السر» محتاج كلمة السر الجديدة كمان، فالتأكيد بزرار مش تلقائي
    if (next.every(Boolean) && mode !== "forgot") void useCode(next.join(""));
  };

  const setDigit = (i: number, v: string) => {
    // الخانة فيها رقم واحد، فلو جه أكتر (لصق أو autofill) بنوزّعه على اللي بعدها
    const typed = v.replace(/\D/g, "");
    if (typed.length > 1) { fillFrom(i, typed); return; }
    const d = typed.slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    setError("");
    if (d && i < 5) refs.current[i + 1]?.focus();
    if (next.every(Boolean) && mode !== "forgot") void useCode(next.join(""));
  };

  const title =
    mode === "signup" ? t("حساب جديد بكلمة سرّ", "New account with a password")
    : mode === "forgot" ? t("نسيت كلمة السر", "Forgot password")
    : mode === "otp" ? t("الدخول أو إنشاء حساب", "Sign in or create an account")
    : t("الدخول بكلمة السرّ", "Sign in with a password");

  const sub =
    step === "code" ? t("اكتب الكود اللي وصلك", "Enter the code we sent you")
    : mode === "signup" ? t("اسمك وبريدك وكلمة سرّ — وكود تأكيد مرة واحدة", "Your name, email and a password — plus a one-time confirmation code")
    : mode === "forgot" ? t("هنبعت كود على بريدك تعمل بيه كلمة سرّ جديدة", "We'll email you a code to set a new password")
    : mode === "otp" ? t("بريدك بس — من غير كلمة سر", "Just your email — no password needed")
    : t("للي عامل كلمة سرّ لحسابه", "For accounts that have set a password");

  /**
   * 🔴 إرشاد لكل خطوة (بطلب داليا ٢ ديسمبر ٢٠٢٦: «كل خطوة تتطلع رسالة تقول الخطوة
   * دي تتعمل إزاي»). مكتوب بصيغة **اعمل إيه دلوقتي وإيه اللي جايّ بعده** — مش
   * وصفًا للشاشة. و`role="status"` عشان قارئ الشاشة يقراه أول ما يتغيّر.
   */
  const hint: AuthErrorText =
    step === "code"
      ? needBirth
        ? ["اكتب اسمك وتاريخ ميلادك، ودوس «تأكيد». كودك لسه صالح — متطلبش كود جديد.",
           "Enter your name and date of birth, then press Confirm. Your code is still valid — no need to request a new one."]
        : mode === "forgot"
          ? ["اكتب الكود اللي في بريدك، وبعديه كلمة السر الجديدة، ودوس الزرار.",
             "Enter the code from your email, then your new password, and press the button."]
          : ["افتح بريدك وانسخ الكود، والزقه في أول خانة — هيتوزّع لوحده على الستة. ومفيش حاجة تانية بعد كده.",
             "Open your email, copy the code, and paste it into the first box — it fills all six by itself. Nothing else after that."]
      : mode === "otp"
        ? ["اكتب بريدك ودوس «ابعتلي الكود». هيوصلك كود من ٦ أرقام تكتبه وتدخل — ولو أول مرة، الحساب بيتعمل في نفس الخطوة.",
           "Enter your email and press Send me the code. A 6-digit code arrives; enter it and you're in — and if it's your first time, the account is created in the same step."]
        : mode === "login"
          ? ["اكتب بريدك وكلمة السر اللي عملتها بنفسك. ولو ما عملتش واحدة، ارجع لـ«الدخول بكود».",
             "Enter your email and the password you set yourself. If you never set one, go back to code sign-in."]
          : mode === "signup"
            ? ["املا الأربعة، ودوس الزرار — هيوصلك كود تأكيد مرة واحدة بس. الكود بيروح على البريد اللي كتبته.",
               "Fill in all four and press the button — a one-time confirmation code will reach the email you entered."]
            : ["اكتب بريدك ودوس الزرار، وهيوصلك كود تعمل بيه كلمة سر جديدة.",
               "Enter your email and press the button; a code will arrive that lets you set a new password."];

  const field = "rounded-xl bg-rachat-card px-4 py-3.5 text-base outline-none ring-1 ring-rachat-maroon/50 focus:ring-rachat-red";
  const link = "text-sm font-bold text-rachat-coral";

  return (
    <div className="relative flex h-full flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,38,33,0.75),transparent_60%)] px-6 pb-8 pt-16">
      <div className="absolute end-4 top-4"><LangSwitch /></div>
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="rounded-2xl p-1 shadow-[0_0_40px_rgba(225,82,62,0.35)]"><HorusMark size={84} /></div>
        <h1 className="text-3xl font-extrabold">{t("رع شات", "Raa Chat")}</h1>
        <div className="flex gap-2 text-[11px] text-rachat-gold"><span>{t("رسائل", "Messages")}</span><span>·</span><span>{t("غرف صوتية", "Voice rooms")}</span><span>·</span><span>{t("محفظة", "Wallet")}</span></div>
        <h2 className="text-lg font-extrabold text-rachat-papyrus">{title}</h2>
        <p className="text-center text-sm text-neutral-400">{sub}</p>
      </div>

      {/* إرشاد الخطوة الحالية — بيتغيّر مع كل خطوة ومود */}
      <p role="status" className="mb-3.5 rounded-xl border border-rachat-gold/25 bg-rachat-card px-3.5 py-2.5 text-[12px] leading-5 text-rachat-sand">
        {t(hint[0], hint[1])}
      </p>

      {step === "form" ? (
        <div className="flex flex-1 flex-col gap-3.5">
          {mode === "otp" && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-rachat-card p-1">
              {(["phone", "email"] as Method[]).map((m) => (
                <button
                  key={m}
                  disabled={!channels[m]}
                  aria-disabled={!channels[m]}
                  onClick={() => { setMethod(m); setValue(""); setError(""); }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold ${method === m ? "bg-rachat-red text-white" : "text-neutral-400"} ${!channels[m] ? "opacity-40" : ""}`}
                >
                  {m === "phone" ? <Phone size={16} /> : <Mail size={16} />}
                  {m === "phone" ? t("الهاتف", "Phone") : t("البريد الإلكتروني", "Email")}
                </button>
              ))}
            </div>
          )}
          {mode === "otp" && !channels.phone && (
            <p role="status" className="rounded-xl bg-rachat-card px-3 py-2 text-[11.5px] leading-5 text-rachat-gold">
              {t("الدخول بالرقم موقوف مؤقتًا — استخدم البريد الإلكتروني.", "Signing in with a phone number is temporarily unavailable — please use email.")}
            </p>
          )}
          {/*
            🔴 لازم يعرف **قبل** ما يستنى: الكود بيروح على الإيميل مش رسالة نصية.
            ومن غير السطر ده المستخدم يقعد يبصّ على رسائله مستنيًا SMS مش جايّة.
            والصياغة شرطية («لو الرقم مربوط») عن قصد — الرد من السيرفر واحد سواء
            الرقم مربوط بحساب ولا لأ، عشان مايبقاش وسيلة لمعرفة الأرقام المسجَّلة.
          */}
          {mode === "otp" && method === "phone" && channels.phone && (
            <p role="status" className="rounded-xl bg-rachat-card px-3 py-2 text-[11.5px] leading-5 text-rachat-gold">
              {t("الكود بيوصل على البريد الإلكتروني المربوط بالرقم — مش رسالة نصية. ولو الرقم مش مربوط بحساب، مش هيوصل كود.",
                 "The code goes to the email linked to this number — not an SMS. If the number isn't linked to an account, no code will arrive.")}
            </p>
          )}

          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("اسمك كما تحبّ أن يظهر", "Your name as you'd like it shown")}
              aria-label={t("الاسم", "Name")}
              className={field}
            />
          )}

          {/* رع شات ١٨+: تاريخ الميلاد مطلوب لأي حساب جديد */}
          {mode === "signup" && (
            <div>
              <input
                type="date"
                dir="ltr"
                value={birth}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setBirth(e.target.value)}
                aria-label={t("تاريخ الميلاد", "Date of birth")}
                className={`${field} text-left`}
              />
              <p className="px-1 pt-1 text-[11px] leading-4 text-rachat-sand/70">
                {birth && !birthOk
                  ? t("رع شات للبالغين — ١٨ سنة أو أكثر.", "Raa Chat is for adults — 18 or older.")
                  : t("تاريخ الميلاد مطلوب: رع شات للبالغين (١٨ سنة أو أكثر).", "Date of birth required: Raa Chat is for adults (18+).")}
              </p>
            </div>
          )}

          <input
            dir="ltr"
            inputMode={codeChannel === "phone" ? "tel" : "email"}
            autoComplete={codeChannel === "phone" ? "tel" : "email"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={codeChannel === "phone" ? "01xxxxxxxxx" : "name@example.com"}
            aria-label={codeChannel === "phone" ? t("رقم الهاتف", "Phone number") : t("البريد الإلكتروني", "Email")}
            className={`${field} text-left`}
          />

          {(mode === "login" || mode === "signup") && (
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder={mode === "signup" ? t(`كلمة السر (${num(MIN_PASS)} حروف على الأقل)`, `Password (at least ${MIN_PASS} characters)`) : t("كلمة السر", "Password")}
                aria-label={t("كلمة السر", "Password")}
                onKeyDown={(e) => e.key === "Enter" && formOk && !busy && void submitForm()}
                className={`${field} w-full pe-11`}
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? t("إخفاء كلمة السر", "Hide password") : t("إظهار كلمة السر", "Show password")}
                className="absolute inset-y-0 end-3 flex items-center text-neutral-500"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          )}

          {/*
            «تذكّرني» — بيحدّد مكان تخزين الجلسة (localStorage مقابل sessionStorage).
            مفعّل افتراضيًا لأن ده سلوك التطبيق الحالي؛ وقفله للموبايل المشترك.
          */}
          <label className="flex items-center gap-2.5 px-1 text-sm text-neutral-300">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => { setRememberUi(e.target.checked); setRemember(e.target.checked); }}
              className="h-4 w-4 accent-rachat-red"
            />
            <span>{t("تذكّرني", "Remember me")}</span>
            <span className="text-[11px] text-neutral-500">
              {remember ? t("— تفضل داخلًا على الجهاز ده", "— you stay signed in on this device")
                        : t("— هتخرج أول ما تقفل التطبيق", "— you'll be signed out when the app closes")}
            </span>
          </label>

          <button disabled={!formOk || busy} onClick={() => void submitForm()} className="rounded-xl bg-rachat-red py-3.5 font-extrabold text-white disabled:opacity-40">
            {mode === "login" ? t("دخول", "Sign in") : mode === "signup" ? t("ابعتلي كود التأكيد", "Send me the confirmation code") : t("ابعتلي الكود", "Send me the code")}
          </button>

          {error && <p className="text-center text-sm text-rachat-coral" role="alert">{error}</p>}

          {/*
            🔴 الرد على فشل كلمة السر موحَّد (كلمة سر غلط · حساب مش موجود · حساب
            مالوش كلمة سر) فمستحيل نفرّق — والطريق ده بينجح في التلاتة، فبيبان
            زرارًا واضحًا مش لينكًا رماديًا تحت.
          */}
          {offerCode && (
            <button onClick={() => go("otp")} className="rounded-xl border border-rachat-gold/50 bg-rachat-card py-3 text-sm font-extrabold text-rachat-gold">
              {t("ابعتلي كود على بريدي بدل كلمة السر", "Email me a code instead of a password")}
            </button>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1">
            {mode !== "otp" && <button onClick={() => go("otp")} className={link}>{t("الدخول بكود على البريد", "Sign in with an emailed code")}</button>}
            {mode !== "login" && <button onClick={() => go("login")} className="text-sm text-neutral-400 underline">{t("عندي كلمة سر", "I have a password")}</button>}
            {mode !== "signup" && <button onClick={() => go("signup")} className="text-sm text-neutral-400 underline">{t("حساب جديد بكلمة سر", "New account with a password")}</button>}
            {mode === "login" && <button onClick={() => go("forgot")} className="text-sm text-neutral-400 underline">{t("نسيت كلمة السر؟", "Forgot password?")}</button>}
          </div>

          {!API_ON && (
            <div className="rounded-2xl border border-dashed border-rachat-gold/50 bg-rachat-card p-3.5">
              <div className="mb-1 text-xs font-bold text-rachat-gold">{t("حساب تجريبي للمعاينة", "Demo account for preview")}</div>
              <p className="mb-3 text-[11px] leading-5 text-neutral-500">
                {t("ادخل مباشرة بحساب «كريم الشناوي» ببياناته التجريبية، أو جرِّب الدخول بكود", "Jump straight in with the demo account “Karim El-Shennawy” and its mock data. Or try the one-time code")} <span dir="ltr" className="font-bold text-rachat-papyrus">{MOCK_OTP}</span>.
              </p>
              <button onClick={onDone} className="w-full rounded-xl bg-rachat-gold py-3 text-sm font-extrabold text-rachat-ink">
                {t("ادخل بالحساب التجريبي", "Enter the demo account")}
              </button>
            </div>
          )}

          <p className="mt-auto pt-4 text-center text-[11px] leading-5 text-neutral-500">
            {t("بالمتابعة أنت توافق على ", "By continuing you agree to the ")}<a href={LEGAL.terms} target="_blank" rel="noreferrer" className="underline">{t("الشروط", "Terms")}</a>{t(" و", " and ")}<a href={LEGAL.privacy} target="_blank" rel="noreferrer" className="underline">{t("سياسة الخصوصية", "Privacy Policy")}</a>.
            {!API_ON && " " + t("نسخة تجريبية: لا تُرسَل رسالة فعلًا.", "Demo version: no message is actually sent.")}
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <button onClick={() => { setStep("form"); setError(""); }} className="flex items-center gap-1 self-start text-sm text-neutral-400">
            <Back size={16} /> {t("رجوع", "Back")}
          </button>
          <p className="text-center text-sm text-neutral-300" dir="ltr">{value}</p>
          <div className="flex justify-center gap-2" dir="ltr">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (refs.current[i] = el)}
                value={d}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={1}
                aria-label={t(`خانة ${num(i + 1)}`, `Digit ${i + 1}`)}
                onChange={(e) => setDigit(i, e.target.value)}
                onPaste={(e) => {
                  // لازم نمنع السلوك الافتراضي: المتصفح بياخد أول حرف بس بسبب maxLength
                  const text = e.clipboardData.getData("text");
                  if (/\d/.test(text)) { e.preventDefault(); fillFrom(i, text); }
                }}
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
                className="h-12 w-10 rounded-lg bg-rachat-card text-center text-xl font-extrabold outline-none ring-1 ring-rachat-maroon/50 focus:ring-rachat-red"
              />
            ))}
          </div>

          {/*
            حساب جديد بكود: السيرفر طلب تاريخ الميلاد، و**الكود لسه صالح**.
            والاسم بيتسأل هنا كمان — من غيره السيرفر بيشتقّه من الإيميل
            (`nameFromEmail`) فاسم العرض الظاهر لكل الناس يبقى الجزء قبل الـ@.
          */}
          {needBirth && (
            <div className="flex flex-col gap-2.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("اسمك زي ما تحب يظهر للناس", "Your name as you'd like people to see it")}
                aria-label={t("الاسم", "Name")}
                className={field}
              />
              <div>
                <input
                  type="date"
                  dir="ltr"
                  value={birth}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setBirth(e.target.value)}
                  aria-label={t("تاريخ الميلاد", "Date of birth")}
                  className={`${field} w-full text-left`}
                />
                <p className="px-1 pt-1 text-[11px] leading-4 text-rachat-sand/70">
                  {t("رع شات للبالغين — ١٨ سنة أو أكثر.", "Raa Chat is for adults — 18 or older.")}
                </p>
              </div>
              <button
                disabled={busy || !birthOk || name.trim().length < 2}
                onClick={() => void useCode(digits.join(""))}
                className="w-full rounded-xl bg-rachat-red px-4 py-3 text-sm font-extrabold text-white disabled:opacity-40"
              >
                {t("تأكيد وإنشاء الحساب", "Confirm and create the account")}
              </button>
            </div>
          )}

          {mode === "forgot" && (
            <input
              type="password"
              autoComplete="new-password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder={t(`كلمة السر الجديدة (${num(MIN_PASS)} حروف على الأقل)`, `New password (at least ${MIN_PASS} characters)`)}
              aria-label={t("كلمة السر الجديدة", "New password")}
              className={field}
            />
          )}
          {mode === "forgot" && (
            <button
              disabled={!passOk || !digits.every(Boolean) || busy}
              onClick={() => void useCode(digits.join(""))}
              className="rounded-xl bg-rachat-red py-3.5 font-extrabold text-white disabled:opacity-40"
            >{t("أنشئ كلمة السرّ الجديدة", "Set the new password")}</button>
          )}

          {error && <p className="text-center text-sm text-rachat-coral" role="alert">{error}</p>}
          {!API_ON && (
            <div className="rounded-xl bg-rachat-card p-3 text-center text-xs text-neutral-400">
              {t("كود التجربة:", "Demo code:")} <span className="font-extrabold text-rachat-gold" dir="ltr">{MOCK_OTP}</span>
            </div>
          )}
          <button disabled={seconds > 0 || busy} onClick={() => void sendCode()} className="text-sm font-bold text-rachat-coral disabled:text-neutral-600">
            {seconds > 0 ? t(`إعادة الإرسال بعد ${num(seconds)} ثانية`, `Resend in ${seconds}s`) : t("إعادة إرسال الكود", "Resend code")}
          </button>
        </div>
      )}
    </div>
  );
}
