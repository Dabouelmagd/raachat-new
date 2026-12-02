import { API_ON, api } from "../api/client";
import { capPlugin } from "../mobile/capPlugin";

export interface DeviceContact { name: string; phone: string }
export interface Friend { id: string; name: string; color?: string; contactPhone: string }
export interface MatchResult { onApp: Friend[]; notOnApp: string[] }

const KEY = "rachat-contacts-consent";
export const consentGiven = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const consentAsked = () => { try { return localStorage.getItem(KEY) !== null; } catch { return true; } };
export const setConsent = (v: boolean) => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* تجاهل */ } };

/** تذكير لطيف لمن أجّل المزامنة — يختفي نهائيًا لو قفله بنفسه */
const BKEY = "rachat-contacts-banner";
export const bannerHidden = () => { try { return localStorage.getItem(BKEY) === "off"; } catch { return true; } };
export const hideBanner = () => { try { localStorage.setItem(BKEY, "off"); } catch { /* تجاهل */ } };
/** يستحق التذكير: سبق سؤاله ورفض، ولسه ما قفلش التذكير */
export const shouldRemind = () => consentAsked() && !consentGiven() && !bannerHidden();

type CapContacts = { requestPermissions(): Promise<{ contacts: string }>; getContacts(o: unknown): Promise<{ contacts: { name?: { display?: string }; phones?: { number?: string }[] }[] }> };
// 🔴 عبر `capPlugin` مش من `Capacitor.Plugins.Contacts` مباشرةً — الأخيرة بترجّع
// `undefined` **دايمًا** في الـAPK لأن وكيل الـJS بيتخلق بـ`registerPlugin` بس.
// ده كان سبب «جهازك مش بيسمح بقراءة جهات الاتصال» على جهاز الإضافة متركّبة فيه.
const contactsPlugin = (): CapContacts | undefined => capPlugin<CapContacts>("Contacts");

/** هل الجهاز يقدر يقرا جهات الاتصال (تطبيق موبايل أو متصفح أندرويد بيدعم Contact Picker). */
export const canReadContacts = () => !!contactsPlugin() || (typeof navigator !== "undefined" && "contacts" in navigator && "ContactsManager" in window);

/** أرقام تجريبية للديمو (بدون باك إند) */
const DEMO: DeviceContact[] = [
  { name: "ماما", phone: "01000000001" }, { name: "أحمد زميل الشغل", phone: "01000000002" },
  { name: "سلمى", phone: "01000000003" }, { name: "عمرو الجيم", phone: "01000000004" }, { name: "د. هبة", phone: "01000000005" },
];

export async function readDeviceContacts(): Promise<DeviceContact[]> {
  const cap = contactsPlugin();
  if (cap) {
    const p = await cap.requestPermissions();
    if (p.contacts !== "granted") throw new Error("denied");
    const r = await cap.getContacts({ projection: { name: true, phones: true } });
    return r.contacts.flatMap((c) => (c.phones ?? []).map((ph) => ({ name: c.name?.display ?? ph.number ?? "", phone: ph.number ?? "" }))).filter((c) => c.phone);
  }
  const nav = navigator as unknown as { contacts?: { select(p: string[], o: { multiple: boolean }): Promise<{ name?: string[]; tel?: string[] }[]> } };
  if (nav.contacts) {
    const r = await nav.contacts.select(["name", "tel"], { multiple: true });
    return r.flatMap((c) => (c.tel ?? []).map((t) => ({ name: c.name?.[0] ?? t, phone: t })));
  }
  if (!API_ON) return DEMO;
  throw new Error("unsupported");
}

const clean = (p: string) => p.replace(/[\s\-().]/g, "");

/**
 * 🔴 هل المطابقة ممكن تلاقي حد أصلًا؟ القرار من السيرفر مش مكتوب هنا — المطابقة
 * على الرقم **المتحقَّق بـSMS**، والتحقق بـSMS موقوف، فالنتيجة فاضية دايمًا.
 * بنسأل قبل ما نعرض زرار المزامنة عشان ما نوعدش بحاجة مستحيلة. وأول ما يبقى فيه
 * مزوّد SMS وحساب متحقِّق، الزرار يرجع **بلا نشر واجهة** (نمط `topupReady`).
 */
export async function matchReady(): Promise<boolean> {
  if (!API_ON) return true; // بناء الديمو بيطابق محليًا
  try {
    return (await api<{ ready: boolean }>("/contacts/ready")).ready;
  } catch {
    // الرد ما جاش (سيرفر قديم أو شبكة) — منقفلش ميزة على شك
    return true;
  }
}

/** مطابقة مع المسجّلين. السيرفر مش بيخزّن الأرقام. */
export async function matchContacts(list: DeviceContact[]): Promise<MatchResult & { byPhone: Map<string, string> }> {
  const byPhone = new Map(list.map((c) => [clean(c.phone), c.name]));
  const phones = [...byPhone.keys()];
  if (!API_ON) {
    const onApp = phones.filter((p) => /[1-3]$/.test(p)).map((p, i) => ({ id: "demo-" + i, name: byPhone.get(p)!, contactPhone: p }));
    return { onApp, notOnApp: phones.filter((p) => !/[1-3]$/.test(p)), byPhone };
  }
  const out: MatchResult = { onApp: [], notOnApp: [] };
  for (let i = 0; i < phones.length; i += 1000) {
    const r = await api<MatchResult>("/contacts/match", { method: "POST", body: { phones: phones.slice(i, i + 1000) } });
    out.onApp.push(...r.onApp); out.notOnApp.push(...r.notOnApp);
  }
  return { ...out, byPhone };
}
