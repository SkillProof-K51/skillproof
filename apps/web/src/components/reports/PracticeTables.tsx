import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PracticeRow, SkillSummary } from "@/lib/practice-report";

const days = (d: number | null) => (d === null ? "—" : d === 0 ? "same day" : `${d} day${d === 1 ? "" : "s"}`);

/** The practice report's two tables: each skill across students, then each student in each skill. */
export function PracticeTables({ summary, rows }: { summary: SkillSummary[]; rows: PracticeRow[] }) {
  if (!rows.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No practice yet</CardTitle>
          <CardDescription>The report fills in as students answer challenges in the app.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Skill</TableHead>
              <TableHead className="text-right">Students</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead className="text-right">Pass rate</TableHead>
              <TableHead className="text-right">Average score</TableHead>
              <TableHead className="text-right">Practised</TableHead>
              <TableHead className="text-right">Typical days to Practised</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.map((s) => (
              <TableRow key={s.skill}>
                <TableCell className="font-medium">{s.skill}</TableCell>
                <TableCell className="text-right tabular-nums">{s.students}</TableCell>
                <TableCell className="text-right tabular-nums">{s.attempts}</TableCell>
                <TableCell className="text-right tabular-nums">{s.passRate}%</TableCell>
                <TableCell className="text-right tabular-nums">{s.averageScore}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {s.practised} of {s.students}
                </TableCell>
                <TableCell className="text-right tabular-nums">{days(s.medianDays)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Skill</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead className="text-right">Pass rate</TableHead>
              <TableHead className="text-right">Average score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Days to Practised</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={`${r.student_id}-${r.skill_id}`}>
                <TableCell className="font-medium">{r.student}</TableCell>
                <TableCell>{r.skill}</TableCell>
                <TableCell className="text-right tabular-nums">{r.attempts}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.pass_rate}% <span className="text-muted-foreground">({r.passed})</span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{r.average_score}</TableCell>
                <TableCell>
                  {r.status === "not_yet" ? <Badge variant="outline">Practising</Badge> : <Badge variant="success">{r.status === "verified" ? "Verified" : "Practised"}</Badge>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{days(r.days_to_practised)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
