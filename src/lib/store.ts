import "server-only";
import { randomInt } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Where registrations live.
 * - Supabase (production): set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, then run supabase/migrations/*.sql.
 * - File (local testing only): PALCARS_STORE=file writes to .data/palcars.json.
 * - Neither: registration shows "opening soon" and the API answers 503.
 */

export type Registration = {
  name: string;
  phone: string;
  city: string;
  visit_day: string;
  interests: string[];
  buying: string;
  quiz: string | null;
  consent_reminders: boolean;
  consent_exhibitors: boolean;
  ref_code: string | null;
  lang: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
};
export type Accreditation = { name: string; outlet: string; role: string; phone: string; email: string | null; links: string | null; lang: string };
export type Pass = { code: string; first_name: string; visit_day: string; checked_in_at: string | null; referrals: number; entries: number };
export type CreateResult = { ok: true; code: string } | { ok: false; reason: "exists" | "error" };
export type CheckinResult = { ok: boolean; already?: boolean; first_name?: string; entries?: number };

const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const FILE_MODE = process.env.PALCARS_STORE === "file";

export const storeMode = (): "supabase" | "file" | "none" => (SB_URL && SB_KEY ? "supabase" : FILE_MODE ? "file" : "none");
export const registrationOpen = () => storeMode() !== "none";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_RE = /^[2-9A-HJ-NP-Z]{8}$/;
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/* ---------------- Supabase (PostgREST) ---------------- */

const sb = (p: string, init: RequestInit = {}) =>
  fetch(`${SB_URL}/rest/v1/${p}`, {
    ...init,
    cache: "no-store",
    headers: { apikey: SB_KEY!, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });

const supabase = {
  async create(r: Registration): Promise<CreateResult> {
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = newCode();
      const res = await sb("pcw_registrations", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...r, code }) });
      if (res.ok) return { ok: true, code };
      const body = await res.text();
      if (res.status === 409 && body.includes("phone")) return { ok: false, reason: "exists" };
      if (res.status === 409 && body.includes("code")) continue; // code collision: try another
      console.error("register failed", res.status, body.slice(0, 300));
      return { ok: false, reason: "error" };
    }
    return { ok: false, reason: "error" };
  },
  async pass(code: string): Promise<Pass | null> {
    const res = await sb(`pcw_passes?code=eq.${code}&select=code,first_name,visit_day,checked_in_at,referrals,entries`);
    if (!res.ok) return null;
    const rows = (await res.json()) as Pass[];
    return rows[0] ?? null;
  },
  async count(): Promise<number> {
    const res = await sb("pcw_registrations?select=id", { method: "HEAD", headers: { Prefer: "count=exact", Range: "0-0" } });
    const total = res.headers.get("content-range")?.split("/")[1];
    return total ? Number(total) : 0;
  },
  async checkin(code: string): Promise<CheckinResult> {
    const res = await sb("rpc/pcw_checkin", { method: "POST", body: JSON.stringify({ p_code: code }) });
    return res.ok ? ((await res.json()) as CheckinResult) : { ok: false };
  },
  async accredit(a: Accreditation): Promise<boolean> {
    const res = await sb("pcw_accreditations", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(a) });
    return res.ok;
  },
  async stats(): Promise<unknown> {
    const res = await sb("rpc/pcw_admin_stats", { method: "POST", body: "{}" });
    return res.ok ? res.json() : null;
  },
};

/* ---------------- File (local testing) ---------------- */

