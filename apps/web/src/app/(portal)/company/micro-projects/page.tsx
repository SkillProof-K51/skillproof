import type { Metadata } from "next";
import Link from "next/link";

import { MicroProjectsTable } from "@/components/micro-projects/MicroProjectsTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/account";
import { getMentors, getMyCompany } from "@/lib/company";
import { getCompanyMicroProjects } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Micro-projects · SkillProof Portal" };

/** Company view of its mentor-assigned micro-project briefs. */
export default async function CompanyMicroProjectsPage() {
  const account = await requireAccount(["company"]);
  const company = await getMyCompany(account.id);
  if (!company) throw new Error("Your company's details are missing. Contact the admin.");
  const mentors = await getMentors(company.id);
  const projects = await getCompanyMicroProjects(mentors.map((mentor) => mentor.id));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Micro-projects"
        description="Short, real briefs your mentors run. A student's work, rated 3 out of 5 or more, verifies the skills it checks."
        actions={<><Button variant="outline" nativeButton={false} render={<Link href="/company/reports/completion" />}>Completion report</Button><Button nativeButton={false} render={<Link href="/company/micro-projects/new" />}>+ New micro-project</Button></>}
      />
      <section className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Students can apply only once every skill a project checks is Practised — so every applicant has passed 3 challenges in each.</p>
        <MicroProjectsTable projects={projects} mentors={mentors} showMentor manageCompany />
      </section>
    </div>
  );
}
