import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CurriculumGapReport, GapSkillRow, RoleGap } from "@/lib/curriculum-gap";

/** The card's one line under the bar: how many roadmap skills a mapped course teaches, and the biggest gap. */
function roleLine(r: RoleGap): string {
  if (r.totalWeight === 0) return "No roadmap skills set for this role yet.";
  if (r.missingCount === 0) return `All ${r.skillsCount} skills taught by a mapped course`;
  return `${r.coveredCount} of ${r.skillsCount} skills taught · biggest gap: ${r.skills[0]?.skill ?? "—"}`;
}

function GapTable({ rows, empty }: { rows: GapSkillRow[]; empty: string }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead>Skill</TableHead>
            <TableHead className="text-right">Demand (weight)</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Taught by</TableHead>
            <TableHead className="text-right">Gap</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((s) => (
            <TableRow key={`${s.roleId}-${s.skillId}`}>
              <TableCell>{s.role}</TableCell>
              <TableCell className="font-medium">{s.skill}</TableCell>
              <TableCell className="text-right tabular-nums">{s.weight}</TableCell>
              <TableCell>
                {s.covered ? <Badge variant="success">Covered</Badge> : <Badge variant="warning">Gap</Badge>}
              </TableCell>
              <TableCell>
                {s.courses.length ? (
                  <div className="flex flex-wrap gap-1">
                    {s.courses.map((c) => (
                      <Badge key={c.code} variant="secondary" title={c.name} className="font-mono">
                        {c.code}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Not mapped yet</span>
                )}
              </TableCell>
              <TableCell className={s.gap > 0 ? "text-right font-semibold tabular-nums" : "text-right tabular-nums text-muted-foreground"}>
                {s.gap}
              </TableCell>
            </TableRow>
          ))}
          {rows.length ? null : (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}

/**
 * The curriculum gap report (Module 1, PR B): one card per role (its gap and biggest uncovered
 * skill), then every role × roadmap skill sorted biggest gap first. Every number comes from
 * lib/curriculum-gap.ts (AGENTS.md rule 2).
 */
export function CurriculumGapTables({ report }: { report: CurriculumGapReport }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {report.roles.map((r) => (
          <Card key={r.roleId} size="sm">
            <CardHeader>
              <CardDescription>{r.role}</CardDescription>
              <CardTitle className="flex items-baseline gap-2">
                <span className="text-2xl tabular-nums">{r.totalWeight ? `${r.gapPercent}%` : "—"}</span>
                {r.totalWeight ? <span className="text-sm font-normal text-muted-foreground">of demand not taught</span> : null}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {r.totalWeight ? <Meter value={r.gapPercent} label={`${r.role}: ${r.gapPercent}% of job-ad demand not taught by a mapped course`} /> : null}
              <p className="text-xs text-muted-foreground">{roleLine(r)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Tabs defaultValue="all" className="gap-4">
        <TabsList>
          <TabsTrigger value="all">All roadmap skills ({report.rows.length})</TabsTrigger>
          <TabsTrigger value="gaps">Gaps only ({report.missing.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          <GapTable rows={report.rows} empty="No roles with roadmap weights yet." />
        </TabsContent>
        <TabsContent value="gaps">
          <GapTable
            rows={report.missing}
            empty={report.rows.length ? "No gaps — every roadmap skill is taught by at least one mapped course." : "No roles with roadmap weights yet."}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
