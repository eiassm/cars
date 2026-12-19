import { clean, CODE_RE, normalizePhone, store, type Registration } from "@/lib/store";

const INTERESTS = new Set(["ev", "phev", "charging", "finance", "visiting"]);
const DAYS = new Set(["any", "0", "1", "2", "3"]);
const BUYING = new Set(["6m", "12m", "not"]);
const QUIZ = new Set(["ev", "phev", "either"]);

export async function POST(request: Request) {
  const db = store();
  if (!db) return Response.json({ ok: false, reason: "closed" }, { status: 503 });

  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return Response.json({ ok: false, reason: "invalid" }, { status: 400 }); }

  // Bots: a hidden field humans never fill, and a minimum time on the form.
  if (clean(b.website, 50) || Number(b.elapsed) < 2500) return Response.json({ ok: false, reason: "invalid" }, { status: 400 });

  const name = clean(b.name, 80);
  const phone = normalizePhone(String(b.phone ?? ""));
  const city = clean(b.city, 40);
  const interests = Array.isArray(b.interests) ? [...new Set(b.interests.map(String).filter((i) => INTERESTS.has(i)))] : [];
  const ref = clean(b.ref, 8).toUpperCase();
  const utm = (k: string) => clean((b.utm as Record<string, unknown> | undefined)?.[k], 80) || null;

  if (name.length < 3 || !phone || !city || !interests.length) return Response.json({ ok: false, reason: "invalid" }, { status: 400 });

  const reg: Registration = {
    name,
    phone,
    city,
    visit_day: DAYS.has(String(b.day)) ? String(b.day) : "any",
    interests,
    buying: BUYING.has(String(b.buying)) ? String(b.buying) : "not",
    quiz: QUIZ.has(String(b.quiz)) ? String(b.quiz) : null,
    consent_reminders: b.consentReminders === true,
    consent_exhibitors: b.consentExhibitors === true,
    ref_code: CODE_RE.test(ref) ? ref : null,
    lang: b.lang === "en" ? "en" : "ar",
    utm_source: utm("source"),
    utm_medium: utm("medium"),
    utm_campaign: utm("campaign"),
  };

  const result = await db.create(reg);
  if (!result.ok) return Response.json(result, { status: result.reason === "exists" ? 409 : 500 });
  return Response.json(result);
}
