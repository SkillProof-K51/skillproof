"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Mentor } from "@/lib/company";
import type { MicroProject, MicroProjectSkill } from "@/lib/micro-projects";
import { isTestMode } from "@/lib/testMode";
import { createCompanyMicroProject, updateCompanyMicroProject } from "@/lib/micro-project-actions";

const rubricDefaults = ["Works on a phone and a laptop", "Clean, readable components", "The booking form checks its fields", "Close to the brief", "Reflection shows what you learned"];

export function CompanyMicroProjectForm({ companyName, mentors, skills, project }: { companyName: string; mentors: Mentor[]; skills: MicroProjectSkill[]; project?: MicroProject }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState(project?.title ?? (isTestMode ? "Café landing page (sample)" : ""));
  const [description, setDescription] = useState(project?.description ?? (isTestMode ? "Build a one-page site for a neighbourhood café: menu, opening hours and a booking form that works on a phone. You get the café’s photos and copy." : ""));
  const [skillIds, setSkillIds] = useState<string[]>(project?.requiredSkillIds ?? (isTestMode ? ["react", "html_css"] : []));
  const [deliverablesText, setDeliverablesText] = useState(project?.deliverables.join("\n") ?? (isTestMode ? "A live link or a GitHub repo, and a reflection (about 150 words)." : ""));
  const [mentorId, setMentorId] = useState(project?.ownerId ?? mentors[0]?.id ?? "");
  const [places, setPlaces] = useState(project?.places ?? (isTestMode ? 4 : 1));
  const [weeks, setWeeks] = useState(project?.durationWeeks ?? 2);
  const [rubric, setRubric] = useState(project?.rubric ?? rubricDefaults);

  const save = (publish: boolean) => startTransition(async () => {
    const input = { mentorId, title, description, requiredSkillIds: skillIds, places, durationWeeks: weeks, deliverables: deliverablesText.split(/\r?\n/), rubric, publish };
    const result = project
      ? await updateCompanyMicroProject(project.id, input)
      : await createCompanyMicroProject(input);
    if (result.ok) toast.success(result.message); else toast.error(result.message);
    if (result.ok && !isTestMode) {
      router.push("/company/micro-projects");
      return;
    }
    router.refresh();
  });
  const selectedSkills = skills.filter((skill) => skillIds.includes(skill.id));
  const mentor = mentors.find((item) => item.id === mentorId);

  return <div className="flex flex-col gap-5">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-xl font-semibold">{project ? "Edit micro-project" : "New micro-project"}</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Students see it on their Projects tab, ranked by fit. It opens to them once they’ve Practised every skill it checks.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => save(false)} disabled={pending}>{pending ? "Saving…" : project ? "Save changes" : "Save draft"}</Button><Button onClick={() => save(true)} disabled={pending}>{pending ? "Saving…" : "Publish"}</Button></div></div>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,0.85fr)]">
      <div className="flex flex-col gap-4">
        <Card><CardContent className="flex flex-col gap-3 pt-5"><h2 className="text-sm font-medium">The brief</h2>
          <div className="flex flex-col gap-1.5"><Label htmlFor="company-project-title">Title</Label><Input id="company-project-title" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="company-project-description">What students build</Label><Textarea id="company-project-description" className="min-h-20" value={description} maxLength={4000} onChange={(event) => setDescription(event.target.value)} /><p className="text-xs text-muted-foreground">Plain words, a few sentences. Say what they get from you.</p></div>
          <div className="flex flex-col gap-1.5"><Label>Skills it verifies</Label><div className="flex flex-wrap items-center gap-1.5">{selectedSkills.map((skill) => <Badge key={skill.id} variant="outline">{skill.name}<button type="button" aria-label={`Remove ${skill.name}`} onClick={() => setSkillIds((current) => current.filter((id) => id !== skill.id))}>×</button></Badge>)}<DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>＋ Add a skill</DropdownMenuTrigger><DropdownMenuContent align="start">{skills.map((skill) => <DropdownMenuCheckboxItem key={skill.id} checked={skillIds.includes(skill.id)} disabled={!skillIds.includes(skill.id) && skillIds.length >= 3} onCheckedChange={(checked) => setSkillIds((current) => checked ? [...current, skill.id] : current.filter((id) => id !== skill.id))}>{skill.name}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu></div><p className="text-xs text-muted-foreground">Up to 3. A rating of 3 out of 5 or more makes each one Verified.</p></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="company-project-deliverable">What students hand in</Label><Textarea id="company-project-deliverable" className="min-h-16" value={deliverablesText} onChange={(event) => setDeliverablesText(event.target.value)} /><p className="text-xs text-muted-foreground">One requirement per line, up to five.</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex flex-col gap-3 pt-5"><div><h2 className="text-sm font-medium">Rubric</h2><p className="text-xs text-muted-foreground">Your mentor rates each line out of 5. The AI’s first review reads the work against the same lines.</p></div>{rubric.map((line, index) => <div key={index} className="flex items-center gap-2"><span className="w-4 text-center text-xs text-muted-foreground">{index + 1}</span><Input aria-label={`Rubric line ${index + 1}`} value={line} maxLength={160} onChange={(event) => setRubric((current) => current.map((item, position) => position === index ? event.target.value : item))} /></div>)}</CardContent></Card>
      </div>
      <aside className="flex flex-col gap-4">
        <Card><CardContent className="flex flex-col gap-3 pt-5"><h2 className="text-sm font-medium">Who and when</h2>
          <div className="flex flex-col gap-1.5"><Label>Mentor</Label><Select value={mentorId} onValueChange={(value) => value && setMentorId(value)}><SelectTrigger className="w-full"><SelectValue placeholder="Choose a mentor" /></SelectTrigger><SelectContent>{mentors.map((item) => <SelectItem key={item.id} value={item.id}>{item.fullName} · {item.jobTitle}</SelectItem>)}</SelectContent></Select></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="company-project-places">Places</Label><Input id="company-project-places" type="number" min={1} max={100} value={places} onChange={(event) => setPlaces(Number(event.target.value))} /><p className="text-xs text-muted-foreground">How many students your mentor can rate well.</p></div>
          <div className="flex flex-col gap-1.5"><Label>Length</Label><Select value={String(weeks)} onValueChange={(value) => value && setWeeks(Number(value))}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{[1, 2, 3, 4, 6, 8, 12].map((value) => <SelectItem key={value} value={String(value)}>{value} {value === 1 ? "week" : "weeks"}</SelectItem>)}</SelectContent></Select></div>
        </CardContent></Card>
        <Card className="bg-muted"><CardContent className="flex flex-col gap-1 pt-4"><h3 className="text-sm font-medium">What students see</h3><p className="text-xs text-muted-foreground">{title || "Your project title"} · {companyName} · {selectedSkills.map((item) => item.name).join(", ") || "Choose skills"} · {places} places · about {weeks} weeks. Fit % is worked out for each student.</p><p className="mt-2 text-xs text-muted-foreground">Mentor: {mentor?.fullName ?? "Choose a mentor"}</p></CardContent></Card>
      </aside>
    </div>
  </div>;
}
