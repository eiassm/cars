import { CODE_RE, store } from "@/lib/store";

export async function GET(request: Request) {
  const code = (new URL(request.url).searchParams.get("c") ?? "").toUpperCase();
  const db = store();
  if (!db) return Response.json({ ok: false, reason: "closed" }, { status: 503 });
  if (!CODE_RE.test(code)) return Response.json({ ok: false }, { status: 404 });
  const pass = await db.pass(code);
  if (!pass) return Response.json({ ok: false }, { status: 404 });
  return Response.json({ ok: true, pass }, { headers: { "Cache-Control": "no-store" } });
}
