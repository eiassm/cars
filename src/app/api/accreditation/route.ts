import { clean, normalizePhone, store } from "@/lib/store";

const ROLES = new Set(["press", "creator", "photo"]);

export async function POST(request: Request) {
  const db = store();
  if (!db) return Response.json({ ok: false, reason: "closed" }, { status: 503 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  if (clean(b.website, 50)) return Response.json({ ok: false }, { status: 400 });
  const name = clean(b.name, 80), outlet = clean(b.outlet, 120), phone = normalizePhone(String(b.phone ?? ""));
  const role = ROLES.has(String(b.role)) ? String(b.role) : "";
  if (name.length < 3 || outlet.length < 2 || !phone || !role) return Response.json({ ok: false }, { status: 400 });
  const ok = await db.accredit({ name, outlet, role, phone, email: clean(b.email, 120) || null, links: clean(b.links, 500) || null, lang: b.lang === "en" ? "en" : "ar" });
  return Response.json({ ok }, { status: ok ? 200 : 500 });
}
