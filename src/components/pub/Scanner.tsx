"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, CameraOff, CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { PubDictionary } from "@/lib/pub";
import { forgetPin, StaffGate } from "./StaffGate";

type Result = { kind: "ok" | "already" | "missing"; name?: string; entries?: number; code: string };
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export function Scanner({ p }: { p: PubDictionary }) {
  return <StaffGate p={p}>{(pin) => <ScannerInner p={p} pin={pin} />}</StaffGate>;
}

function ScannerInner({ p, pin }: { p: PubDictionary; pin: string }) {
  const s = p.staff;
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [camera, setCamera] = useState(false);
  const [noCamera, setNoCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const busy = useRef(false);
  const last = useRef("");

  const check = async (raw: string) => {
    const c = raw.toUpperCase().replace(/^PCW27[:-]/, "").trim();
    if (!c || busy.current) return;
    busy.current = true;
    try {
      const res = await fetch("/api/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c, pin }) });
      if (res.status === 401) return forgetPin();
      const d = (await res.json()) as { ok: boolean; already?: boolean; first_name?: string; entries?: number };
      setResult(d.ok ? { kind: d.already ? "already" : "ok", name: d.first_name, entries: d.entries, code: c } : { kind: "missing", code: c });
      navigator.vibrate?.(d.ok && !d.already ? 80 : [60, 60, 60]);
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    if (!camera) return;
    const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    if (!BD) { const id = window.setTimeout(() => { setNoCamera(true); setCamera(false); }, 0); return () => window.clearTimeout(id); }
    const detector = new BD({ formats: ["qr_code"] });
    let stream: MediaStream | null = null;
    let timer = 0;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (video.current) { video.current.srcObject = stream; await video.current.play(); }
        const loop = async () => {
          if (video.current && video.current.readyState >= 2) {
            const found = await detector.detect(video.current).catch(() => []);
            const v = found[0]?.rawValue;
            if (v && v !== last.current) { last.current = v; check(v); window.setTimeout(() => { last.current = ""; }, 4000); }
          }
          timer = window.setTimeout(loop, 300);
        };
        loop();
      } catch { setNoCamera(true); setCamera(false); }
    })();
    return () => { window.clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  const submit = (e: FormEvent) => { e.preventDefault(); check(code); setCode(""); };
  const Icon = result?.kind === "ok" ? CircleCheck : result?.kind === "already" ? CircleAlert : CircleX;

  return (
    <div className="scanner">
      {result && (
        <div className={`scan-result scan-result--${result.kind}`} role="status">
          <Icon size={28} aria-hidden="true" />
          <div>
            <strong>{result.kind === "ok" ? `${s.ok} ${result.name}` : result.kind === "already" ? `${s.already} · ${result.name}` : s.notFound}</strong>
            <span dir="ltr">{result.code}{result.entries ? ` · ${result.entries} ${s.entries}` : ""}</span>
          </div>
        </div>
      )}
      {camera && <video ref={video} className="scanner__video" playsInline muted />}
      <div className="pass-actions">
        <button type="button" className="btn btn-primary" onClick={() => setCamera((v) => !v)}>
          {camera ? <CameraOff size={16} aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}{camera ? s.stop : s.camera}
        </button>
      </div>
      {noCamera && <p className="reg-small">{s.noCamera}</p>}
      <form className="form" onSubmit={submit}>
        <label className="field field--wide">{s.code}
          <input dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" placeholder="ABCD2345" />
        </label>
        <button type="submit" className="btn btn-ghost">{s.check}</button>
      </form>
    </div>
  );
}
