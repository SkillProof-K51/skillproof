"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { closeCompanyMicroProject, deleteCompanyMicroProject } from "@/lib/micro-project-actions";
import type { MicroProject } from "@/lib/micro-projects";

/** Company actions follow the brief lifecycle: edit/delete drafts, close published briefs. */
export function CompanyMicroProjectActions({ project }: { project: MicroProject }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  function run(action: typeof deleteCompanyMicroProject, closeDialog: (open: boolean) => void) {
    startTransition(async () => {
      const result = await action(project.id);
      if (result.ok) {
        toast.success(result.message);
        closeDialog(false);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {project.status === "draft" ? (
        <>
          <Button nativeButton={false} size="sm" variant="outline" render={<Link href={`/company/micro-projects/${project.id}/edit`} />}>Edit</Button>
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger render={<Button size="sm" variant="ghost" className="text-destructive" disabled={pending} />}>Delete</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete “{project.title}”?</DialogTitle>
                <DialogDescription>This removes the unpublished draft. Once a project is open, close it to stop applications instead.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                <Button variant="destructive" disabled={pending} onClick={() => run(deleteCompanyMicroProject, setDeleteOpen)}>{pending ? "Deleting…" : "Delete draft"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
      {project.status === "open" ? (
        <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
          <DialogTrigger render={<Button size="sm" variant="outline" disabled={pending} />}>Close applications</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Close applications for “{project.title}”?</DialogTitle>
              <DialogDescription>Students can no longer apply. The mentor can continue reviewing existing applications and hand-ins.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button disabled={pending} onClick={() => run(closeCompanyMicroProject, setCloseOpen)}>{pending ? "Closing…" : "Close applications"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
