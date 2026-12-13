"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MentorApplication, MentorDeliverable, MicroProject } from "@/lib/micro-projects";
import { decideMicroProjectApplication } from "@/lib/micro-project-actions";

export function MentorApplicationsWorkspace({ projects, applications, deliverables }: { projects: MicroProject[]; applications: MentorApplication[]; deliverables: MentorDeliverable[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const applied = applications.filter((item) => item.status === "applied");
  const waiting = deliverables.filter((item) => !item.rating);
  const done = deliverables.filter((item) => item.rating);
  const featured = projects.find((item) => item.id.endsWith("d1")) ?? projects[0];
  const decide = (item: MentorApplication, decision: "accepted" | "rejected") => startTransition(async () => {
    const result = await decideMicroProjectApplication(item.id, decision);
    if (result.ok) toast.success(result.message); else toast.error(result.message);
    router.refresh();
  });
  const applicationsTable = <Card className="py-0"><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Fit</TableHead><TableHead>Passport</TableHead><TableHead className="min-w-52">Their note</TableHead><TableHead>Applied</TableHead><TableHead className="text-right">Decision</TableHead></TableRow></TableHeader><TableBody>
    {applied.map((item) => <TableRow key={item.id}><TableCell className="min-w-36"><p className="font-medium">{item.studentName}</p><p className="text-xs text-muted-foreground">{item.programYear ?? ""}</p></TableCell><TableCell>{item.fitPercent === undefined ? "—" : <Badge variant="success">{item.fitPercent}%</Badge>}</TableCell><TableCell className="whitespace-nowrap text-primary">{item.passportSummary ?? "—"}</TableCell><TableCell className="max-w-64 whitespace-normal text-muted-foreground">{item.message || "—"}</TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{item.appliedAt ?? "—"}</TableCell><TableCell><div className="flex justify-end gap-2"><Button variant="ghost" size="sm" disabled={pending} onClick={() => decide(item, "rejected")}>Decline</Button><Button size="sm" disabled={pending} onClick={() => decide(item, "accepted")}>Accept</Button></div></TableCell></TableRow>)}
    {!applied.length ? <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No applications waiting for a decision.</TableCell></TableRow> : null}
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

  const summaryProjects = [projects.find((item) => item.id.endsWith("d1")), projects.find((item) => item.id.endsWith("d3"))].filter((item): item is MicroProject => Boolean(item));
  const projectSummary = summaryProjects.length ? summaryProjects.map((item) => item.title).join(" and ") : [...new Set(projects.map((project) => project.title))].slice(0, 2).join(" and ");
  return <div className="flex flex-col gap-4">
    <div><h1 className="text-xl font-semibold">Micro-projects</h1><p className="mt-1 text-sm text-muted-foreground">{projectSummary}{projects.length ? ", for Contoh Tech Sdn Bhd." : "Your applications and student hand-ins."}</p></div>
    <Tabs defaultValue="applications"><TabsList><TabsTrigger value="applications">Applications <span className="text-muted-foreground">{applied.length}</span></TabsTrigger><TabsTrigger value="rate">To rate <span className="text-muted-foreground">{waiting.length}</span></TabsTrigger><TabsTrigger value="done">Done <span className="text-muted-foreground">{done.length}</span></TabsTrigger></TabsList>
      <TabsContent value="applications" className="flex flex-col gap-3"><p className="text-sm text-muted-foreground">{featured?.title ?? "Micro-project"} · {Math.max((featured?.places ?? 0) - (featured?.acceptedApplicationCount ?? 0), 0)} of {featured?.places ?? 0} places left · applicants have Practised {featured?.requiredSkills.join(" and ") ?? "the required skills"}</p>{applicationsTable}</TabsContent>
      <TabsContent value="rate">{handInsTable(waiting)}</TabsContent><TabsContent value="done">{handInsTable(done, true)}</TabsContent>
    </Tabs>
  </div>;
}
