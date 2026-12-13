import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PracticeRow, PracticeTotals, SkillSummary } from "@/lib/practice-report";

const days = (d: number | null) => (d === null ? "—" : d === 0 ? "same day" : `${d} day${d === 1 ? "" : "s"}`);
const statusBadge = { not_yet: <Badge variant="outline">Practising</Badge>, practised: <Badge variant="success">Practised</Badge>, verified: <Badge variant="success">Verified</Badge> };

/** The practice report: four totals, each skill across students, then each student's skills. */
export function PracticeTables({ totals, summary, rows }: { totals: PracticeTotals; summary: SkillSummary[]; rows: PracticeRow[] }) {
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
  const byStudent = [...rows].sort((a, b) => a.student.localeCompare(b.student) || a.skill.localeCompare(b.skill));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Students practising" value={totals.students} />
        <Tile label="Challenge attempts" value={totals.attempts} />
        <Tile label="Pass rate" value={`${totals.passRate}%`} note="scored 70 or more" />
        <Tile label="Reached Practised" value={`${totals.practised} of ${totals.pairs}`} note="student × skill" />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">By skill</h2>
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Skill</TableHead>
                <TableHead className="text-right">Students</TableHead>
                <TableHead className="text-right">Attempts</TableHead>
                <TableHead className="w-1/4">Pass rate</TableHead>
                <TableHead className="text-right">Average score</TableHead>
                <TableHead className="text-right">Reached Practised</TableHead>
                <TableHead className="text-right">Usually takes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.map((s) => (
                <TableRow key={s.skill}>
                  <TableCell className="font-medium">{s.skill}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.students}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.attempts}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="w-10 text-right tabular-nums">{s.passRate}%</span>
                      <Meter value={s.passRate} label={`${s.skill}: pass rate ${s.passRate}%`} className="max-w-32" />
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.averageScore}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.practised} of {s.students}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{days(s.medianDays)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">By student</h2>
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Skill</TableHead>
                <TableHead className="text-right">Passed</TableHead>
                <TableHead className="text-right">Average score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Took</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {byStudent.map((r, i) => (
                <TableRow key={`${r.student_id}-${r.skill_id}`}>
                  {/* The name only on a student's first row, so their skills read as one group. */}
                  <TableCell className="font-medium">{byStudent[i - 1]?.student_id === r.student_id ? "" : r.student}</TableCell>
                  <TableCell>{r.skill}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.passed} of {r.attempts} <span className="text-muted-foreground">· {r.pass_rate}%</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.average_score}</TableCell>
                  <TableCell>{statusBadge[r.status]}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{days(r.days_to_practised)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="flex items-baseline gap-2">
          <span className="text-2xl tabular-nums">{value}</span>
          {note ? <span className="text-xs font-normal text-muted-foreground">{note}</span> : null}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
