import { InfoIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { CourseDialog } from "@/components/courses/CourseDialog";
import { CoursesTable } from "@/components/courses/CoursesTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/account";
import { getCourseMaps } from "@/lib/courses";

export const metadata: Metadata = { title: "Course maps · SkillProof Portal" };

/** Module 1 (PR B): map each faculty course to the catalogue skills its outline teaches. */
export default async function CoordinatorCourseMapsPage() {
  await requireAccount(["admin", "coordinator"]);
  const { courses, catalogue } = await getCourseMaps();
  const mappedSkills = new Set(courses.flatMap((c) => c.skills.map((s) => s.id))).size;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Course maps"
        description={`${courses.length} ${courses.length === 1 ? "course" : "courses"} mapped across ${mappedSkills} distinct ${mappedSkills === 1 ? "skill" : "skills"}. Pick the skills each course teaches; the curriculum gap report reads these maps.`}
        actions={
          <>
            <Button variant="outline" nativeButton={false} render={<Link href="/reports/curriculum-gap" />}>
              Curriculum gap
            </Button>
            <CourseDialog />
          </>
        }
      />
      <CoursesTable courses={courses} catalogue={catalogue} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        Only map skills documented in a course&rsquo;s teaching plan or synopsis — unconfirmed topics should stay unmapped until the course owner verifies them, so the curriculum gap report never counts a guess.
      </p>
    </div>
  );
}
