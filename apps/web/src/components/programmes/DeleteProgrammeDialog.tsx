"use client";

import { TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteProgramme } from "@/lib/programme-actions";
import { programmeRefusal } from "@/lib/programme-form";
import type { ProgrammeRow } from "@/lib/programmes";

/**
 * Delete a programme. One a student is on is kept: the dialog says so first, and if the admin tries
 * anyway, the refusal is shown here in plain words and the dialog stays open (AGENTS.md rule 11).
 */
export function DeleteProgrammeDialog({ programme }: { programme: ProgrammeRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [refusal, setRefusal] = useState("");
  const kept = programmeRefusal(programme.students);

  function remove() {
    start(async () => {
      const r = await deleteProgramme(programme.id);
      if (r.ok) {
        toast.success(r.message);
        setOpen(false);
        router.refresh();
      } else {
        setRefusal(r.message);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setRefusal("");
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" className="text-destructive" />}>
        <TrashIcon /> Delete
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{programme.name}”?</DialogTitle>
          <DialogDescription>{kept ?? "No student is on it, so it can be deleted. Students will no longer see it at sign-up."}</DialogDescription>
        </DialogHeader>
        {refusal ? (
          <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>{refusal}</AlertDescription>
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
