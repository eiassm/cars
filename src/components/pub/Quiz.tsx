"use client";

import Link from "next/link";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";
import { saveQuiz } from "./storage";

type Result = "ev" | "phev" | "either";

export function Quiz({ lang, p }: { lang: Locale; p: PubDictionary }) {
  const q = p.quiz;
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const Forward = lang === "ar" ? ArrowLeft : ArrowRight;
  const Back = lang === "ar" ? ArrowRight : ArrowLeft;

  const pick = (score: number) => {
    const next = [...answers.slice(0, step), score];
    setAnswers(next);
    if (step + 1 < q.questions.length) return setStep(step + 1);
    const total = next.reduce((a, b) => a + b, 0);
    const r: Result = total >= 5 ? "ev" : total <= 1 ? "phev" : "either";
    setResult(r);
    saveQuiz(r);
    track("quiz", { result: r });
  };
  const reset = () => { setStep(0); setAnswers([]); setResult(null); };

  if (result) {
    const r = q.results[result];
    return (
      <div className="quiz quiz--result" aria-live="polite">
        <span className="kicker">{q.kicker}</span>
        <h3>{r.title}</h3>
        <p>{r.body}</p>
        <p className="reg-small">{q.saved}</p>
        <div className="hero__ctas">
          <Link href={`/${lang}/register`} className="btn btn-primary">{p.cta.registerLong}<Forward size={16} aria-hidden="true" /></Link>
          <button type="button" className="btn btn-ghost" onClick={reset}><RotateCcw size={16} aria-hidden="true" />{q.again}</button>
        </div>
      </div>
    );
  }

  if (step < 0) {
    return (
      <div className="quiz">
        <span className="kicker">{q.kicker}</span>
        <h3>{q.title}</h3>
        <p>{q.body}</p>
        <button type="button" className="btn btn-primary" onClick={() => setStep(0)}>{q.start}<Forward size={16} aria-hidden="true" /></button>
      </div>
    );
  }

  const cur = q.questions[step];
  return (
    <div className="quiz">
      <span className="kicker" dir={lang === "ar" ? "rtl" : "ltr"}>{q.title} · {step + 1} {q.of} {q.questions.length}</span>
      <h3>{cur.q}</h3>
      <div className="quiz__options">
        {cur.a.map(([label, score]) => (
          <button key={label} type="button" className={`quiz__opt${answers[step] === score ? " is-picked" : ""}`} onClick={() => pick(score)}>{label}</button>
        ))}
      </div>
      {step > 0 && <button type="button" className="quiz__back" onClick={() => setStep(step - 1)}><Back size={15} aria-hidden="true" />{q.back}</button>}
      <div className="quiz__progress" aria-hidden="true"><i style={{ width: `${((step) / q.questions.length) * 100}%` }} /></div>
    </div>
  );
}
