"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Ticket } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";
import { readPass, subscribeStorage } from "./storage";

/** "Register and win", or "My pass" once this device has registered. */
export function HeaderCta({ lang, p, className, onClick }: { lang: Locale; p: PubDictionary; className: string; onClick?: () => void }) {
  const code = useSyncExternalStore(subscribeStorage, readPass, () => null);
  const Forward = lang === "ar" ? ArrowLeft : ArrowRight;
  if (code) {
    return <Link href={`/${lang}/pass?c=${code}`} className={className} onClick={onClick}><Ticket size={16} aria-hidden="true" />{p.cta.myPass}</Link>;
  }
  return <Link href={`/${lang}/register`} className={className} onClick={onClick}>{p.cta.register}<Forward size={16} aria-hidden="true" /></Link>;
}
