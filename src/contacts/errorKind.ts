/**
 * **تصنيف خطأ قراءة جهات الاتصال — دالة خالصة بلا أي `import`.**
 *
 * 🔴 ليه ملف لوحده (٢ ديسمبر ٢٠٢٦): `FriendsScreen` كان بيحوّل **أي** خطأ غير
 * `"denied"` لرسالة واحدة بتقول «جهازك أو متصفحك لا يسمح بقراءة جهات الاتصال» —
 * يعني بيلوم جهاز المستخدم على عطل عندنا. والسبب الحقيقي في أول تجربة على جهاز
 * حقيقي كان رفض Capacitor لنداء الصلاحية:
 *
 *   «Missing the following permissions in AndroidManifest.xml: WRITE_CONTACTS»
 *
 * وأنا قريت الرسالة كأنها تشخيص فقلت لداليا إنها فاتحة المتصفح مش التطبيق. التشخيص
 * الغلط ده مصدره الرسالة، والرسالة مصدرها `else` واحد بيلمّ كل الأسباب.
 *
 * فالتصنيف بقى صريح: `denied` و`unsupported` بنرميهم **إحنا** فنعرف معناهم، وأي
 * نصّ تاني سببه **مجهول** — وبيتعرض خام جنب الرسالة بدل ما نخمّن.
 *
 * وبلا `import` عن قصد (نفس نمط `admin/src/fileUrl.js` و`draft.js`) عشان تتجرّب
 * لوحدها من غير بيئة Vite.
 */
export type ContactsErrorKind = "denied" | "unsupported" | "unknown";

export function contactsErrorKind(message: unknown): ContactsErrorKind {
  const m = typeof message === "string" ? message : "";
  if (m === "denied") return "denied";
  if (m === "unsupported") return "unsupported";
  return "unknown";
}
