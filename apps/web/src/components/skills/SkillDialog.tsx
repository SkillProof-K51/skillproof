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
import { saveSkill } from "@/lib/skill-actions";
import { skillIdFromName, type SkillErrors } from "@/lib/skill-form";

type Props = { skill?: { id: string; name: string; description: string } };

/**
 * Add a skill (no `skill`) or edit one. The rules are lib/skill-form.ts's: the server action checks
 * them and sends back a message per field. An existing skill keeps its id: answers, roadmaps and
 * challenges point at it.
 */
export function SkillDialog({ skill }: Props) {
  const isNew = !skill;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<SkillErrors>({});
  const [failure, setFailure] = useState("");
  const [name, setName] = useState(skill?.name ?? "");
  const [id, setId] = useState(skill?.id ?? "");
  const [idTyped, setIdTyped] = useState(false);

  function toggle(next: boolean) {
    setOpen(next);
    if (!next) return;
    setErrors({});
    setFailure("");
    setName(skill?.name ?? "");
    setId(skill?.id ?? "");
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
      const r = await saveSkill(isNew, { id, name, description });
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
            <PlusIcon /> New skill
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
            <DialogTitle>{isNew ? "New skill" : `Edit ${skill.name}`}</DialogTitle>
            <DialogDescription>
              {isNew ? "It joins the catalogue as soon as you add it. Put it on a role in Roles & weights." : "Change the name or the description. The id stays."}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="skill-name">Name</FieldLabel>
            <Input id="skill-name" value={name} onChange={(e) => changeName(e.target.value)} autoComplete="off" aria-invalid={errors.name ? true : undefined} />
            {errors.name ? <FieldError>{errors.name}</FieldError> : null}
          </Field>
          <Field data-invalid={errors.id ? true : undefined}>
            <FieldLabel htmlFor="skill-id">Id</FieldLabel>
            <Input
              id="skill-id"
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
              <FieldDescription>{isNew ? "Lower case, digits and underscores, like react_native. It can’t change later." : "Fixed: answers, roadmaps and challenges point at it."}</FieldDescription>
            )}
          </Field>
          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="skill-description">Description (optional)</FieldLabel>
            <Textarea id="skill-description" name="description" rows={3} defaultValue={skill?.description} aria-invalid={errors.description ? true : undefined} />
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
              {pending ? "Saving…" : isNew ? "Add skill" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
