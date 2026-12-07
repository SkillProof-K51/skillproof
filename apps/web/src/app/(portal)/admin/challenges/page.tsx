import { PlusIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { ChallengesTable } from "@/components/challenges/ChallengesTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/account";
import { getChallenges } from "@/lib/challenges";

export const metadata: Metadata = { title: "Challenges · SkillProof Portal" };

/** Module 3's add / update / delete: every challenge, its status and how often it's been answered. */
export default async function ChallengesPage() {
  await requireAccount(["admin"]);
  const challenges = await getChallenges();
  const live = challenges.filter((c) => c.status === "live").length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Challenges"
        description={`${live} live, ${challenges.length - live} draft or retired. A challenge goes live only once the grader proves it: its answer scores 100 and its starting code fails.`}
        actions={
          <Button nativeButton={false} render={<Link href="/admin/challenges/new" />}>
            <PlusIcon /> New challenge
          </Button>
        }
      />
      <ChallengesTable challenges={challenges} />
    </div>
  );
}
