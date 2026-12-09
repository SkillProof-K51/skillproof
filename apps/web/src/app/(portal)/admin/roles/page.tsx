import type { Metadata } from "next";

import { RolesTable } from "@/components/roles/RolesTable";
import { PageHeader } from "@/components/portal/PageHeader";
import { RoleDialog } from "@/components/roles/RoleDialog";
import { requireAccount } from "@/lib/account";
import { getRoles } from "@/lib/roles";

export const metadata: Metadata = { title: "Roles & weights · SkillProof Portal" };

/** Module 1: the roles students work towards, and how much each skill counts towards Readiness %. */
export default async function AdminRolesPage() {
  await requireAccount(["admin"]);
  const roles = await getRoles();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roles & weights"
        description="Add a role, or open one to change its skills, their order and their weights. A role's weights must add up to 100: the roadmap can't be saved until they do."
        actions={<RoleDialog />}
      />
      <RolesTable roles={roles} />
    </div>
  );
}
