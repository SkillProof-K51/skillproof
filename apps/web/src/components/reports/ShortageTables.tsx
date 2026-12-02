import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ShortageReport } from "@/lib/shortage";

/**
 * The skill shortage report (Module 5): one card per role (its gap and where it is biggest), then
 * every role × skill, biggest shortage first. Every number comes from lib/shortage.ts.
 */
export function ShortageTables({ report }: { report: ShortageReport }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {report.roles.map((r) => (
          <Card key={r.roleId} size="sm">
            <CardHeader>
              <CardDescription>{r.role}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{r.gap}%</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              of its job-ad demand is not met by Verified students.{" "}
              {r.students ? `${r.students} student${r.students === 1 ? " aims" : "s aim"} at it; biggest gap: ${r.skills[0]?.skill}.` : "No students aim at it yet."}
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Skill</TableHead>
              <TableHead className="text-right">Demand (weight)</TableHead>
              <TableHead className="text-right">Students aiming</TableHead>
              <TableHead className="text-right">Verified</TableHead>
              <TableHead className="text-right">Practised (on the way)</TableHead>
              <TableHead className="text-right">Shortage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.biggest.map((s) => (
              <TableRow key={`${s.roleId}-${s.skill}`}>
                <TableCell>{s.role}</TableCell>
                <TableCell className="font-medium">{s.skill}</TableCell>
                <TableCell className="text-right tabular-nums">{s.weight}</TableCell>
                <TableCell className="text-right tabular-nums">{s.students}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {s.verified} <span className="text-muted-foreground">({s.verifiedShare}%)</span>
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{s.practised}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{s.shortage}</TableCell>
              </TableRow>
            ))}
            {report.biggest.length ? null : (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No roles with job-ad weights yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
