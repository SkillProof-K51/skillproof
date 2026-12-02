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
 * Delete a skill. It says first what the database will refuse it for (students hold it, a project
 * needs it…), and if the admin tries anyway, the database's refusal is shown here in plain words and
 * the dialog stays open (AGENTS.md rule 11). A skill that is only on roadmaps and course maps goes,
 * and leaves them, so the dialog says which.
 */
export function DeleteSkillDialog({ skill }: { skill: SkillRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [refusal, setRefusal] = useState("");
  const blockers = skillBlockers(skill.usage);
  const roadmaps = skill.roles.map((r) => `${r.name} (weight ${r.weight})`).join(", ");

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
            {blockers.length ? `The database will refuse: ${blockers.join(", ")}.` : "Nothing in use points at it, so it can be deleted for good."}
          </DialogDescription>
        </DialogHeader>
        {blockers.length === 0 && (skill.roles.length > 0 || skill.courses > 0) ? (
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            {skill.roles.length > 0 ? (
              <p>
                It is on {roadmaps}. Deleting it takes it off {skill.roles.length === 1 ? "that roadmap" : "those roadmaps"}, so the weights there will no longer add up to 100: fix them in{" "}
                <Link href="/admin/roles" className="underline underline-offset-3 hover:text-foreground">
                  Roles &amp; weights
                </Link>
                .
              </p>
            ) : null}
            {skill.courses > 0 ? <p>{skill.courses === 1 ? "One course map loses" : `${skill.courses} course maps lose`} it too.</p> : null}
          </div>
        ) : null}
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
