"use client";

import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { saveProgramme } from "@/lib/programme-actions";
import type { ProgrammeErrors } from "@/lib/programme-form";

type Props = { programme?: { id: string; name: string } };

/**
 * Add a programme (no `programme`) or rename one. The rules are lib/programme-form.ts's: the server
 * action checks them and sends back a message per field. An existing programme keeps its code:
 * students point at it.
 */
export function ProgrammeDialog({ programme }: Props) {
  const isNew = !programme;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<ProgrammeErrors>({});
  const [failure, setFailure] = useState("");
  const [id, setId] = useState(programme?.id ?? "");
  const [name, setName] = useState(programme?.name ?? "");

  function toggle(next: boolean) {
    setOpen(next);
    if (!next) return;
    setErrors({});
    setFailure("");
    setId(programme?.id ?? "");
    setName(programme?.name ?? "");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const r = await saveProgramme(isNew, { id, name });
      if (r.ok) {
        toast.success(r.message);
        setOpen(false);
        router.refresh();
        return;
      }
      setErrors(r.errors ?? {});
      setFailure(r.errors ? "" : r.message);
    });
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger render={isNew ? <Button /> : <Button variant="ghost" size="sm" />}>
        {isNew ? (
          <>
            <PlusIcon /> New programme
          </>
        ) : (
          <>
            <PencilSimpleIcon /> Rename
          </>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isNew ? "New programme" : `Rename ${programme.id.toUpperCase()}`}</DialogTitle>
            <DialogDescription>{isNew ? "Students can pick it at sign-up as soon as you add it." : "Change the name students see. The code stays."}</DialogDescription>
          </DialogHeader>
          <Field data-invalid={errors.id ? true : undefined}>
            <FieldLabel htmlFor="programme-id">Code</FieldLabel>
            <Input
              id="programme-id"
              value={isNew ? id : id.toUpperCase()}
              onChange={(e) => setId(e.target.value)}
              disabled={!isNew}
              autoComplete="off"
              className="font-mono"
              aria-invalid={errors.id ? true : undefined}
            />
            {errors.id ? <FieldError>{errors.id}</FieldError> : <FieldDescription>{isNew ? "The faculty’s code, like BITS. It can’t change later." : "Fixed: students point at it."}</FieldDescription>}
          </Field>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="programme-name">Name</FieldLabel>
            <Input id="programme-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" aria-invalid={errors.name ? true : undefined} />
            {errors.name ? <FieldError>{errors.name}</FieldError> : <FieldDescription>The short name, like Software Development: the app shows it on the student’s profile.</FieldDescription>}
          </Field>
          {failure ? (
            <p role="alert" className="text-sm text-destructive">
              {failure}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : isNew ? "Add programme" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
