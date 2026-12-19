"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MentorApplication, MentorDeliverable } from "@/lib/micro-projects";
import { decideMicroProjectApplication } from "@/lib/micro-project-actions";

/** A mentor's work across their micro-projects: applications to decide, hand-ins to rate, and the ones already rated. */
export function MentorApplicationsWorkspace({ applications, deliverables }: { applications: MentorApplication[]; deliverables: MentorDeliverable[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const applied = applications.filter((item) => item.status === "applied");
  const waiting = deliverables.filter((item) => !item.rating);
  const done = deliverables.filter((item) => item.rating);
  const decide = (item: MentorApplication, decision: "accepted" | "rejected") => startTransition(async () => {
    const result = await decideMicroProjectApplication(item.id, decision);
    if (result.ok) toast.success(result.message); else toast.error(result.message);
    router.refresh();
  });
  const applicationsTable = <Card className="py-0"><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Micro-project</TableHead><TableHead>Fit</TableHead><TableHead>Passport</TableHead><TableHead className="min-w-52">Their note</TableHead><TableHead>Applied</TableHead><TableHead className="text-right">Decision</TableHead></TableRow></TableHeader><TableBody>
    {applied.map((item) => <TableRow key={item.id}><TableCell className="min-w-36"><p className="font-medium">{item.studentName}</p><p className="text-xs text-muted-foreground">{item.programYear ?? ""}</p></TableCell><TableCell className="min-w-40">{item.projectTitle}</TableCell><TableCell>{item.fitPercent === undefined ? "—" : <Badge variant="success">{item.fitPercent}%</Badge>}</TableCell><TableCell className="whitespace-nowrap text-primary">{item.passportSummary ?? "—"}</TableCell><TableCell className="max-w-64 whitespace-normal text-muted-foreground">{item.message || "—"}</TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{item.appliedAt ?? "—"}</TableCell><TableCell><div className="flex justify-end gap-2"><Button variant="ghost" size="sm" disabled={pending} onClick={() => decide(item, "rejected")}>Decline</Button><Button size="sm" disabled={pending} onClick={() => decide(item, "accepted")}>Accept</Button></div></TableCell></TableRow>)}
    {!applied.length ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No applications waiting for a decision.</TableCell></TableRow> : null}
  </TableBody></Table></Card>;
  const handInsTable = (items: MentorDeliverable[], rated = false) => (
    <Card className="py-0"><Table><TableHeader><TableRow>
      <TableHead>Student</TableHead><TableHead>Micro-project</TableHead><TableHead>Handed in</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead>
    </TableRow></TableHeader><TableBody>
      {items.map((item) => <TableRow key={item.id}>
        <TableCell className="font-medium">{item.studentName}</TableCell><TableCell>{item.projectTitle}</TableCell>
        <TableCell>{new Date(item.handedInAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</TableCell>
        <TableCell>{rated ? <Badge variant={item.rating && item.rating.score >= 3 ? "success" : "warning"}>{item.rating?.score.toFixed(1)} / 5</Badge> : <Badge variant="warning">To rate</Badge>}</TableCell>
        <TableCell className="text-right"><Button size="sm" variant={rated ? "outline" : "default"} nativeButton={false} render={<a href={`/mentor/ratings/${item.id}`} />}>{rated ? "View rating" : "Rate hand-in"}</Button></TableCell>
      </TableRow>)}
      {!items.length ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Nothing here yet.</TableCell></TableRow> : null}
    </TableBody></Table></Card>
  );

  return <div className="flex flex-col gap-3">
    <h2 className="text-sm font-medium">Students</h2>
    <Tabs defaultValue="applications"><TabsList><TabsTrigger value="applications">Applications <span className="text-muted-foreground">{applied.length}</span></TabsTrigger><TabsTrigger value="rate">To rate <span className="text-muted-foreground">{waiting.length}</span></TabsTrigger><TabsTrigger value="done">Done <span className="text-muted-foreground">{done.length}</span></TabsTrigger></TabsList>
      <TabsContent value="applications" className="flex flex-col gap-3"><p className="text-sm text-muted-foreground">Every applicant has Practised all the skills their project checks.</p>{applicationsTable}</TabsContent>
      <TabsContent value="rate">{handInsTable(waiting)}</TabsContent><TabsContent value="done">{handInsTable(done, true)}</TabsContent>
    </Tabs>
  </div>;
}
