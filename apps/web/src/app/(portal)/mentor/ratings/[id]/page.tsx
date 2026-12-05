import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MentorRateHandIn } from "@/components/micro-projects/MentorRateHandIn";
import { requireAccount } from "@/lib/account";
import { getMentorDeliverables } from "@/lib/micro-projects";
import { isTestMode } from "@/lib/testMode";

export const metadata: Metadata = { title: "Rate a hand-in · SkillProof Portal" };

export default async function MentorRatingPage({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireAccount(["mentor"]);
  const { id } = await params;
  const items = await getMentorDeliverables(account.id);
  const item = items.find((deliverable) => deliverable.id === id);
  if (!item) notFound();
  return <MentorRateHandIn item={item} testMode={isTestMode} />;
}
