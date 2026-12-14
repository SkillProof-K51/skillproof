"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CurriculumGapReport, GapSkillRow } from "@/lib/curriculum-gap";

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
              <CardTitle className="text-2xl tabular-nums">{r.totalWeight ? `${r.gapPercent}%` : "—"}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {r.totalWeight === 0 ? (
                "No roadmap skills set for this role yet."
              ) : r.missingCount === 0 ? (
                `gap — all ${r.skillsCount} roadmap skills are covered by mapped courses.`
              ) : (
                <>
                  of job-ad demand is not taught by mapped courses. {r.coveredCount} of {r.skillsCount} skills covered · {r.coveredPercent}% of the role’s weight; biggest gap: {r.skills[0]?.skill} ({r.skills[0]?.weight}).
                </>
              )}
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
