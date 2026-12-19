import { store } from "@/lib/store";

/** Public: only the number of people registered, for the counter on the site. */
export async function GET(request: Request) {
  void request.url; // request-time: never prerendered
  const db = store();
  if (!db) return Response.json({ open: false, count: 0 });
  const count = await db.count();
  return Response.json({ open: true, count }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
