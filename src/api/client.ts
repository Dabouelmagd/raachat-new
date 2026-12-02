import { useSyncExternalStore } from "react";

/**
 * وضع الباك إند الحقيقي: ضبطي VITE_API_URL (مثلاً http://localhost:4000).
 * لو مش مضبوط التطبيق بيشتغل في وضع الديمو ببيانات وهمية (زي الآن).
 */
export const API_URL: string = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/$/, "");
export const API_ON = API_URL !== "";

export interface SessionData { access: string; refresh: string; meId: string }
const KEY = "rachat-session";
/**
 * «تذكّرني» — بيحدّد **مكان** تخزين الجلسة، مش هل بتتخزّن ولا لأ:
 * - مفعّل (الافتراضي) → `localStorage`: الجلسة بتفضل بعد ما التطبيق يتقفل.
 * - مقفول → `sessionStorage`: بتتمسح أول ما التبويب/التطبيق يتقفل — للموبايل المشترك.
 *
 * 🔴 قبل كده كانت الجلسة بتتحفظ في `localStorage` **دايمًا وبلا خيار**، يعني أي حد
 * يدخل من موبايل حد تاني بيفضل داخلًا عليه للأبد. والمفتاح ده (التفضيل نفسه) بيفضل
 * في `localStorage` عشان الخانة تفتكر حالتها — وهو مش بيانات حسّاسة.
 */
const REMEMBER_KEY = "rachat-remember";

let remember = true;
try { remember = localStorage.getItem(REMEMBER_KEY) !== "0"; } catch { /* التخزين غير متاح */ }

let session: SessionData | null = null;
try {
  // بنقرا من الاتنين: اللي اختار «متفكرنيش» جلسته في sessionStorage
  const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
  if (raw) session = JSON.parse(raw);
} catch {
  /* التخزين غير متاح */
}
const subs = new Set<() => void>();

export const getSession = () => session;
export const getRemember = () => remember;
/**
 * بيغيّر التفضيل **وبينقل الجلسة الحالية للمخزن الصح فورًا**.
 * 🔴 من غير النقل ده، اللي يقفل «تذكّرني» بعد ما يدخل تفضل جلسته متخزّنة في
 * `localStorage` — يعني الخانة بتقول حاجة والتطبيق بيعمل عكسها في سكوت.
 */
export function setRemember(on: boolean) {
  remember = on;
  try { localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"); } catch { /* تجاهل */ }
  if (session) setSession(session);
}

export function setSession(s: SessionData | null) {
  session = s;
  try {
    // بنفضّي الاتنين الأول عشان مايبقاش فيه نسختين لو التفضيل اتغيّر
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    if (s) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
  } catch {
    /* تجاهل */
  }
  subs.forEach((f) => f());
}
export function useSession(): SessionData | null {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => session, () => session);
}

