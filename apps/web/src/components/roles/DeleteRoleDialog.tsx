"use client";

import { TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteRole } from "@/lib/role-actions";
import { roleRefusal } from "@/lib/role-form";
import type { RoleSummary } from "@/lib/roles";

/**
 * Delete a role and its roadmap. A role a student aims at is kept: the dialog says so first, and if the
 * admin tries anyway, the refusal is shown here in plain words and the dialog stays open (rule 11).
 */
export function DeleteRoleDialog({ role }: { role: RoleSummary }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [refusal, setRefusal] = useState("");
  const kept = roleRefusal(role.students);

  function remove() {
    start(async () => {
      const r = await deleteRole(role.id);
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
          <DialogTitle>Delete “{role.name}”?</DialogTitle>
          <DialogDescription>
            {kept ?? `Its roadmap of ${role.skills} ${role.skills === 1 ? "skill" : "skills"} goes with it. The skills themselves stay in the catalogue.`}
          </DialogDescription>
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
