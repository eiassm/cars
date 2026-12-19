import { store } from "@/lib/store";
import { pinOk } from "@/lib/staff";

/** Organiser dashboard numbers (no personal data), behind the staff PIN. */
export async function POST(request: Request) {
  const db = store();
  if (!db) return Response.json({ ok: false, reason: "closed" }, { status: 503 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  if (!pinOk(b.pin)) return Response.json({ ok: false, reason: "pin" }, { status: 401 });
  return Response.json({ ok: true, stats: await db.stats() }, { headers: { "Cache-Control": "no-store" } });
}
