import Image from "next/image";
import type { Locale } from "@/lib/i18n";
import { BRANDS, type Brand } from "@/lib/brands";
import type { PubDictionary } from "@/lib/pub";

const Tile = ({ b }: { b: Brand }) => (
  <li className="brand-tile">
    <a href={b.url} target="_blank" rel="noopener noreferrer"><Image src={b.logo} alt={b.name} width={160} height={80} /></a>
  </li>
);

/** Logos as brands sign; empty tiles say "announced soon" until then. */
export function BrandWall({ lang, p, compact }: { lang: Locale; p: PubDictionary; compact?: boolean }) {
  void lang;
  const groups = compact ? p.brands.groups.slice(0, 1) : p.brands.groups;
  return (
    <div className="brand-wall">
      {groups.map((g) => {
        const list: Brand[] = BRANDS[g.id as keyof typeof BRANDS];
        const empty = Math.max(0, (compact ? 6 : g.slots) - list.length);
        return (
          <section key={g.id} className="brand-group" aria-label={g.title}>
            {!compact && <h3>{g.title}</h3>}
            <ul className={`brand-grid${g.id === "partners" ? " brand-grid--partners" : ""}`}>
              {list.map((b) => <Tile key={b.name} b={b} />)}
              {Array.from({ length: empty }, (_, i) => (
                <li key={i} className="brand-tile brand-tile--soon">
                  {g.id === "partners" && <strong>{p.brands.partnerRoles[i]}</strong>}
                  <span>{p.brands.soon}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
