import type { Metadata } from "next";

import { CompanyMicroProjectForm } from "@/components/micro-projects/CompanyMicroProjectForm";
import { requireAccount } from "@/lib/account";
import { getMentors, getMyCompany } from "@/lib/company";
import { getMicroProjectSkills } from "@/lib/micro-projects";

export const metadata: Metadata = { title: "New micro-project · SkillProof Portal" };

export default async function NewCompanyMicroProjectPage() {
  const account = await requireAccount(["company"]);
  const company = await getMyCompany(account.id);
  if (!company) throw new Error("Your company's details are missing. Contact the admin.");
  const [mentors, skills] = await Promise.all([getMentors(company.id), getMicroProjectSkills()]);
  return <CompanyMicroProjectForm companyName={company.name} mentors={mentors} skills={skills} />;
}
