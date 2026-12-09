import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ProgrammeRow } from "@/lib/programmes";

import { DeleteProgrammeDialog } from "./DeleteProgrammeDialog";
import { ProgrammeDialog } from "./ProgrammeDialog";

/** The faculty's programmes: rename or delete a row; the page header adds one. */
export function ProgrammesTable({ programmes }: { programmes: ProgrammeRow[] }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Programme</TableHead>
            <TableHead className="text-right">Students</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {programmes.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono uppercase">{p.id}</TableCell>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell className="text-right tabular-nums">{p.students}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <ProgrammeDialog programme={{ id: p.id, name: p.name }} />
                  <DeleteProgrammeDialog programme={p} />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {programmes.length ? null : (
            <TableRow>
              <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                No programmes yet. Add the first one.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
