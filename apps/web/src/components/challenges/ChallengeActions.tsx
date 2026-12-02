"use client";

import { CheckCircleIcon, SparkleIcon, XCircleIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteChallenge, goLive, setChallengeStatus, suggestVariant, type ActionResult } from "@/lib/challenge-actions";
import type { ChallengeStatus } from "@/lib/challenges";

type Props = { id: string; title: string; status: ChallengeStatus; attempts: number };

/**
 * What an admin can do with a saved challenge: prove it and go live, take it off (draft / retire),
 * ask the AI for a variant, or delete it (only while nobody has answered it).
 */
export function ChallengeActions({ id, title, status, attempts }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [proof, setProof] = useState<ActionResult["checks"]>();

  const run = (fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
      after?.(r);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {status !== "live" ? (
          <Button disabled={pending} onClick={() => run(() => goLive(id), (r) => setProof(r.checks))}>
            <CheckCircleIcon /> Prove and go live
          </Button>
        ) : (
          <>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setChallengeStatus(id, "draft"))}>
              Move to draft
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setChallengeStatus(id, "retired"))}>
              Retire
            </Button>
          </>
        )}
        <Button variant="outline" disabled={pending} onClick={() => run(() => suggestVariant(id), (r) => r.id && router.push(`/admin/challenges/${r.id}`))}>
          <SparkleIcon /> Suggest a variant (AI)
        </Button>
        <Dialog>
          <DialogTrigger render={<Button variant="ghost" disabled={pending} />}>Delete</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete “{title}”?</DialogTitle>
              <DialogDescription>
                {attempts
                  ? `${attempts} answers point at it, so the database will refuse. Retire it instead: students stop seeing it and their passes stay.`
                  : "Nobody has answered it yet. It and its answer key are removed for good."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <DialogClose render={<Button variant="destructive" onClick={() => run(() => deleteChallenge(id))} />}>Delete</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {proof?.length ? (
        <Card size="sm">
          <CardContent>
            <ul className="flex flex-col gap-1 text-sm">
              {proof.map((c) => (
                <li key={c.label} className="flex items-start gap-2">
                  {c.passed ? <CheckCircleIcon weight="fill" className="mt-0.5 shrink-0 text-status-verified-fg" /> : <XCircleIcon weight="fill" className="mt-0.5 shrink-0 text-destructive" />}
                  <span>
                    {c.label}
                    {c.detail ? <span className="text-muted-foreground"> — {c.detail}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
