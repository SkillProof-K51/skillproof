"use client";

import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveRole } from "@/lib/role-actions";
import type { RoleErrors } from "@/lib/role-form";
import { skillIdFromName } from "@/lib/skill-form";

type Props = { role?: { id: string; name: string; description: string } };

/**
 * Add a role (no `role`) or edit one. The rules are lib/role-form.ts's: the server action checks them
 * and sends back a message per field. An existing role keeps its id: students and roadmaps point at it.
 * A new role starts with an empty roadmap, so the admin lands on its roadmap to fill it.
 */
export function RoleDialog({ role }: Props) {
  const isNew = !role;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<RoleErrors>({});
  const [failure, setFailure] = useState("");
  const [name, setName] = useState(role?.name ?? "");
  const [id, setId] = useState(role?.id ?? "");
  const [idTyped, setIdTyped] = useState(false);

  function toggle(next: boolean) {
    setOpen(next);
    if (!next) return;
    setErrors({});
    setFailure("");
    setName(role?.name ?? "");
    setId(role?.id ?? "");
    setIdTyped(false);
  }

  function changeName(value: string) {
    setName(value);
    if (isNew && !idTyped) setId(skillIdFromName(value)); // a first guess, until the id is typed by hand
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const description = String(new FormData(e.currentTarget).get("description") ?? "");
    start(async () => {
      const r = await saveRole(isNew, { id, name, description });
      if (r.ok) {
        toast.success(r.message);
        setOpen(false);
        if (r.id) router.push(`/admin/roles/${r.id}`);
        else router.refresh();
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
            <PlusIcon /> New role
          </>
        ) : (
          <>
            <PencilSimpleIcon /> Edit
          </>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isNew ? "New role" : `Edit ${role.name}`}</DialogTitle>
            <DialogDescription>
              {isNew ? "Students can pick it as soon as you add it. Next you give it a roadmap." : "Change the name or the description. The id stays."}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="role-name">Name</FieldLabel>
            <Input id="role-name" value={name} onChange={(e) => changeName(e.target.value)} autoComplete="off" aria-invalid={errors.name ? true : undefined} />
            {errors.name ? <FieldError>{errors.name}</FieldError> : null}
          </Field>
          <Field data-invalid={errors.id ? true : undefined}>
            <FieldLabel htmlFor="role-id">Id</FieldLabel>
            <Input
              id="role-id"
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setIdTyped(true);
              }}
              disabled={!isNew}
              autoComplete="off"
              className="font-mono"
              aria-invalid={errors.id ? true : undefined}
            />
            {errors.id ? (
              <FieldError>{errors.id}</FieldError>
            ) : (
              <FieldDescription>{isNew ? "Lower case, digits and underscores, like web_developer. It can’t change later." : "Fixed: students and roadmaps point at it."}</FieldDescription>
            )}
          </Field>
          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="role-description">Description (optional)</FieldLabel>
            <Textarea id="role-description" name="description" rows={3} defaultValue={role?.description} aria-invalid={errors.description ? true : undefined} />
            {errors.description ? <FieldError>{errors.description}</FieldError> : null}
          </Field>
          {failure ? (
            <p role="alert" className="text-sm text-destructive">
              {failure}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : isNew ? "Add role" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
