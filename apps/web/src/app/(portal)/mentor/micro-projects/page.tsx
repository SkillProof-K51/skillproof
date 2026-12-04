import type { Metadata } from "next";

import { MentorMicroProjectsManager } from "@/components/micro-projects/MentorMicroProjectsManager";
import { PageHeader } from "@/components/portal/PageHeader";
import { requireAccount } from "@/lib/account";
import { getMentorApplications, getMentorMicroProjects, getMicroProjectSkills } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Micro-projects · SkillProof Portal" };

/** A mentor manages projects and decides incoming applications. */
export default async function MentorMicroProjectsPage() {
  const account = await requireAccount(["mentor"]);
  const projects = await getMentorMicroProjects(account.id);
  const [skills, applications] = await Promise.all([
    getMicroProjectSkills(),
    getMentorApplications(account.id, projects),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Micro-projects"
        description="Create projects, choose the skills they need, manage applications, and open or close them for students."
      />
      <MentorMicroProjectsManager projects={projects} skills={skills} applications={applications} />
    </div>
  );
}
