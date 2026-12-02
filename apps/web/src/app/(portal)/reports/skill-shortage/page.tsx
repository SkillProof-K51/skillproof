import { InfoIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { PageHeader } from "@/components/portal/PageHeader";
import { ShortageTables } from "@/components/reports/ShortageTables";
import { requireAccount } from "@/lib/account";
import { getSkillShortage } from "@/lib/skill-shortage";

export const metadata: Metadata = { title: "Skill shortage · SkillProof Portal" };

/**
 * Module 5's report (Azim's picks, 2 Dec): where Verified skills fall short of what employers ask
 * for. Demand = Module 1's job-ad weights; supply = students aiming at the role who are Verified.
 */
export default async function ReportsSkillShortagePage() {
  await requireAccount(["admin", "coordinator"]);
  const report = await getSkillShortage();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Skill shortage"
        description="Where Verified skills fall short of what employers ask for, biggest gaps first. Demand is each skill's weight from Module 1's job ads (20 Malaysian ads per role); supply is the students aiming at the role who are Verified in it."
      />
      <ShortageTables report={report} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        Shortage = weight × the share of the role&rsquo;s students not yet Verified. A role&rsquo;s skills add up to its gap: 100 means nobody is
        Verified in anything it needs. Practised students are shown but not counted: only a mentor&rsquo;s rating (Verified) proves a skill.
      </p>
    </div>
  );
}
