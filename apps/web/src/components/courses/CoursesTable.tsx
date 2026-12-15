import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CourseRow, CourseSkill } from "@/lib/courses";

import { CourseDialog } from "./CourseDialog";
import { CourseSkillsDialog } from "./CourseSkillsDialog";
import { DeleteCourseDialog } from "./DeleteCourseDialog";

/** All faculty courses and the skills each one teaches. */
export function CoursesTable({ courses, catalogue }: { courses: CourseRow[]; catalogue: CourseSkill[] }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead>
            <TableHead>Skills taught</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {courses.map((c) => (
            <TableRow key={c.code}>
              <TableCell>
                <div className="font-mono text-xs font-medium text-muted-foreground">{c.code}</div>
                <div className="font-medium whitespace-normal">{c.name}</div>
              </TableCell>
              <TableCell>
                {c.skills.length ? (
                  <div className="flex flex-wrap gap-1">
                    {c.skills.map((s) => (
                      <Badge key={s.id} variant="secondary">
                        {s.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">No skills mapped yet</span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <CourseSkillsDialog course={c} catalogue={catalogue} />
                  <CourseDialog course={{ code: c.code, name: c.name }} />
                  <DeleteCourseDialog course={c} />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {courses.length ? null : (
            <TableRow>
              <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                No courses yet. Add the first one.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
