import type { Metadata } from "next";
import { InfoIcon } from "@phosphor-icons/react/ssr";

import { PageHeader } from "@/components/portal/PageHeader";
import { PrintReportButton } from "@/components/micro-projects/PrintReportButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAccount } from "@/lib/account";
import { getMyCompany } from "@/lib/company";
import { getCompanyMicroProjectReport } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Completion report · SkillProof Portal" };

export default async function CompletionReportPage() {
  const account = await requireAccount(["company"]);
  const company = await getMyCompany(account.id);
  if (!company) throw new Error("Your company details are missing. Contact the admin.");
  const projects = await getCompanyMicroProjectReport();
  const accepted = projects.reduce((sum, project) => sum + project.accepted, 0);
  const finished = projects.reduce((sum, project) => sum + project.finished, 0);
  const verified = projects.reduce((sum, project) => sum + project.verified, 0);
  const ratingCount = projects.reduce((sum, project) => sum + project.ratings, 0);
  const average = ratingCount ? projects.reduce((sum, project) => sum + (project.averageRating ?? 0) * project.ratings, 0) / ratingCount : null;

  return <div className="flex flex-col gap-6">
    <PageHeader title="Completion report" description={`${company.name} · this semester (Sept 2026 – Jan 2027).`} actions={<PrintReportButton />} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Students accepted</p><p className="mt-1 text-2xl font-semibold">{accepted}</p><p className="mt-1 text-xs text-muted-foreground">Across {projects.length} micro-projects</p></CardContent></Card>
      <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Finished</p><p className="mt-1 text-2xl font-semibold">{finished} of {finished} due</p><p className="mt-1 text-xs text-muted-foreground">{Math.max(accepted - finished, 0)} still running</p></CardContent></Card>
      <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Verified</p><p className="mt-1 text-2xl font-semibold">{verified} of {finished}</p><p className="mt-1 text-xs text-muted-foreground">Mentor rating of 3 or more</p></CardContent></Card>
      <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">Average rating</p><p className="mt-1 text-2xl font-semibold">{average === null ? "—" : average.toFixed(1)}<span className="text-sm font-normal text-muted-foreground"> / 5</span></p><p className="mt-1 text-xs text-muted-foreground">From mentor ratings</p></CardContent></Card>
    </div>
    <Card className="py-0"><Table><TableHeader><TableRow><TableHead>Micro-project</TableHead><TableHead className="text-right">Accepted</TableHead><TableHead className="text-right">Finished</TableHead><TableHead>Verified</TableHead><TableHead className="text-right">Average rating</TableHead><TableHead>Note</TableHead></TableRow></TableHeader><TableBody>
      {projects.map((project) => <TableRow key={project.projectId}><TableCell className="font-medium">{project.title}</TableCell><TableCell className="text-right">{project.accepted}</TableCell><TableCell className="text-right">{project.finished}</TableCell><TableCell><div className="flex min-w-28 items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-status-verified-fg" style={{ width: `${project.finished ? project.verified / project.finished * 100 : 0}%` }} /></div><span className="whitespace-nowrap text-xs">{project.verified} of {project.finished}</span></div></TableCell><TableCell className="text-right">{project.averageRating?.toFixed(1) ?? "—"}</TableCell><TableCell className="whitespace-nowrap">{project.revising ? <Badge variant="warning">{project.revising} revising (rated under 3)</Badge> : project.awaitingRating ? <span className="text-sm text-muted-foreground">Running · {project.awaitingRating} hand-in to rate</span> : <span className="text-muted-foreground">—</span>}</TableCell></TableRow>)}
      {!projects.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No project outcomes yet.</TableCell></TableRow>}
    </TableBody></Table></Card>
    <p className="flex items-center gap-2 text-sm text-muted-foreground"><InfoIcon /> Verified means the mentor’s overall rating was 3 or more. Students who score under 3 get one revision.</p>
  </div>;
}
