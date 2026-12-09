"use client";

import { TrashIcon, WarningIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteSkill } from "@/lib/skill-actions";
import { skillBlockers } from "@/lib/skill-form";
import type { SkillRow } from "@/lib/skills";

/**
 * Delete a skill. It says first what will refuse it: what the database keeps (students hold it, a
 * project needs it…) and a roadmap it is still on (the portal keeps it there until it is taken
 * off). If the admin tries anyway, the refusal is shown here in plain words and the dialog stays
 * open (AGENTS.md rule 11). A skill that is only on course maps goes, and leaves them.
 */
export function DeleteSkillDialog({ skill }: { skill: SkillRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [refusal, setRefusal] = useState("");
  const blockers = skillBlockers(skill.usage, skill.roles.map((r) => r.name));

  function remove() {
    start(async () => {
      const r = await deleteSkill(skill.id);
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
          <DialogTitle>Delete “{skill.name}”?</DialogTitle>
          <DialogDescription>
            {blockers.length ? `It can’t be deleted yet: ${blockers.join(", ")}.` : "Nothing in use points at it, so it can be deleted for good."}
          </DialogDescription>
        </DialogHeader>
        {skill.roles.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            Take it off {skill.roles.length === 1 ? "that roadmap" : "those roadmaps"} first, in{" "}
            <Link href="/admin/roles" className="underline underline-offset-3 hover:text-foreground">
              Roles &amp; weights
            </Link>
            , and make the weights add up to 100 again.
          </p>
        ) : null}
        {skill.courses > 0 ? <p className="text-sm text-muted-foreground">{skill.courses === 1 ? "One course map loses" : `${skill.courses} course maps lose`} it if you delete it.</p> : null}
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
