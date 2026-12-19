import { pinOk } from "@/lib/staff";
import { CODE_RE, store } from "@/lib/store";

/** Staff only: marks a pass as checked in at the gate (worth +2 gift draw entries). */
export async function POST(request: Request) {
  const db = store();
  if (!db) return Response.json({ ok: false, reason: "closed" }, { status: 503 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  if (!pinOk(b.pin)) return Response.json({ ok: false, reason: "pin" }, { status: 401 });
  const raw = String(b.code ?? "").toUpperCase().replace(/^PCW27[:-]/, "").trim();
  if (!CODE_RE.test(raw)) return Response.json({ ok: false, reason: "code" }, { status: 404 });
  const r = await db.checkin(raw);
  return Response.json(r, { status: r.ok ? 200 : 404 });
}
