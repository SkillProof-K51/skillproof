import type { Metadata } from "next";

import { ChallengeForm } from "@/components/challenges/ChallengeForm";
import { PageHeader } from "@/components/portal/PageHeader";
import { requireAccount } from "@/lib/account";
import { emptyChallenge } from "@/lib/challenge-form";
import { getSkillOptions } from "@/lib/challenges";

export const metadata: Metadata = { title: "New challenge · SkillProof Portal" };

/** A new challenge starts as a draft; prove it on its own page to make it live. */
export default async function NewChallengePage() {
  await requireAccount(["admin"]);
  const skills = await getSkillOptions();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="New challenge" description="It's saved as a draft. Then Prove and go live runs it through the real grader." />
      <ChallengeForm initial={emptyChallenge} skills={skills} isNew />
    </div>
  );
}
