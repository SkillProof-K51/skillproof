"use client";

import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getFirstReview, type FirstReviewLine } from "@/lib/first-review-actions";
import type { MentorDeliverable } from "@/lib/micro-projects";

const MARK: Record<FirstReviewLine["verdict"], { sign: string; tone: string; label: string }> = {
  shown: { sign: "●", tone: "text-status-verified-fg", label: "Shown" },
  unclear: { sign: "◐", tone: "text-muted-foreground", label: "Check the link" },
  missing: { sign: "×", tone: "text-destructive", label: "Not shown" },
};

// TEST MODE keeps the sample review (Fiona's design) and says it isn't real (rule 4).
const demoLines = (rubric: string[]): FirstReviewLine[] => rubric.map((line, index) => index < 4
  ? { line, verdict: "shown", note: "The reflection describes this." }
  : { line, verdict: "missing", note: "Doesn’t say what they would change about the photos, or why." });

function Lines({ lines }: { lines: FirstReviewLine[] }) {
  return <div className="flex flex-col gap-2">{lines.map(({ line, verdict, note }) => <div key={line} className="flex gap-2 text-sm">
    <span className={MARK[verdict].tone} aria-label={MARK[verdict].label}>{MARK[verdict].sign}</span>
    <span>{line}<span className="block text-xs text-muted-foreground">{MARK[verdict].label} · {note}</span></span>
  </div>)}</div>;
}

/** Module 4's AI first review card on the mentor's rating page. The mentor asks for it; it decides nothing. */
export function AiFirstReview({ item, testMode }: { item: MentorDeliverable; testMode: boolean }) {
  const [lines, setLines] = useState<FirstReviewLine[] | null>(testMode ? demoLines(item.rubric) : null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = lines?.filter(({ verdict }) => verdict === "shown").length ?? 0;
  const ask = () => startTransition(async () => {
    setMessage(null);
    const result = await getFirstReview(item.id);
    if (result.ok) setLines(result.lines); else setMessage(result.message);
  });

  return <Card><CardContent className="flex flex-col gap-3 pt-5">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-sm font-medium">✧ AI first review</h2><p className="mt-1 text-xs text-muted-foreground">Gemini reads the reflection against your rubric. It can’t open the link. You decide the rating.</p></div>
      {lines ? <Badge variant="outline">{shown} of {lines.length} shown · {testMode ? "demo suggestion" : "AI suggestion"}</Badge> : null}
    </div>
    {lines ? <Lines lines={lines} /> : <Button variant="outline" size="sm" className="self-start" disabled={pending} onClick={ask}>{pending ? "Reading the hand-in…" : "Get AI first review"}</Button>}
    {message ? <p role="alert" className="text-xs text-destructive">{message}</p> : null}
    {testMode ? <p className="text-xs text-muted-foreground">TEST MODE: this is sample AI feedback, not a real review.</p> : null}
  </CardContent></Card>;
}
