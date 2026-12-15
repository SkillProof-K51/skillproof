import { InfoIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/portal/PageHeader";
import { CurriculumGapTables } from "@/components/reports/CurriculumGapTables";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/account";
import { getCurriculumGap } from "@/lib/curriculum-gap-report";

export const metadata: Metadata = { title: "Curriculum gap · SkillProof Portal" };

/**
 * Module 1's graded report (PR B): where employer demand (job-ad weights) is not covered by any
 * mapped faculty course. Every number is computed in lib/curriculum-gap.ts (AGENTS.md rule 2).
 */
export default async function ReportsCurriculumGapPage() {
  await requireAccount(["admin", "coordinator"]);
  const report = await getCurriculumGap();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Curriculum gap"
        description={`Where employer demand is not covered by the mapped courses, biggest gaps first. Demand is each skill’s job-ad weight; coverage is the union of skills taught across ${report.courseCount} mapped ${report.courseCount === 1 ? "course" : "courses"}.`}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/coordinator/course-maps" />}>
            Edit course maps
          </Button>
        }
      />
      <CurriculumGapTables report={report} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        A skill counts as covered for a role when at least one mapped course teaches it, and is counted once even when several courses teach it. A role&rsquo;s gap is the share of its job-ad weight not yet mapped to a course: 0% means every skill is covered, 100% means none are.
      </p>
    </div>
  );
}
