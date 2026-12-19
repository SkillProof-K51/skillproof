"use client";

import { TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteCourse } from "@/lib/course-actions";
import type { CourseRow } from "@/lib/courses";

/** Delete a course and its skill mappings. Errors are shown here in plain words (AGENTS.md rule 11). */
export function DeleteCourseDialog({ course }: { course: CourseRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [failure, setFailure] = useState("");
  const mapped = course.skills.length;

  function remove() {
    start(async () => {
      const r = await deleteCourse(course.code);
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setFailure("");
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" className="text-destructive" />}>
        <TrashIcon /> Delete
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {course.code}?</DialogTitle>
          <DialogDescription>
            {mapped > 0
              ? `${course.name} has ${mapped} mapped ${mapped === 1 ? "skill" : "skills"} that will be removed with it. The skills themselves stay in the catalogue, and the curriculum gap report will update.`
              : `${course.name} has no mapped skills yet, so it can be deleted cleanly.`}
          </DialogDescription>
        </DialogHeader>
        {failure ? (
          <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button variant="destructive" disabled={pending} onClick={remove}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
