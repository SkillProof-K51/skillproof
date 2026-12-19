import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { MicroProject } from "@/lib/micro-projects";
import { CompanyMicroProjectActions } from "./CompanyMicroProjectActions";

const statusLabels = { draft: "Draft", open: "Open", closed: "Running" } as const;

/** Micro-projects with their skills, places and status: the company's list (with each project's mentor) and a mentor's own. */
export function MicroProjectsTable({ projects, mentors, showMentor = true, manageCompany = false, emptyText = "No micro-projects yet. Create the first brief for your mentors." }: {
  projects: MicroProject[];
  mentors?: { id: string; fullName: string }[];
  showMentor?: boolean;
  manageCompany?: boolean;
  emptyText?: string;
}) {
  if (projects.length === 0) return <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">{emptyText}</CardContent></Card>;
  const mentorNames = new Map(mentors?.map((mentor) => [mentor.id, mentor.fullName]));
  return <Card className="py-0"><Table><TableHeader><TableRow>
    <TableHead>Micro-project</TableHead><TableHead>Verifies</TableHead>{showMentor ? <TableHead>Mentor</TableHead> : null}<TableHead>Places</TableHead><TableHead className="text-right">Waiting</TableHead><TableHead>Status</TableHead>{manageCompany ? <TableHead className="text-right">Actions</TableHead> : null}
  </TableRow></TableHeader><TableBody>{projects.map((project) => <TableRow key={project.id}>
    <TableCell className="min-w-48 font-medium">{project.title}</TableCell>
    <TableCell className="min-w-40"><div className="flex flex-wrap gap-1">{project.requiredSkills.map((skill) => <Badge key={skill} variant="outline" className="font-normal">{skill}</Badge>)}</div></TableCell>
    {showMentor ? <TableCell className="text-muted-foreground">{mentorNames.get(project.ownerId) ?? "—"}</TableCell> : null}
    <TableCell>{project.acceptedApplicationCount} of {project.places}</TableCell>
    <TableCell className="text-right">{project.waitingApplicationCount ? <Badge>{project.waitingApplicationCount} applications</Badge> : "—"}</TableCell>
    <TableCell><Badge variant={project.status === "open" ? "success" : "outline"}>{statusLabels[project.status]}</Badge></TableCell>
    {manageCompany ? <TableCell className="text-right"><CompanyMicroProjectActions project={project} /></TableCell> : null}
  </TableRow>)}</TableBody></Table></Card>;
}
