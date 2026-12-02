import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChallengeActions } from "@/components/challenges/ChallengeActions";
import { ChallengeForm } from "@/components/challenges/ChallengeForm";
import { ChallengeStatusBadge } from "@/components/challenges/StatusBadge";
import { PageHeader } from "@/components/portal/PageHeader";
import { requireAccount } from "@/lib/account";
import { toFormValues } from "@/lib/challenge-form";
import { getChallenge, getSkillOptions } from "@/lib/challenges";

export const metadata: Metadata = { title: "Challenge · SkillProof Portal" };

/** One challenge: prove it, take it off, ask the AI for a variant, or edit it (an edit unproves it). */
export default async function ChallengePage({ params }: PageProps<"/admin/challenges/[id]">) {
  await requireAccount(["admin"]);
  const { id } = await params;
  const [found, skills] = await Promise.all([getChallenge(id), getSkillOptions()]);
  if (!found) notFound();
  const { challenge, key, status, attempts } = found;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title={challenge.title}
        description={`${attempts} answer${attempts === 1 ? "" : "s"} so far.${status === "live" ? " Saving a change takes it back to draft until it is proven again." : ""}`}
        actions={<ChallengeStatusBadge status={status} />}
      />
      <ChallengeActions id={challenge.id} title={challenge.title} status={status} attempts={attempts} />
      <ChallengeForm key={challenge.id} initial={toFormValues(challenge, key)} skills={skills} isNew={false} />
    </div>
  );
}
