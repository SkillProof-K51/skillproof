import type { Metadata } from "next";

import { PageHeader } from "@/components/portal/PageHeader";
import { ProgrammeDialog } from "@/components/programmes/ProgrammeDialog";
import { ProgrammesTable } from "@/components/programmes/ProgrammesTable";
import { requireAccount } from "@/lib/account";
import { getProgrammes } from "@/lib/programmes";

export const metadata: Metadata = { title: "Programmes · SkillProof Portal" };

/** Shared core: the faculty's study programmes, the list a student picks from at sign-up. */
export default async function AdminProgrammesPage() {
  await requireAccount(["admin"]);
  const programmes = await getProgrammes();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Programmes"
        description={`${programmes.length} study programmes students pick from at sign-up. A programme a student is on can't be deleted.`}
        actions={<ProgrammeDialog />}
      />
      <ProgrammesTable programmes={programmes} />
    </div>
  );
}
