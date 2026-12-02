import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, MessageSquareShare, Share2, UserPlus, ShieldCheck } from "lucide-react";
import { Header } from "../components/Header";
import { useT } from "../i18n";
import { API_ON } from "../api/client";
import { LEGAL, inviteUrl } from "../legal";
import { useAppActions } from "../store/AppContext";
import { canReadContacts, consentGiven, matchContacts, matchReady, readDeviceContacts, setConsent, type Friend } from "../contacts/device";
import { contactsErrorKind } from "../contacts/errorKind";

export default function FriendsScreen() {
  const t = useT();
  const nav = useNavigate();
  const { createDm } = useAppActions();
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  // 🔴 نصّ الخطأ الخام لما السبب مش معروف — مش تجميلًا، ده وسيلة التشخيص الوحيدة
  // من صورة شاشة. التفاصيل في `catch` تحت.
  const [detail, setDetail] = useState("");
  const [onApp, setOnApp] = useState<Friend[]>([]);
  const [notOn, setNotOn] = useState<{ phone: string; name: string }[]>([]);
  const [q, setQ] = useState("");
  /**
   * 🔴 `null` = الرد لسه ما جاش. والعرض بيحكم بـ`ready === false` مش `!ready` —
   * نفس درس `topupReady`: مانكتبش «غير متاحة» على حاجة ممكن تكون شغّالة.
   */
  const [ready, setReady] = useState<boolean | null>(null);

  const sync = async () => {
    setState("loading"); setErr(""); setDetail("");
    try {
      const list = await readDeviceContacts();
      const r = await matchContacts(list);
      setOnApp(r.onApp.map((f) => ({ ...f, name: r.byPhone.get(f.contactPhone) ?? f.name })));
      setNotOn(r.notOnApp.map((p) => ({ phone: p, name: r.byPhone.get(p) ?? p })));
      setState("done");
    } catch (e) {
      // 🔴 سببان معروفان وثالث مجهول — ومنعرضش سببًا ما فحصناهوش.
      //
      // الرسالة القديمة كانت `else` بتاعة **كل** الأعطال وبتقول «جهازك أو متصفحك
      // لا يسمح بقراءة جهات الاتصال». وده كلام بيلوم جهاز المستخدم على عطل عندنا:
      // في ٢ ديسمبر ٢٠٢٦ طلّعتها على جهاز الإضافة متركّبة فيه فعلًا — السبب الحقيقي
      // كان رفض Capacitor لنداء الصلاحية («Missing … WRITE_CONTACTS in
      // AndroidManifest.xml»)، وأنا قريت الرسالة كأنها تشخيص فقلت لداليا إنها في
      // المتصفح. ساعة شغل على تشخيص غلط، ومصدره الرسالة دي.
      //
      // القاعدة: `denied` و`unsupported` بنرميهم إحنا فنعرف معناهم، وأي حاجة تانية
      // سببها مجهول — فبنقول «تعذّرت» ونعرض **النصّ الخام** جنبها. صورة شاشة واحدة
      // تبقى تشخيصًا كاملًا بدل تخمين.
      const m = (e as Error)?.message ?? "";
      const kind = contactsErrorKind(m);
      if (kind === "denied") {
        setErr(t("لا توجد صلاحية لجهات الاتصال. فعِّلها من إعدادات الجهاز.", "Contacts permission denied. Enable it in device settings."));
      } else if (kind === "unsupported") {
        setErr(t("هذا الجهاز أو المتصفح لا يدعم قراءة جهات الاتصال. افتح التطبيق على هاتفك، أو ادعُ أصدقاءك بالرابط.", "This device or browser can't read contacts. Use the mobile app, or invite friends with the link."));
      } else {
        setErr(t("تعذّرت قراءة جهات الاتصال.", "Couldn't read contacts."));
        setDetail(m);
      }
      setState("error");
    }
  };
  // المزامنة مابتشتغلش قبل ما نتأكد إنها ممكن تلاقي حد — وإلا بتطلّع «مفيش حد من
  // جهات اتصالك على التطبيق» وهي جملة بتوحي إن المطابقة اشتغلت ومفيش نتيجة.
  useEffect(() => {
    void (async () => {
      const r = await matchReady();
      setReady(r);
      if (r && consentGiven()) await sync();
    })();
    /* eslint-disable-next-line */
  }, []);

  // 🔴 الرابط بيتبعت لناس برّه التطبيق، فلو مفيش أصل عام بنبعت الدعوة **بلا
  // رابط** بدل ما نبعت `https://localhost` اللي مستحيل يفتح عند حد.
  const url = inviteUrl();
  const msg = url
    ? t(`جرّب رع شات! دردشة ومكالمات وغرف صوتية بهوية مصرية: ${url}`, `Try Raa Chat! Chat, calls and voice rooms: ${url}`)
    : t("جرِّب رع شات! دردشة ومكالمات وغرف صوتية بهوية مصرية.", "Try Raa Chat! Chat, calls and voice rooms.");
  const share = async (phone?: string) => {
    if (!phone && navigator.share) { try { await navigator.share(url ? { text: msg, url } : { text: msg }); return; } catch { return; } }
    if (phone) location.href = `sms:${phone}?&body=${encodeURIComponent(msg)}`;
    else location.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };
  const wa = (phone: string) => window.open(`https://wa.me/${phone.replace(/^\+/, "").replace(/^0/, "20")}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  const chat = async (f: Friend) => { const id = await createDm(f.id); nav(API_ON ? `/chat/${id}` : "/"); };
  const match = (n: string) => !q || n.includes(q);

  return (
    <div className="flex h-full flex-col bg-rachat-black">
      <Header title={t("الأصدقاء", "Friends")} />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {/*
          🔴 المطابقة محتاجة رقم متحقَّق بـSMS، والتحقق بـSMS موقوف — فالنتيجة
          فاضية دايمًا. بنقول الحقيقة ونوجّه للدعوة بالرابط بدل زرار بيشتغل
          ويطلّع «مفيش حد» وكأن المطابقة اشتغلت.
        */}
        {ready === false && (
          <div className="mt-2 rounded-2xl bg-rachat-card p-4">
            <div className="mb-2 flex items-center gap-2 text-rachat-gold"><ShieldCheck size={18} /><b className="text-sm">{t("مطابقة جهات الاتصال غير متاحة حاليًا", "Contact matching isn't available yet")}</b></div>
            <p className="text-xs leading-6 text-neutral-400">{t(
              "تعتمد المطابقة على رقم هاتف مُتحقَّق منه برسالة نصية، والتحقق بالرسائل النصية غير مفعَّل حتى الآن — لذلك لن تظهر نتائج. ادعُ أصدقاءك بالرابط إلى أن يصبح التحقق متاحًا.",
              "Matching relies on a phone number verified by SMS, and SMS verification isn't enabled yet — so it would return no results. Invite your friends with a link until verification is available.",
            )}</p>
          </div>
        )}
        {ready !== false && state === "idle" && !consentGiven() && (
          <div className="mt-2 rounded-2xl bg-rachat-card p-4">
            <div className="mb-2 flex items-center gap-2 text-rachat-gold"><ShieldCheck size={18} /><b className="text-sm">{t("اعرف مَن من أصدقائك على رع شات", "Find friends on Raa Chat")}</b></div>
            <p className="text-xs leading-6 text-neutral-400">{t("سنقرأ الأسماء والأرقام المحفوظة على هاتفك ونطابقها مع المسجّلين لنُظهر لك مَن لديه التطبيق ومَن لا. وتُرسَل الأرقام مرة واحدة للمطابقة فقط ولا نخزّنها على الخادم، ويمكنك إيقاف ذلك في أي وقت.",
              "We read the names and numbers on your phone and match them against registered users to show who has the app. Numbers are sent once for matching and are not stored on our servers. You can stop this any time.")} <a className="text-rachat-gold underline" href={LEGAL.privacy} target="_blank" rel="noreferrer">{t("سياسة الخصوصية", "Privacy policy")}</a></p>
            <button onClick={() => { setConsent(true); void sync(); }} className="mt-3 w-full rounded-xl bg-rachat-red py-2.5 text-sm font-bold text-white">{t("موافقة ومزامنة جهات الاتصال", "Allow and sync contacts")}</button>
            <button onClick={() => share()} className="mt-2 w-full rounded-xl bg-rachat-black py-2.5 text-xs text-neutral-300">{t("لا، سأدعو أصدقائي بالرابط", "No thanks, invite with a link")}</button>
          </div>
        )}
        {state === "loading" && <p className="mt-8 text-center text-xs text-neutral-500">{t("جارٍ مطابقة جهات الاتصال…", "Matching contacts…")}</p>}
        {state === "error" && (
          <div className="mt-4 rounded-xl bg-rachat-card p-3">
            <p className="text-xs leading-6 text-rachat-coral">{err}</p>
            {detail && (
              <p dir="ltr" className="mt-2 select-all break-words rounded-lg bg-rachat-black px-2 py-1.5 text-[10px] leading-5 text-neutral-500">{detail}</p>
            )}
            <button onClick={() => void sync()} className="mt-2.5 rounded-lg bg-rachat-black px-3 py-1.5 text-[11px] text-neutral-300">{t("حاول مرة أخرى", "Try again")}</button>
          </div>
        )}
        {state === "done" && (
          <>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("بحث في جهات الاتصال", "Search contacts")} className="mb-3 mt-2 w-full rounded-xl bg-rachat-card px-3.5 py-2.5 text-xs text-rachat-papyrus outline-none" />
            <p className="mb-2 text-[11px] font-bold text-neutral-500">{t(`على رع شات (${onApp.length})`, `On Raa Chat (${onApp.length})`)}</p>
            <div className="space-y-2">
              {onApp.filter((f) => match(f.name)).map((f) => (
                <div key={f.id} className="flex items-center gap-3 rounded-xl bg-rachat-card px-3.5 py-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rachat-gold/20 font-bold text-rachat-gold">{f.name.slice(0, 1)}</div>
                  <span className="flex-1 truncate text-sm text-rachat-papyrus">{f.name}</span>
                  <button onClick={() => chat(f)} className="flex items-center gap-1 rounded-lg bg-rachat-red px-3 py-1.5 text-[11px] font-bold text-white"><MessageCircle size={13} />{t("دردشة", "Chat")}</button>
                </div>
              ))}
              {!onApp.length && <p className="rounded-xl bg-rachat-card p-3 text-xs text-neutral-500">{t("لا أحد من جهات اتصالك على التطبيق بعد. ادعُهم من الأسفل 👇", "None of your contacts are on the app yet. Invite them below 👇")}</p>}
            </div>
            <p className="mb-2 mt-5 text-[11px] font-bold text-neutral-500">{t(`الدعوة للانضمام (${notOn.length})`, `Invite (${notOn.length})`)}</p>
            <div className="space-y-2">
              {notOn.filter((f) => match(f.name)).slice(0, 200).map((f) => (
                <div key={f.phone} className="flex items-center gap-2 rounded-xl bg-rachat-card px-3.5 py-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-700 text-sm font-bold text-neutral-300">{f.name.slice(0, 1)}</div>
                  <span className="min-w-0 flex-1 truncate text-sm text-rachat-papyrus">{f.name}</span>
                  <button aria-label="SMS" onClick={() => share(f.phone)} className="p-1.5 text-rachat-coral"><MessageSquareShare size={16} /></button>
                  <button onClick={() => wa(f.phone)} className="rounded-lg bg-rachat-black px-2.5 py-1.5 text-[11px] font-bold text-rachat-gold">{t("واتساب", "WhatsApp")}</button>
                </div>
              ))}
            </div>
          </>
        )}
        <button onClick={() => share()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-rachat-gold/40 py-3 text-sm font-bold text-rachat-gold"><Share2 size={16} />{t("شارِك رابط الدعوة", "Share invite link")}</button>
        {consentGiven() && <button onClick={() => { setConsent(false); setState("idle"); setOnApp([]); setNotOn([]); }} className="mt-3 w-full text-center text-[11px] text-neutral-500 underline">{t("إيقاف مزامنة جهات الاتصال", "Stop contact sync")}</button>}
        {!canReadContacts() && API_ON && <p className="mt-3 flex items-center gap-1 text-[10.5px] text-neutral-600"><UserPlus size={12} />{t("قراءة جهات الاتصال متاحة في تطبيق الهاتف.", "Contact sync is available in the mobile app.")}</p>}
      </div>
    </div>
  );
}
