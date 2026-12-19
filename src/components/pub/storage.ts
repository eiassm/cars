// Small, safe wrappers around localStorage for the visitor's pass, referral, campaign and quiz answer.
const KEYS = { pass: "pcw_pass", ref: "pcw_ref", utm: "pcw_utm", quiz: "pcw_quiz" } as const;

const get = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { window.localStorage.setItem(k, v); window.dispatchEvent(new Event("pcw-storage")); } catch { /* private mode */ } };

export const subscribeStorage = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener("pcw-storage", cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener("pcw-storage", cb); };
};

export const readPass = () => get(KEYS.pass);
export const savePass = (code: string) => set(KEYS.pass, code);
export const readRef = () => get(KEYS.ref);
export const readQuiz = () => get(KEYS.quiz);
export const saveQuiz = (v: string) => set(KEYS.quiz, v);
export type Utm = { source?: string; medium?: string; campaign?: string };
export const readUtm = (): Utm => { try { return JSON.parse(get(KEYS.utm) ?? "{}") as Utm; } catch { return {}; } };

/** Called once per page view: keeps the latest referral code and the first campaign that brought this visitor. */
export function captureAttribution(search: string) {
  const q = new URLSearchParams(search);
  const ref = (q.get("ref") ?? "").toUpperCase();
  if (/^[2-9A-HJ-NP-Z]{8}$/.test(ref) && ref !== readPass()) set(KEYS.ref, ref);
  const utm: Utm = { source: q.get("utm_source") ?? undefined, medium: q.get("utm_medium") ?? undefined, campaign: q.get("utm_campaign") ?? undefined };
  if (utm.source && !get(KEYS.utm)) set(KEYS.utm, JSON.stringify(utm));
}
