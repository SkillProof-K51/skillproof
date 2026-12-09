import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { WEIGHT_TOTAL } from "@/lib/role-weights";
import type { RoleSummary } from "@/lib/roles";

import { DeleteRoleDialog } from "./DeleteRoleDialog";
import { RoleDialog } from "./RoleDialog";

/** Every role with its weight total: one that doesn't add up to 100 says so here. */
export function RolesTable({ roles }: { roles: RoleSummary[] }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead className="text-right">Skills</TableHead>
            <TableHead>Weights</TableHead>
            <TableHead className="text-right">Students aiming</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Edit</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <Link href={`/admin/roles/${r.id}`} className="font-medium hover:underline">
                  {r.name}
                </Link>
                {r.description ? <div className="text-xs text-muted-foreground">{r.description}</div> : null}
              </TableCell>
              <TableCell className="text-right tabular-nums">{r.skills}</TableCell>
              <TableCell>
                {r.skills === 0 ? <Badge variant="warning">No roadmap yet</Badge> : r.total === WEIGHT_TOTAL ? <Badge variant="success">Total {WEIGHT_TOTAL}</Badge> : <Badge variant="warning">Total {r.total}</Badge>}
              </TableCell>
              <TableCell className="text-right tabular-nums">{r.students}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/admin/roles/${r.id}`} />}>
                    Edit roadmap
                  </Button>
                  <RoleDialog role={{ id: r.id, name: r.name, description: r.description }} />
                  <DeleteRoleDialog role={r} />
                </div>
              </TableCell>
            </TableRow>
          ))}
          {roles.length ? null : (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                No roles yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
