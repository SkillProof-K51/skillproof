import { InfoIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/portal/PageHeader";
import { RoadmapEditor } from "@/components/roles/RoadmapEditor";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/account";
import { getRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Roadmap · SkillProof Portal" };

/** One role's roadmap: its skills, their order and their weights (they must add up to 100). */
export default async function RolePage({ params }: PageProps<"/admin/roles/[id]">) {
  await requireAccount(["admin"]);
  const { id } = await params;
  const role = await getRole(id);
  if (!role) notFound();
  const aiming = role.students === 0 ? "No student aims at this role yet." : `${role.students} student${role.students === 1 ? "" : "s"} aim${role.students === 1 ? "s" : ""} at it: their Readiness % uses these weights.`;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title={role.name}
        description={`${role.description ? `${role.description}. ` : ""}${aiming}`}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/admin/roles" />}>
            All roles
          </Button>
        }
      />
      <RoadmapEditor key={role.id} role={role} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        The weights came from the job ads: each ad counts once for a skill, and a skill’s weight is its share of the role’s ads, out of 100. The order is the order students meet the skills.
      </p>
    </div>
  );
}