type Row = Registration & { code: string; checked_in_at: string | null; created_at: string };
type FileDb = { registrations: Row[]; accreditations: (Accreditation & { created_at: string })[] };
const FILE = path.join(process.cwd(), ".data", "palcars.json");
const readDb = async (): Promise<FileDb> => {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")) as FileDb; } catch { return { registrations: [], accreditations: [] }; }
};
const writeDb = async (db: FileDb) => { await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE, JSON.stringify(db, null, 1)); };
const toPass = (db: FileDb, r: Row): Pass => {
  const referrals = db.registrations.filter((x) => x.ref_code === r.code).length;
  return { code: r.code, first_name: r.name.split(" ")[0], visit_day: r.visit_day, checked_in_at: r.checked_in_at, referrals, entries: 1 + Math.min(referrals, 10) + (r.checked_in_at ? 2 : 0) };
};
const tally = (rows: Row[], key: (r: Row) => string | string[]) => {
  const m = new Map<string, number>();
  rows.forEach((r) => [key(r)].flat().forEach((k) => m.set(k, (m.get(k) ?? 0) + 1)));
  return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
};

const file = {
  async create(r: Registration): Promise<CreateResult> {
    const db = await readDb();
    if (db.registrations.some((x) => x.phone === r.phone)) return { ok: false, reason: "exists" };
    let code = newCode();
    while (db.registrations.some((x) => x.code === code)) code = newCode();
    db.registrations.push({ ...r, code, checked_in_at: null, created_at: new Date().toISOString() });
    await writeDb(db);
    return { ok: true, code };
  },
  async pass(code: string) {
    const db = await readDb();
    const r = db.registrations.find((x) => x.code === code);
    return r ? toPass(db, r) : null;
  },
  async count() { return (await readDb()).registrations.length; },
  async checkin(code: string): Promise<CheckinResult> {
    const db = await readDb();
    const r = db.registrations.find((x) => x.code === code);
    if (!r) return { ok: false };
    const already = !!r.checked_in_at;
    if (!already) { r.checked_in_at = new Date().toISOString(); await writeDb(db); }
    return { ok: true, already, first_name: r.name.split(" ")[0], entries: toPass(db, r).entries };
  },
  async accredit(a: Accreditation) {
    const db = await readDb();
    db.accreditations.push({ ...a, created_at: new Date().toISOString() });
    await writeDb(db);
    return true;
  },
  async stats() {
    const db = await readDb();
    const rows = db.registrations;
    const today = new Date().toISOString().slice(0, 10);
    return {
      total: rows.length,
      today: rows.filter((r) => r.created_at.startsWith(today)).length,
      checked_in: rows.filter((r) => r.checked_in_at).length,
      referred: rows.filter((r) => r.ref_code).length,
      consent_reminders: rows.filter((r) => r.consent_reminders).length,
      consent_exhibitors: rows.filter((r) => r.consent_exhibitors).length,
      accreditations: db.accreditations.length,
      by_day: tally(rows, (r) => r.created_at.slice(0, 10)).map(({ k, n }) => ({ d: k, n })).sort((a, b) => a.d.localeCompare(b.d)),
      by_city: tally(rows, (r) => r.city),
      by_buying: tally(rows, (r) => r.buying),
      by_source: tally(rows, (r) => r.utm_source ?? (r.ref_code ? "referral" : "direct")),
      by_visit_day: tally(rows, (r) => r.visit_day),
      by_interest: tally(rows, (r) => r.interests),
      top_referrers: rows.map((r) => toPass(db, r)).filter((p) => p.referrals > 0).sort((a, b) => b.referrals - a.referrals).slice(0, 10).map((p) => ({ k: p.code, first_name: p.first_name, n: p.referrals })),
    };
  },
};

export const store = () => (storeMode() === "supabase" ? supabase : storeMode() === "file" ? file : null);

/* ---------------- Validation helpers ---------------- */

/** Mobile numbers are stored as digits only: local 05XXXXXXXX, or international without the leading 00/+. */
export function normalizePhone(raw: string): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if ((d.startsWith("970") || d.startsWith("972")) && d.length === 12) d = `0${d.slice(3)}`;
  if (d.length === 9 && d.startsWith("5")) d = `0${d}`;
  return d.length >= 9 && d.length <= 15 ? d : null;
}

export const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
