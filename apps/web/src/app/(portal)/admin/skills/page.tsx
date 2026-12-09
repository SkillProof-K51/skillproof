import type { Metadata } from "next";

import { PageHeader } from "@/components/portal/PageHeader";
import { SkillDialog } from "@/components/skills/SkillDialog";
import { SkillsTable } from "@/components/skills/SkillsTable";
import { requireAccount } from "@/lib/account";
import { getSkills } from "@/lib/skills";

export const metadata: Metadata = { title: "Skills · SkillProof Portal" };

/** Module 1's add / update / delete: the skill catalogue every role's roadmap is built from. */
export default async function AdminSkillsPage() {
  await requireAccount(["admin"]);
  const skills = await getSkills();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Skills"
        description={`${skills.length} skills in the catalogue. A skill on a roadmap, or one that students hold, a project needs or a challenge is written for, can't be deleted.`}
        actions={<SkillDialog />}
      />
      <SkillsTable skills={skills} />
    </div>
  );
}
