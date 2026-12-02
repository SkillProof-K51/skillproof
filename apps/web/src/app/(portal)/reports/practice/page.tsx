import type { Metadata } from "next";

import { PageHeader } from "@/components/portal/PageHeader";
import { PracticeTables } from "@/components/reports/PracticeTables";
import { requireAccount } from "@/lib/account";
import { getPracticeReport, summariseBySkill } from "@/lib/practice-report";

export const metadata: Metadata = { title: "Practice report · SkillProof Portal" };

/**
 * Module 3's report (Azim, 2 Dec: for the admin and coordinators): how students practise, per
 * skill and per student — attempts, pass rate, average score, days to Practised.
 */
export default async function PracticeReportPage() {
  await requireAccount(["admin", "coordinator"]);
  const rows = await getPracticeReport();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Practice report"
        description="How students practise in the app's challenges. A pass is a score of 70 or more; Practised = 3 different challenges passed in the skill."
      />
      <PracticeTables summary={summariseBySkill(rows)} rows={rows} />
    </div>
  );
}
