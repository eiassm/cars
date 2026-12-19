"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Lock } from "lucide-react";
import type { PubDictionary } from "@/lib/pub";

/** Asks for the staff PIN once per browser tab; the server checks it on every request. */
export function StaffGate({ p, children }: { p: PubDictionary; children: (pin: string) => ReactNode }) {
  const [pin, setPin] = useState("");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => { try { setPin(sessionStorage.getItem("pcw_pin") ?? ""); } catch { /* ignore */ } }, 0);
    return () => window.clearTimeout(id);
  }, []);
  if (pin) return <>{children(pin)}</>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    try { sessionStorage.setItem("pcw_pin", draft); } catch { /* ignore */ }
    setPin(draft);
  };
  return (
    <form className="form staff-pin" onSubmit={submit}>
      <label className="field field--wide"><span><Lock size={14} aria-hidden="true" /> {p.staff.pin}</span>
        <input type="password" inputMode="numeric" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary">{p.staff.unlock}</button>
    </form>
  );
}

export const forgetPin = () => { try { sessionStorage.removeItem("pcw_pin"); } catch { /* ignore */ } window.location.reload(); };
