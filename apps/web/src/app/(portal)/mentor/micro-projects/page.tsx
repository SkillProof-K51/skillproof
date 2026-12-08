import type { Metadata } from "next";

import { MentorApplicationsWorkspace } from "@/components/micro-projects/MentorApplicationsWorkspace";
import { requireAccount } from "@/lib/account";
import { getMentorApplications, getMentorDeliverables, getMentorMicroProjects } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Micro-projects · SkillProof Portal" };

/** A mentor reviews applicants and rates student hand-ins. */
export default async function MentorMicroProjectsPage() {
  const account = await requireAccount(["mentor"]);
  const projects = await getMentorMicroProjects(account.id);
  const [applications, deliverables] = await Promise.all([
    getMentorApplications(account.id, projects),
    getMentorDeliverables(account.id),
  ]);

  return <MentorApplicationsWorkspace projects={projects} applications={applications} deliverables={deliverables} />;
}
