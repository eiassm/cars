import { Gift, ScanLine, UserPlus } from "lucide-react";
import type { Locale } from "@/lib/i18n";

const RULES = {
  ar: [["سجّل برقم جوالك", "1"], ["كل صديق يسجّل من رابطك (حتى 10 أصدقاء)", "+1"], ["امسح بطاقتك عند البوابة", "+2"]],
  en: [["Register with your mobile number", "1"], ["Each friend who registers through your link (up to 10)", "+1"], ["Scan your pass at the gate", "+2"]],
} as const;
const ICONS = [Gift, UserPlus, ScanLine];

/** How gift draw entries are earned. */
export function DrawRules({ lang }: { lang: Locale }) {
  const rows = RULES[lang];
  return (
    <ul className="draw-rules">
      {rows.map(([label, n], i) => {
        const Icon = ICONS[i];
        return (
          <li key={label}>
            <span className="draw-rules__icon"><Icon size={18} aria-hidden="true" /></span>
            <span className="draw-rules__label">{label}</span>
            <span className="draw-rules__n" dir="ltr">{n}</span>
          </li>
        );
      })}
    </ul>
  );
}