/* وضع الصيانة: أي رد 503 بكود maintenance بيفعّل شاشة الصيانة */
let maintenance = "";
const mSubs = new Set<() => void>();
export const useMaintenance = () => useSyncExternalStore((f) => { mSubs.add(f); return () => mSubs.delete(f); }, () => maintenance);
export function clearMaintenance() { maintenance = ""; mSubs.forEach((f) => f()); }

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  if (!session) return false;
  refreshing ??= (async () => {
    try {
      const r = await fetch(`${API_URL}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: session!.refresh }) });
      if (!r.ok) return false;
      const j = (await r.json()) as { accessToken: string; refreshToken: string };
      setSession({ ...session!, access: j.accessToken, refresh: j.refreshToken });
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; form?: FormData; auth?: boolean } = {}): Promise<T> {
  const go = () =>
    fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body || opts.form ? "POST" : "GET"),
      headers: {
        ...(opts.body ? { "Content-Type": "application/json" } : {}),
        ...(opts.auth !== false && session ? { Authorization: `Bearer ${session.access}` } : {}),
      },
      body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined),
    });
  let r = await go();
  if (r.status === 401 && opts.auth !== false && (await refresh())) r = await go();
  if (r.status === 401 && opts.auth !== false) setSession(null); // الجلسة انتهت → شاشة الدخول
  if (!r.ok) {
    let j: { code?: string; message?: string } = {};
    try { j = await r.json(); } catch { /* مفيش جسم */ }
    if (r.status === 503 && j.code === "maintenance") { maintenance = j.message ?? "التطبيق في صيانة"; mSubs.forEach((f) => f()); }
    throw new ApiError(r.status, j.code ?? "error", j.message ?? `HTTP ${r.status}`);
  }
  if (r.status === 204) return undefined as T;
  return (await r.json()) as T;
}

export const toAbs = (u: string) => (u.startsWith("/uploads/") ? API_URL + u : u);

/** يرفع Blob/File ويرجّع رابط نسبي صالح للإرسال في attachment.url / photoUrl */
export async function uploadBlob(blob: Blob, name: string): Promise<{ name: string; size: number; mime: string; url: string }> {
  const fd = new FormData();
  fd.append("file", blob, name);
  return api("/uploads", { form: fd });
}

/** data: أو blob: URL → يرفعه ويرجّع الرابط؛ أي رابط تاني بيرجع زي ما هو */
export async function ensureUploaded(url: string | undefined, name: string): Promise<string | undefined> {
  if (!url) return url;
  if (!url.startsWith("data:") && !url.startsWith("blob:")) return url.startsWith(API_URL + "/uploads/") ? url.slice(API_URL.length) : url;
  const blob = await (await fetch(url)).blob();
  return (await uploadBlob(blob, name)).url;
}

export async function requestOtp(channel: "phone" | "email", target: string) {
  await api("/auth/otp/request", { body: { channel, target }, auth: false });
}
/**
 * `birthDate` و`name` بيتبعتوا **بس** لو الكود ده هيعمل حساب جديد (التطبيق ١٨+).
 * والاسم اختياري حتى وقتها — من غيره السيرفر بيشتقّه من الإيميل.
 */
export async function verifyOtp(channel: "phone" | "email", target: string, code: string, birthDate?: string, name?: string) {
  const j = await api<{ accessToken: string; refreshToken: string; user: { id: string } }>("/auth/otp/verify", { body: { channel, target, code, ...(birthDate ? { birthDate } : {}), ...(name ? { name } : {}) }, auth: false });
  setSession({ access: j.accessToken, refresh: j.refreshToken, meId: j.user.id });
  return j.user;
}
type AuthOut = { accessToken: string; refreshToken: string; user: { id: string } };
const keep = (j: AuthOut) => {
  setSession({ access: j.accessToken, refresh: j.refreshToken, meId: j.user.id });
  return j.user;
};

/** حساب جديد: الكود بيتأكد **مرة واحدة** هنا، وبعدها الدخول بكلمة السر. */
export async function registerWithPassword(target: string, code: string, name: string, password: string, birthDate: string) {
  return keep(await api<AuthOut>("/auth/register", { body: { target, code, name, password, birthDate }, auth: false }));
}
/** دخول بالإيميل وكلمة السر — من غير أي كود. */
export async function loginWithPassword(target: string, password: string) {
  return keep(await api<AuthOut>("/auth/login", { body: { target, password }, auth: false }));
}
/** نسيت كلمة السر: الكود بيتطلب من requestOtp على نفس الإيميل. */
export async function resetPassword(target: string, code: string, password: string) {
  return keep(await api<AuthOut>("/auth/password/reset", { body: { target, code, password }, auth: false }));
}
/** تعيين/تغيير كلمة السر من جوه الحساب. */
export async function setMyPassword(password: string, current?: string) {
  await api("/me/password", { body: { password, current } });
}

/**
 * ربط رقم موبايل بالحساب — **اسم بديل للدخول** (الكود بيروح لإيميل الحساب).
 * الرقم مابيتأكّدش بـSMS، فمابيدخلش مطابقة جهات الاتصال ولا البحث.
 * محمي بكود على إيميل الحساب: إضافة اسم دخول إجراء حسّاس، فجلسة لوحدها مش كفاية.
 */
export async function linkMyPhone(phone: string, code: string) {
  await api("/me/phone", { body: { phone, code } });
}
export async function unlinkMyPhone() {
  await api("/me/phone", { method: "DELETE" });
}
/** إضافة إيميل لحساب مالوش إيميل — الكود بيروح على الإيميل الجديد نفسه. */
export async function addMyEmail(email: string, code: string) {
  await api("/me/email", { body: { email, code } });
}

/** تثبيت/فك تثبيت محادثة */
export async function setPinned(threadId: string, pinned: boolean) {
  await api(`/threads/${threadId}/pin`, { method: pinned ? "PUT" : "DELETE" });
}

/** استطلاع جديد — السيرفر بيرجّع الرسالة كاملة بالاستطلاع جوّاها */
export const createPollApi = (threadId: string, question: string, options: string[], multi: boolean, hideVoters: boolean) =>
  api(`/threads/${threadId}/polls`, { body: { question, options, multi, hideVoters } });
export const votePollApi = (messageId: string, optionIds: string[]) =>
  api(`/messages/${messageId}/poll/vote`, { body: { optionIds } });
export const closePollApi = (messageId: string) => api(`/messages/${messageId}/poll/close`, { method: "POST" });

/** القنوات */
export const createChannelApi = (name: string, about?: string) => api("/threads", { body: { type: "channel", name, about } });
export const listChannelsApi = () => api("/channels");
export const subscribeChannelApi = (id: string) => api(`/threads/${id}/subscribe`, { method: "POST" });
export const unsubscribeChannelApi = (id: string) => api(`/threads/${id}/subscribe`, { method: "DELETE" });

export async function logoutApi() {
  try { await api("/auth/logout", { method: "POST" }); } catch { /* تجاهل */ }
  setSession(null);
}
