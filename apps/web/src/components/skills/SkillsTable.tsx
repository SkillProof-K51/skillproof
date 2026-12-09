import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SkillRow } from "@/lib/skills";

import { DeleteSkillDialog } from "./DeleteSkillDialog";
import { SkillDialog } from "./SkillDialog";

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Who points at a skill, in short: the delete dialog lists everything. */
function inUse(s: SkillRow): string {
  const parts = [
    s.usage.students > 0 ? plural(s.usage.students, "student") : "",
    s.usage.projects > 0 ? plural(s.usage.projects, "project") : "",
    s.usage.challenges > 0 ? plural(s.usage.challenges, "challenge") : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Not used yet";
}

/** The skill catalogue: edit or delete a row; the page header adds one. */
export function SkillsTable({ skills }: { skills: SkillRow[] }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Skill</TableHead>
            <TableHead>On roadmaps</TableHead>
            <TableHead>In use by</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {skills.map((s) => (
            <TableRow key={s.id}>
              <TableCell>
                <div className="font-medium">{s.name}</div>
                <div className="font-mono text-xs text-muted-foreground">{s.id}</div>
                {s.description ? <div className="mt-1 max-w-md text-xs whitespace-normal text-muted-foreground">{s.description}</div> : null}
              </TableCell>
              <TableCell>
                {s.roles.length ? (
                  <div className="flex flex-wrap gap-1">
                    {s.roles.map((r) => (
                      <Badge key={r.id} variant="secondary">
                        {r.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">On no roadmap</span>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{inUse(s)}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <SkillDialog skill={{ id: s.id, name: s.name, description: s.description }} />
                  <DeleteSkillDialog skill={s} />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {skills.length ? null : (
            <TableRow>
              <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                No skills yet. Add the first one.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
