import Link from "next/link";

import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MODES } from "@/lib/challenge-form";
import type { ChallengeListItem } from "@/lib/challenges";

import { ChallengeStatusBadge } from "./StatusBadge";

const modeLabel = (mode: ChallengeListItem["mode"]) => MODES.find((m) => m.value === mode)?.label.split(" · ")[0] ?? mode;

/** Every challenge, grouped by skill: open one to edit it, prove it or retire it. */
export function ChallengesTable({ challenges }: { challenges: ChallengeListItem[] }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Challenge</TableHead>
            <TableHead>Skill</TableHead>
            <TableHead>Kind</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {challenges.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <Link href={`/admin/challenges/${c.id}`} className="font-medium hover:underline">
                  {c.title}
                </Link>
                <div className="font-mono text-xs text-muted-foreground">{c.id}</div>
              </TableCell>
              <TableCell>{c.skill}</TableCell>
              <TableCell className="text-muted-foreground">{modeLabel(c.mode)}</TableCell>
              <TableCell>
                <ChallengeStatusBadge status={c.status} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{c.attempts}</TableCell>
            </TableRow>
          ))}
          {challenges.length ? null : (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                No challenges yet. Add the first one.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
