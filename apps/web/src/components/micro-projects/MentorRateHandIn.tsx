"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MentorDeliverable } from "@/lib/micro-projects";
import { submitMicroProjectRating } from "@/lib/micro-project-actions";

export function MentorRateHandIn({ item, testMode }: { item: MentorDeliverable; testMode: boolean }) {
  const router = useRouter();
  const initial = item.rating?.scores ?? (testMode ? [5, 4, 4, 4, 3] : [3, 3, 3, 3, 3]);
  const [scores, setScores] = useState(initial);
  const [comment, setComment] = useState(item.rating?.comment ?? (testMode ? "The booking form is solid — it catches every bad date I tried. Next time, split the menu into smaller components and say more in your reflection about the photo sizes." : ""));
  const [pending, startTransition] = useTransition();
  const average = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const submit = () => startTransition(async () => {
    const result = await submitMicroProjectRating(item.id, scores, comment);
    if (result.ok) toast.success(result.message); else toast.error(result.message);
    router.refresh();
  });

  return <div className="flex flex-col gap-4">
    <div><h1 className="text-xl font-semibold">{item.studentName} · {item.projectTitle}</h1><p className="mt-1 text-sm text-muted-foreground">Handed in {new Date(item.handedInAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}{testMode ? " · rates React (Practised now) and adds evidence to HTML and CSS (Verified)." : " · rate each line against the project rubric."}</p></div>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Card><CardContent className="flex flex-col gap-3 pt-5"><div className="flex items-center justify-between"><h2 className="text-sm font-medium">The work</h2><Button nativeButton={false} variant="outline" size="sm" render={<a href={item.link} target="_blank" rel="noreferrer" />}>Open the site ↗</Button></div><p className="break-all font-mono text-xs text-muted-foreground">{item.link.replace(/^https?:\/\//, "")}</p><p className="text-xs text-muted-foreground">Reflection · {item.reflection.trim().split(/\s+/).length} words</p><p className="whitespace-pre-wrap text-sm">{item.reflection}</p></CardContent></Card>
        {testMode ? <Card><CardContent className="flex flex-col gap-3 pt-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-medium">✧ AI first review</h2><p className="mt-1 text-xs text-muted-foreground">A suggestion against your rubric. You decide the rating.</p></div><Badge variant="outline">4 of 5 met · demo suggestion</Badge></div><div className="flex flex-col gap-2">{item.rubric.map((line, index) => <div key={line} className="flex gap-2 text-sm"><span className="text-status-verified-fg">{index < 4 ? "●" : "×"}</span><span>{line}{index === 4 ? <span className="block text-xs text-muted-foreground">Doesn’t say what they would change about the photos, or why.</span> : null}</span></div>)}</div><p className="text-xs text-muted-foreground">TEST MODE: this is sample AI feedback, not a real review.</p></CardContent></Card> : null}
      </div>
      <Card><CardContent className="flex flex-col gap-4 pt-5"><div><h2 className="text-sm font-medium">Your rating</h2><p className="mt-1 text-xs text-muted-foreground">Each line out of 5. An overall 3 or more verifies the required skills.</p></div>
        <div className="flex flex-col gap-3">{item.rubric.map((line, index) => <div key={line} className="flex items-center justify-between gap-3"><Label className="text-xs">{line}</Label><div className="flex shrink-0 gap-1">{[1, 2, 3, 4, 5].map((value) => <Button key={value} type="button" variant={scores[index] === value ? "default" : "outline"} size="icon-sm" aria-label={`${line}: ${value}`} onClick={() => setScores((current) => current.map((score, position) => position === index ? value : score))}>{value}</Button>)}</div></div>)}</div>
        <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2"><span className="text-sm">Overall</span><div className="flex items-center gap-2"><strong>{average.toFixed(1)}</strong><span className="text-xs text-muted-foreground">{average >= 3 ? "Verifies required skills" : "One revision"}</span></div></div>
        <div className="flex flex-col gap-1.5"><Label htmlFor="mentor-rating-comment">Comment for {item.studentName.split(" ")[0]}</Label><Textarea id="mentor-rating-comment" value={comment} maxLength={2000} onChange={(event) => setComment(event.target.value)} /><p className="text-xs text-muted-foreground">It goes on the student’s passport with your rating.</p></div>
        <div className="flex justify-end gap-2 border-t pt-3"><Button variant="outline" disabled={pending || average >= 3} onClick={submit}>Ask for one revision</Button><Button disabled={pending || average < 3} onClick={submit}>Rate and verify</Button></div>
      </CardContent></Card>
    </div>
  </div>;
}
