"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { ArrowLeft, ArrowRight, Gift, Info, Ticket } from "lucide-react";
import { EXPO_DAYS, EXPO_FIRST_DATE, EXPO_FIRST_WEEKDAY } from "@/lib/expo";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";
import { readPass, readQuiz, readRef, readUtm, savePass, subscribeStorage } from "./storage";

type Err = "name" | "phone" | "city" | "interest" | "exists" | "server" | null;

export function RegisterForm({ lang, t, p, open }: { lang: Locale; t: Dictionary; p: PubDictionary; open: boolean }) {
  const f = p.form;
  const router = useRouter();
  const Forward = lang === "ar" ? ArrowLeft : ArrowRight;
  const started = useRef(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [day, setDay] = useState("any");
  const [interests, setInterests] = useState<string[]>([]);
  const [buying, setBuying] = useState("not");
  const [consentReminders, setConsentReminders] = useState(false);
  const [consentExhibitors, setConsentExhibitors] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<Err>(null);
  const [sending, setSending] = useState(false);
  const pass = useSyncExternalStore(subscribeStorage, readPass, () => null);
  const ref = useSyncExternalStore(subscribeStorage, readRef, () => null);
  const quiz = useSyncExternalStore(subscribeStorage, readQuiz, () => null);

  useEffect(() => { started.current = Date.now(); }, []);
  // A quiz answer pre-ticks the matching interest.
  useEffect(() => {
    if (quiz === "ev" || quiz === "phev") {
      const id = window.setTimeout(() => setInterests((xs) => (xs.length ? xs : [quiz])), 0);
      return () => window.clearTimeout(id);
    }
  }, [quiz]);

  if (!open) {
    return (
      <div className="reg-closed">
        <span className="reg-closed__icon"><Gift size={22} aria-hidden="true" /></span>
        <h3>{f.closedTitle}</h3>
        <p>{f.closedBody}</p>
      </div>
    );
  }

  if (pass) {
    return (
      <div className="reg-closed">
        <span className="reg-closed__icon"><Ticket size={22} aria-hidden="true" /></span>
        <h3>{f.already}</h3>
        <Link href={`/${lang}/pass?c=${pass}`} className="btn btn-primary">{p.cta.myPass}<Forward size={16} aria-hidden="true" /></Link>
      </div>
    );
  }

  const toggle = (k: string) => { setInterests((xs) => (xs.includes(k) ? xs.filter((x) => x !== k) : [...xs, k])); setError(null); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return setError("name");
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) return setError("phone");
    if (!city) return setError("city");
    if (!interests.length) return setError("interest");
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, phone, city, day, interests, buying, quiz, consentReminders, consentExhibitors, website,
          ref, lang, utm: readUtm(), elapsed: Date.now() - started.current,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; reason?: string };
      if (data.ok && data.code) {
        savePass(data.code);
        track("register", { city, buying, referred: ref ? "yes" : "no" });
        router.push(`/${lang}/pass?c=${data.code}&new=1`);
        return;
      }
      setError(data.reason === "exists" ? "exists" : "server");
    } catch {
      setError("server");
    }
    setSending(false);
  };

  const msg = { name: f.errName, phone: f.errPhone, city: f.errCity, interest: f.errInterest, exists: f.errExists, server: f.errServer };

  return (
    <form className="form reg-form" onSubmit={submit} noValidate>
      {ref && <p className="reg-note field--wide"><Gift size={16} aria-hidden="true" />{f.refNote}</p>}
      <label className="field field--wide">
        {f.name}
        <input type="text" autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} aria-invalid={error === "name"} />
      </label>
      <label className="field">
        {f.phone}
        <input type="tel" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="05X XXX XXXX" value={phone}
          onChange={(e) => { setPhone(e.target.value); setError(null); }} aria-invalid={error === "phone" || error === "exists"}
          style={{ textAlign: lang === "ar" ? "right" : "left" }} />
      </label>
      <label className="field">
        {f.city}
        <select value={city} onChange={(e) => { setCity(e.target.value); setError(null); }} aria-invalid={error === "city"}>
          <option value="" disabled>{f.cityPick}</option>
          {f.cities.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <fieldset className="field field--wide chips-field" aria-invalid={error === "interest"}>
        <legend>{f.interest}</legend>
        <div className="choice-chips">
          {f.interests.map(([k, l]) => (
            <label key={k} className="choice-chip">
              <input type="checkbox" checked={interests.includes(k)} onChange={() => toggle(k)} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        {f.day}
        <select value={day} onChange={(e) => setDay(e.target.value)}>
          <option value="any">{f.anyDay}</option>
          {Array.from({ length: EXPO_DAYS }, (_, i) => (
            <option key={i} value={String(i)}>{t.weekdays[(EXPO_FIRST_WEEKDAY + i) % 7]} {EXPO_FIRST_DATE + i} {t.month}</option>
          ))}
        </select>
      </label>
      <label className="field">
        {f.buying}
        <select value={buying} onChange={(e) => setBuying(e.target.value)}>
          {f.buyingOpts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <label className="check field--wide">
        <input type="checkbox" checked={consentReminders} onChange={(e) => setConsentReminders(e.target.checked)} />
        <span>{f.consentReminders}</span>
      </label>
      <label className="check field--wide">
        <input type="checkbox" checked={consentExhibitors} onChange={(e) => setConsentExhibitors(e.target.checked)} />
        <span>{f.consentExhibitors}</span>
      </label>
      <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {quiz && <p className="reg-small field--wide">{f.quizNote} {p.quiz.results[quiz as keyof typeof p.quiz.results]?.title}</p>}
      {error && <p className="form__error" role="alert"><Info size={16} aria-hidden="true" />{msg[error]}</p>}
      <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? f.sending : f.submit}{!sending && <Forward size={16} aria-hidden="true" />}</button>
      <p className="reg-small field--wide">
        {f.agree} <Link href={`/${lang}/terms`}>{f.terms}</Link> {f.and} <Link href={`/${lang}/privacy`}>{f.privacy}</Link>.
      </p>
    </form>
  );
}
