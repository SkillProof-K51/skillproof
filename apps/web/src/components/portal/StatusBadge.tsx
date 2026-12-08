import { Badge } from "@/components/ui/badge";
import type { Status } from "@/lib/account";

/** An account's status in the admin's words: approved, still waiting, or turned down. */
export function StatusBadge({ status }: { status: Status }) {
  if (status === "active") return <Badge variant="success">Approved</Badge>;
  if (status === "pending") return <Badge variant="warning">Waiting</Badge>;
  return <Badge variant="destructive">Rejected</Badge>;
}
