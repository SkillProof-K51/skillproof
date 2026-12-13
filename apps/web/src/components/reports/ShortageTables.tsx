import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RoleShortage, ShortageReport } from "@/lib/shortage";

const aiming = (n: number) => `${n} student${n === 1 ? "" : "s"} aiming`;

/**
 * The skill shortage report (Module 5): one card per role (its gap at a glance), then one tab per
 * role with its skills, biggest shortage first. Every number comes from lib/shortage.ts; the bars
 * only draw them.
 */
export function ShortageTables({ report }: { report: ShortageReport }) {
  if (!report.roles.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No roles yet</CardTitle>
          <CardDescription>The report fills in once roles have job-ad weights (Admin › Roles).</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {report.roles.map((r) => (
          <Card key={r.roleId} size="sm">
            <CardHeader>
              <CardDescription>{r.role}</CardDescription>
              <CardTitle className="flex items-baseline gap-2">
                <span className="text-2xl tabular-nums">{r.gap}%</span>
                <span className="text-sm font-normal text-muted-foreground">of demand not met</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Meter value={r.gap} label={`${r.role}: ${r.gap}% of demand not met`} />
              <p className="text-xs text-muted-foreground">
                {r.students ? aiming(r.students) : "No students aiming yet"} · biggest gap: {r.skills[0]?.skill ?? "—"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      {/* Open on the biggest gap among roles students actually aim at: an empty role's table is all dashes. */}
      <Tabs defaultValue={(report.roles.find((r) => r.students) ?? report.roles[0]).roleId} className="gap-3">
        <TabsList>
          {report.roles.map((r) => (
            <TabsTrigger key={r.roleId} value={r.roleId}>
              {r.role}
            </TabsTrigger>
          ))}
        </TabsList>
        {report.roles.map((r) => (
          <TabsContent key={r.roleId} value={r.roleId}>
            <RoleTable role={r} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}

/** One role's skills: demand, who is Verified, who is on the way, and what is left unmet. */
function RoleTable({ role }: { role: RoleShortage }) {
  // The bars rank the role's skills against its most-asked-for one, so the longest bar is the biggest gap.
  const top = Math.max(1, ...role.skills.map((s) => s.weight));
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Skill</TableHead>
            <TableHead className="text-right">Demand</TableHead>
            <TableHead className="text-right">Verified</TableHead>
            <TableHead className="text-right">Practised</TableHead>
            <TableHead className="w-1/3">Shortage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {role.skills.map((s) => (
            <TableRow key={s.skill}>
              <TableCell className="font-medium">{s.skill}</TableCell>
              <TableCell className="text-right tabular-nums">{s.weight}</TableCell>
              <TableCell className="text-right tabular-nums">{role.students ? `${s.verified} of ${role.students}` : "—"}</TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">{s.practised || "—"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <span className="w-6 text-right font-semibold tabular-nums">{s.shortage}</span>
                  <Meter value={(100 * s.shortage) / top} label={`${s.skill}: shortage ${s.shortage}`} className="max-w-48" />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
