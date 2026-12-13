import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CompanyMicroProjectForm } from "@/components/micro-projects/CompanyMicroProjectForm";
import { getMentors, getMyCompany } from "@/lib/company";
import { requireAccount } from "@/lib/account";
import { getCompanyMicroProjects, getMicroProjectSkills } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "Edit micro-project · SkillProof Portal" };

export default async function EditCompanyMicroProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireAccount(["company"]);
  const { id } = await params;
  const company = await getMyCompany(account.id);
  if (!company) throw new Error("Your company's details are missing. Contact the admin.");
  const mentors = await getMentors(company.id);
  const [projects, skills] = await Promise.all([
    getCompanyMicroProjects(mentors.map((mentor) => mentor.id)),
    getMicroProjectSkills(),
  ]);
  const project = projects.find((item) => item.id === id && item.status === "draft");
  if (!project) notFound();
  return <CompanyMicroProjectForm companyName={company.name} mentors={mentors} skills={skills} project={project} />;
}
