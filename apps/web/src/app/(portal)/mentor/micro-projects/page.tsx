import type { Metadata } from "next";

import { MentorApplicationsWorkspace } from "@/components/micro-projects/MentorApplicationsWorkspace";
import { MicroProjectsTable } from "@/components/micro-projects/MicroProjectsTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { requireAccount } from "@/lib/account";
import { getMentorCompanyName } from "@/lib/company";
import { getMentorApplications, getMentorDeliverables, getMentorMicroProjects } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Micro-projects · SkillProof Portal" };

/** A mentor's micro-projects (the briefs their company gave them), then the students who applied and their hand-ins. */
export default async function MentorMicroProjectsPage() {
  const account = await requireAccount(["mentor"]);
  const [projects, company] = await Promise.all([getMentorMicroProjects(account.id), getMentorCompanyName(account.id)]);
  const [applications, deliverables] = await Promise.all([
    getMentorApplications(account.id, projects),
    getMentorDeliverables(account.id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Micro-projects"
        description={`${company ? `Briefs ${company} gave you to mentor. ` : ""}Accept the students who apply, then rate their hand-ins: 3 out of 5 or more verifies the skill.`}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Your micro-projects</h2>
        <MicroProjectsTable projects={projects} showMentor={false} emptyText="No micro-projects yet. Your company writes a brief and gives it to you to mentor." />
      </section>
      <MentorApplicationsWorkspace applications={applications} deliverables={deliverables} />
    </div>
  );
}
