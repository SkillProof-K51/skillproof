import { Badge } from "@/components/ui/badge";
import type { ChallengeStatus } from "@/lib/challenges";

/** live = students see it (proven) · draft = being written or AI-drafted · retired = off for good. */
export function ChallengeStatusBadge({ status }: { status: ChallengeStatus }) {
  if (status === "live") return <Badge variant="success">Live</Badge>;
  if (status === "draft") return <Badge variant="warning">Draft</Badge>;
  return <Badge variant="outline">Retired</Badge>;
}
