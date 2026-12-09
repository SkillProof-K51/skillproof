"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { saveRoadmap } from "@/lib/role-actions";
import { checkWeights, scaleTo100, WEIGHT_TOTAL } from "@/lib/role-weights";
import type { RoleDetail } from "@/lib/roles";

/** A roadmap row while it is being edited: the weight stays text so it can be typed. */
type Row = { skillId: string; name: string; weight: string };

const signature = (rows: Row[]) => rows.map((r) => `${r.skillId}:${r.weight}`).join("|");

/**
 * Edit a role's roadmap: add or take off skills, put them in the order students meet them, set each
 * weight. The total is checked as you type by lib/role-weights.ts (the same check the server runs),
 * and Save stays off until the weights add up to exactly 100.
 */
export function RoadmapEditor({ role }: { role: RoleDetail }) {
  const router = useRouter();
  const saved: Row[] = role.roadmap.map((s) => ({ skillId: s.skillId, name: s.name, weight: String(s.weight) }));
  const [rows, setRows] = useState<Row[]>(saved);
  const [adding, setAdding] = useState<string | null>(null);
  const [failure, setFailure] = useState("");
  const [pending, start] = useTransition();

  const check = checkWeights(rows.map((r) => Number(r.weight)));
  const changed = signature(rows) !== signature(saved);
  const available = role.catalogue.filter((s) => !rows.some((r) => r.skillId === s.value));

  const setWeight = (i: number, weight: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, weight } : r)));
  const remove = (i: number) => setRows((rs) => rs.filter((_, j) => j !== i));
  const move = (i: number, by: -1 | 1) =>
    setRows((rs) => {
      const j = i + by;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const add = () => {
    const skill = available.find((s) => s.value === adding);
    if (!skill) return;
    setRows((rs) => [...rs, { skillId: skill.value, name: skill.label, weight: "1" }]);
    setAdding(null);
  };
  const balance = () => {
    const scaled = scaleTo100(rows.map((r) => Number(r.weight)));
    setRows((rs) => rs.map((r, i) => ({ ...r, weight: String(scaled[i]) })));
  };
  const save = () =>
    start(async () => {
      setFailure("");
      const r = await saveRoadmap(role.id, rows.map((x) => ({ skillId: x.skillId, weight: Number(x.weight) })));
      if (r.ok) {
        toast.success(r.message);
        router.refresh();
      } else {
        setFailure(r.message);
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>Skill</TableHead>
              <TableHead className="w-28 text-right">Weight</TableHead>
              <TableHead className="w-36 text-right">
                <span className="sr-only">Order and remove</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={r.skillId}>
                <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                <TableCell>
                  <div className="font-medium">{r.name}</div>
                  <div className="font-mono text-xs text-muted-foreground">{r.skillId}</div>
                </TableCell>
                <TableCell className="text-right">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={WEIGHT_TOTAL}
                    step={1}
                    value={r.weight}
                    onChange={(e) => setWeight(i, e.target.value)}
                    aria-label={`Weight for ${r.name}`}
                    className="ml-auto w-20 text-right tabular-nums"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${r.name} up`}>
                      <ArrowUpIcon />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${r.name} down`}>
                      <ArrowDownIcon />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => remove(i)} aria-label={`Take ${r.name} off the roadmap`}>
                      <XIcon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {rows.length ? null : (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  No skills on this roadmap. Add one below.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <Badge variant={check.ok ? "success" : "warning"}>
            Total {check.total} / {WEIGHT_TOTAL}
          </Badge>
          <span className="text-sm text-muted-foreground">{check.message}</span>
        </div>
        {!check.ok && rows.length > 0 ? (
          <Button type="button" variant="outline" size="sm" onClick={balance}>
            Make them add up to {WEIGHT_TOTAL}
          </Button>
        ) : null}
      </div>

      {available.length ? (
        <div className="flex items-center gap-2">
          <Select items={available} value={adding} onValueChange={(v) => setAdding(v)}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Add a skill to the roadmap" />
            </SelectTrigger>
            <SelectContent>
              {available.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" variant="outline" disabled={!adding} onClick={add}>
            <PlusIcon /> Add
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={!check.ok || !changed || pending} onClick={save}>
          {pending ? "Saving…" : "Save roadmap"}
        </Button>
        <Button type="button" variant="ghost" disabled={!changed || pending} onClick={() => setRows(saved)}>
          Discard changes
        </Button>
        {failure ? (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        ) : null}
      </div>
    </div>
  );
}
