import { useState } from "react";
import { Bell } from "lucide-react";
import { useT } from "../i18n";
import { consentAsked } from "../contacts/device";
import { enablePush, usePushState } from "../push/push";
import { pushAsked, setPushAsked } from "./prompt";

/**
 * **طلب الإشعارات مرة واحدة بعد الدخول.**
 *
 * بيظهر بس لما `pushState === "off"` — يعني المتصفح بيدعمها، والسيرفر مفعّلها،
 * والمستخدم **لا** وافق ولا رفض. وأي حالة تانية الكارت مابيظهرش:
 * `on` خلاص شغّالة · `denied` الإذن محروق والكارت مايرجّعهوش · `unavailable`
 * السيرفر مقفّلها · `unsupported` (ومنها **نسخة المتجر**: WebView مافيهاش
 * `PushManager`، فالكارت مابيظهرش هناك وده المطلوب — الإشعارات الأصلية طريقها
 * `native.ts`).
 *
 * 🔴 **و`=== "off"` مش `!== "on"`:** القيمة الأولى من `usePushState()` هي
 * `"unsupported"` والحقيقية بتيجي بعد `await` — فالمقارنة بالنفي كانت هتفرقع
 * الكارت لجزء من الثانية في وجه كل مستخدم، بما فيهم اللي مفعّلها أصلًا.
 *
 * 🔴 **و`consentAsked()` شرط مش تفصيلة:** `ContactsPrompt` طبقة `fixed` على
 * `z-[60]` زي دي بالظبط، فلو الاتنين ظهروا مع بعض يبقى كارت فوق كارت والمستخدم
 * بيدوس على اللي تحت من غير ما يشوفه. فده بيستنى دوره.
 */
export function PushPrompt() {
  const t = useT();
  const [pushState, setPushState] = usePushState();
  const [open, setOpen] = useState(() => !pushAsked());
  const [busy, setBusy] = useState(false);

  if (!open || !consentAsked() || pushState !== "off") return null;

  const close = () => {
    setPushAsked();
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-[380px] rounded-t-2xl bg-rachat-card p-5 text-center sm:rounded-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rachat-gold/20 text-rachat-gold"><Bell size={22} /></div>
        <p className="font-extrabold text-rachat-papyrus">{t("إشعارات المكالمات والرسائل وأنت خارج التطبيق", "Calls & messages when the app is closed")}</p>
        <p className="mt-2 text-xs leading-6 text-neutral-400">{t("يصلك إشعار حتى لو كان التطبيق مغلقًا. على iPhone: أضِف التطبيق إلى الشاشة الرئيسية أولًا", "You get alerts even when the app is closed. On iPhone: add the app to your Home Screen first")}</p>
        <button
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void enablePush().then((s) => { setPushState(s); close(); });
          }}
          className="mt-4 w-full rounded-xl bg-rachat-red py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {t("تفعيل الإشعارات", "Turn on notifications")}
        </button>
        <button onClick={close} className="mt-2 w-full py-2 text-xs text-neutral-500">{t("ليس الآن", "Not now")}</button>
      </div>
    </div>
  );
}
