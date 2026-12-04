"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MentorApplication, MicroProject, MicroProjectSkill, MicroProjectStatus } from "@/lib/micro-projects";
import { decideMicroProjectApplication, deleteMicroProject, saveMicroProject, setMicroProjectStatus } from "@/lib/micro-project-actions";

const statusLabels: Record<MicroProjectStatus, string> = { draft: "Draft", open: "Open", closed: "Closed" };
const applicationStatusLabels = { applied: "Applied", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn", completed: "Completed" } as const;
const notifyResult = (result: { ok: boolean; message: string }) => {
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
};

export function MentorMicroProjectsManager({
  projects,
  skills,
  applications,
}: {
  projects: MicroProject[];
  skills: MicroProjectSkill[];
  applications: MentorApplication[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<MicroProject | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [requiredSkillIds, setRequiredSkillIds] = useState<string[]>([]);

  const clearForm = () => {
    setEditing(null);
    setTitle("");
    setSummary("");
    setDescription("");
    setRequiredSkillIds([]);
  };

  const editProject = (project: MicroProject) => {
    setEditing(project);
    setTitle(project.title);
    setSummary(project.summary);
    setDescription(project.description);
    setRequiredSkillIds(project.requiredSkillIds);
  };

  const submitProject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveMicroProject({ id: editing?.id, title, summary, description, requiredSkillIds });
      notifyResult(result);
      if (result.ok && !result.message.startsWith("TEST MODE")) clearForm();
      router.refresh();
    });
  };

  const updateStatus = (id: string, status: MicroProjectStatus) => startTransition(async () => {
    const result = await setMicroProjectStatus(id, status);
    notifyResult(result);
    router.refresh();
  });

  const removeProject = (project: MicroProject) => {
    startTransition(async () => {
      const result = await deleteMicroProject(project.id);
      notifyResult(result);
      router.refresh();
    });
  };

  const decide = (application: MentorApplication, decision: "accepted" | "rejected") => startTransition(async () => {
    const result = await decideMicroProjectApplication(application.id, decision);
    notifyResult(result);
    router.refresh();
  });

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader><CardTitle>{editing ? "Update project" : "Add a micro-project"}</CardTitle></CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={submitProject}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="m4-project-title">Title</Label>
                <Input id="m4-project-title" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="m4-project-summary">Short summary</Label>
                <Input id="m4-project-summary" value={summary} maxLength={240} onChange={(event) => setSummary(event.target.value)} required />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="m4-project-description">Project details</Label>
              <Textarea id="m4-project-description" value={description} maxLength={4000} onChange={(event) => setDescription(event.target.value)} />
            </div>
            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-medium">Required skills</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {skills.map((skill) => (
                  <Label key={skill.id} className="rounded-lg border border-border p-3">
                    <Checkbox
                      checked={requiredSkillIds.includes(skill.id)}
                      onCheckedChange={(checked) => setRequiredSkillIds((current) => checked
                        ? [...current, skill.id]
                        : current.filter((id) => id !== skill.id))}
                    />
                    {skill.name}
                  </Label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={pending}>{editing ? "Save changes" : "Create project"}</Button>
              {editing ? <Button type="button" variant="outline" onClick={clearForm}>Cancel edit</Button> : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Your projects · {projects.length}</h2>
        {projects.length ? projects.map((project) => (
          <Card key={project.id}>
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h3 className="font-medium">{project.title}</h3>
                  <p className="text-sm text-muted-foreground">{project.summary}</p>
                  <p className="text-sm">Required skills: {project.requiredSkills.join(", ") || "None selected"}</p>
                </div>
                <Badge variant={project.status === "open" ? "success" : "outline"}>{statusLabels[project.status]}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" disabled={pending} onClick={() => editProject(project)}>Edit</Button>
                {project.status === "open"
                  ? <Button variant="outline" size="sm" disabled={pending} onClick={() => updateStatus(project.id, "closed")}>Close applications</Button>
                  : <Button variant="outline" size="sm" disabled={pending} onClick={() => updateStatus(project.id, "open")}>Open applications</Button>}
                <Dialog>
                  <DialogTrigger render={<Button variant="destructive" size="sm" disabled={pending} />}>Delete</DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Delete “{project.title}”?</DialogTitle>
                      <DialogDescription>This project and its required skill links will be removed. Projects with applications are kept by the database.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                      <DialogClose render={<Button variant="destructive" onClick={() => removeProject(project)} />}>Delete</DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
                <span className="self-center text-sm text-muted-foreground">{project.applicationCount} applications</span>
              </div>
            </CardContent>
          </Card>
        )) : <p className="text-sm text-muted-foreground">No projects yet. Add one above.</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Student applications · {applications.length}</h2>
        {applications.length ? applications.map((application) => (
          <Card key={application.id}>
            <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-6">
              <div className="flex flex-col gap-1">
                <p className="font-medium">{application.studentName} · {application.projectTitle}</p>
                <p className="text-sm text-muted-foreground">{application.message || "No message included."}</p>
                <Badge variant={application.status === "accepted" ? "success" : "outline"}>{applicationStatusLabels[application.status]}</Badge>
              </div>
              {application.status === "applied" ? (
                <div className="flex gap-2">
                  <Button size="sm" disabled={pending} onClick={() => decide(application, "accepted")}>Accept</Button>
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => decide(application, "rejected")}>Reject</Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        )) : <p className="text-sm text-muted-foreground">No applications yet.</p>}
      </section>
    </div>
  );
}
