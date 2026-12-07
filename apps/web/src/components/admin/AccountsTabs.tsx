"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Accounts, AccountStatus } from "@/lib/accounts";

/** The dates are formatted on the server (`joined`), so client and server always agree. */
export type AccountsView = { [K in keyof Accounts]: (Accounts[K][number] & { joined: string })[] };

/** Everyone who has an account, one tab per kind. Read-only: decisions stay on Approvals. */
export function AccountsTabs({ accounts }: { accounts: AccountsView }) {
  const { companies, mentors, coordinators, students, admins } = accounts;
  return (
    <Tabs defaultValue="companies">
      <TabsList>
        <Trigger value="companies" label="Companies" count={companies.length} />
        <Trigger value="mentors" label="Mentors" count={mentors.length} />
        <Trigger value="coordinators" label="Coordinators" count={coordinators.length} />
        <Trigger value="students" label="Students" count={students.length} />
        <Trigger value="admins" label="Admins" count={admins.length} />
      </TabsList>

      <TabsContent value="companies">
        <AccountTable
          head={["Company", "SSM registration no.", "Mentors", "Status", "Joined"]}
          empty="No companies have registered yet."
          rows={companies.map((r) => [
            <Who key="who" name={r.name} sub={`${r.contactName} · ${r.email}`} />,
            <span key="ssm" className="font-mono">{r.ssmNo}</span>,
            r.mentors,
            <StatusBadge key="status" status={r.status} />,
            r.joined,
          ])}
        />
      </TabsContent>

      <TabsContent value="mentors">
        <AccountTable
          head={["Mentor", "Job title", "Company", "Joined"]}
          empty="No mentors yet. They join with an approved company's code."
          rows={mentors.map((r) => [<Who key="who" name={r.fullName} sub={r.email} />, r.jobTitle || "—", r.company || "—", r.joined])}
        />
      </TabsContent>

      <TabsContent value="coordinators">
        <AccountTable
          head={["Coordinator", "Faculty", "Status", "Joined"]}
          empty="No coordinators have registered yet."
          rows={coordinators.map((r) => [<Who key="who" name={r.fullName} sub={r.email} />, r.faculty || "—", <StatusBadge key="status" status={r.status} />, r.joined])}
        />
      </TabsContent>

      <TabsContent value="students">
        <AccountTable
          head={["Student", "Aiming at", "Programme", "Joined"]}
          empty="No students yet. They sign up in the app."
          rows={students.map((r) => [
            <Who key="who" name={r.fullName} sub={r.email} />,
            r.targetRole || "—",
            <span key="programme" className="uppercase">{r.programme || "—"}</span>,
            r.joined,
          ])}
        />
      </TabsContent>

      <TabsContent value="admins">
        <AccountTable
          head={["Admin", "Joined"]}
          empty="No admins."
          rows={admins.map((r) => [<Who key="who" name={r.fullName} sub={r.email} />, r.joined])}
        />
      </TabsContent>
    </Tabs>
  );
}

function Trigger({ value, label, count }: { value: string; label: string; count: number }) {
  return (
    <TabsTrigger value={value}>
      {label} <span className="text-muted-foreground">{count}</span>
    </TabsTrigger>
  );
}

function Who({ name, sub }: { name: string; sub: string }) {
  return (
    <>
      <div className="font-medium">{name}</div>
      <div className="text-muted-foreground">{sub}</div>
    </>
  );
}

/** approved = can sign in · waiting = on Approvals · rejected = closed. */
function StatusBadge({ status }: { status: AccountStatus }) {
  if (status === "active") return <Badge variant="success">Approved</Badge>;
  if (status === "pending") return <Badge variant="warning">Waiting</Badge>;
  return <Badge variant="destructive">Rejected</Badge>;
}

function AccountTable({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            {head.map((h) => (
              <TableHead key={h}>{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((cells, i) => (
            <TableRow key={i}>
              {cells.map((cell, j) => (
                <TableCell key={j} className={j === cells.length - 1 ? "text-muted-foreground" : undefined}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length ? null : (
            <TableRow>
              <TableCell colSpan={head.length} className="py-8 text-center text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
