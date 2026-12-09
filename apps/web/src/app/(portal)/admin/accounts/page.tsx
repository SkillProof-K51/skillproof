import { InfoIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { AccountsTabs, type AccountsView } from "@/components/admin/AccountsTabs";
import { PageHeader } from "@/components/portal/PageHeader";
import { requireAccount } from "@/lib/account";
import { getAccounts, type Accounts } from "@/lib/accounts";

export const metadata: Metadata = { title: "Accounts · SkillProof Portal" };

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });

/** Adds the date each account joined, formatted once here on the server. */
function withJoined(accounts: Accounts): AccountsView {
  const add = <T extends { createdAt: string }>(rows: T[]) => rows.map((r) => ({ ...r, joined: DATE.format(new Date(r.createdAt)) }));
  return {
    companies: add(accounts.companies),
    mentors: add(accounts.mentors),
    coordinators: add(accounts.coordinators),
    students: add(accounts.students),
    admins: add(accounts.admins),
  };
}

/** Everyone who has an account, whatever their status (shared core). Approving stays on Approvals. */
export default async function AccountsPage() {
  await requireAccount(["admin"]);
  const accounts = withJoined(await getAccounts());
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Accounts"
        description="Everyone who has registered: companies, their mentors, coordinators, students and admins. Newest first."
      />
      <AccountsTabs accounts={accounts} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        To approve or reject a company, mentor or coordinator, use Approvals. A mentor belongs to the company whose join code they used.
      </p>
    </div>
  );
}
