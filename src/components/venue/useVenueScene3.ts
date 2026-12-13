"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Locale } from "@/lib/i18n";
import type { VenueScene3 } from "./scene3";

function cssFont(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** Creates the real-yard venue (client only) and tracks loading and the picked zone. */
/** onGrab: called when the visitor grabs the camera (drag, pinch, wheel). */
export function useVenueScene3(canvasRef: RefObject<HTMLCanvasElement | null>, lang: Locale, onGrab?: RefObject<(() => void) | null>) {
  const sceneRef = useRef<VenueScene3 | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [sel, setSel] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cv = canvasRef.current;
    if (!cv) return;
    import("./scene3")
      .then(({ VenueScene3 }) => {
        if (cancelled) return;
        sceneRef.current = new VenueScene3(cv, {
          locale: lang,
          fonts: { arabic: cssFont("--font-cairo", "Cairo"), latin: cssFont("--font-montserrat", "Montserrat") },
          onSelect: (id) => setSel(id),
          onReady: () => setStatus("ready"),
          onInteract: () => onGrab?.current?.(),
          noIntro: new URLSearchParams(window.location.search).has("zone") || new URLSearchParams(window.location.search).has("still") || new URLSearchParams(window.location.search).has("render"),
        });
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [canvasRef, lang, onGrab]);

  useEffect(() => { sceneRef.current?.select(sel); }, [sel]);

  return { sceneRef, status, sel, setSel };
}
