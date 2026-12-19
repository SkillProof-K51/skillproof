"use client";

import { ListChecksIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { saveCourseSkills } from "@/lib/course-actions";
import type { CourseRow, CourseSkill } from "@/lib/courses";

const signature = (ids: Iterable<string>) => [...ids].sort().join("|");

/**
 * Pick which catalogue skills a course teaches. Every ticked skill counts as covered in the
 * curriculum gap report. Saving inserts newly ticked skills and removes unticked ones.
 */
export function CourseSkillsDialog({ course, catalogue }: { course: CourseRow; catalogue: CourseSkill[] }) {
  const router = useRouter();
  const initialIds = course.skills.map((s) => s.id);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<string[]>(initialIds);
  const [failure, setFailure] = useState("");

  const selectedSet = new Set(selected);
  const changed = signature(selected) !== signature(initialIds);

  function toggleOpen(next: boolean) {
    setOpen(next);
    if (!next) return;
    setSelected(course.skills.map((s) => s.id));
    setFailure("");
  }

  function toggleSkill(skillId: string, checked: boolean) {
    setSelected((prev) => (checked ? (prev.includes(skillId) ? prev : [...prev, skillId]) : prev.filter((id) => id !== skillId)));
  }

  function save() {
    start(async () => {
      setFailure("");
      const r = await saveCourseSkills(course.code, selected);
      if (r.ok) {
        toast.success(r.message);
        setOpen(false);
        router.refresh();
      } else {
        setFailure(r.message);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={toggleOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <ListChecksIcon /> Edit skills
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Skills for {course.code}</DialogTitle>
          <DialogDescription>
            {course.name}. Tick only skills documented in the course outline ({selected.length} {selected.length === 1 ? "skill" : "skills"} selected).
          </DialogDescription>
        </DialogHeader>
        {catalogue.length ? (
          <div className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border p-2">
            {catalogue.map((skill) => {
              const checked = selectedSet.has(skill.id);
              return (
                <label key={skill.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                  <span className="flex items-center gap-3">
                    <Checkbox checked={checked} onCheckedChange={(value) => toggleSkill(skill.id, value === true)} />
                    <span className="font-medium">{skill.name}</span>
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{skill.id}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No skills in the catalogue yet. Ask an admin to add skills first.</p>
        )}
        {failure ? (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button type="button" disabled={!changed || pending} onClick={save}>
            {pending ? "Saving…" : "Save skills"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
