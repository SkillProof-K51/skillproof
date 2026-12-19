"use client";

import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { saveCourse } from "@/lib/course-actions";
import type { CourseErrors } from "@/lib/course-form";

type Props = { course?: { code: string; name: string } };

/**
 * Add a course (no `course`) or edit its code and name. The rules live in lib/course-form.ts:
 * the server action checks them again and sends back a message per field. Correcting a course code
 * updates its skill mappings automatically (`on update cascade`).
 */
export function CourseDialog({ course }: Props) {
  const isNew = !course;
  const router = useRouter();
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<CourseErrors>({});
  const [failure, setFailure] = useState("");
  const [code, setCode] = useState(course?.code ?? "");
  const [name, setName] = useState(course?.name ?? "");

  function toggle(next: boolean) {
    setOpen(next);
    if (!next) return;
    setErrors({});
    setFailure("");
    setCode(course?.code ?? "");
    setName(course?.name ?? "");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const r = await saveCourse(course ? course.code : null, { code, name });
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
            <PlusIcon /> New course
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
            <DialogTitle>{isNew ? "New course" : `Edit ${course.code}`}</DialogTitle>
            <DialogDescription>
              {isNew
                ? "Add a faculty course, then pick the skills it teaches."
                : "Update the course name or correct its code. Its mapped skills move with the code."}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={errors.code ? true : undefined}>
            <FieldLabel htmlFor={`${fieldId}-code`}>Course code</FieldLabel>
            <Input
              id={`${fieldId}-code`}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setErrors((e) => ({ ...e, code: undefined }));
              }}
              placeholder="BITM2113"
              autoComplete="off"
              className="font-mono"
              aria-invalid={errors.code ? true : undefined}
            />
            {errors.code ? (
              <FieldError>{errors.code}</FieldError>
            ) : (
              <FieldDescription>
                {isNew ? "4 to 12 capital letters and digits, with no spaces." : "Correcting this updates its skill mappings automatically."}
              </FieldDescription>
            )}
          </Field>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={`${fieldId}-name`}>Course name</FieldLabel>
            <Input
              id={`${fieldId}-name`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((e) => ({ ...e, name: undefined }));
              }}
              placeholder="Web Application Development"
              autoComplete="off"
              aria-invalid={errors.name ? true : undefined}
            />
            {errors.name ? <FieldError>{errors.name}</FieldError> : null}
          </Field>
          {failure ? (
            <p role="alert" className="text-sm text-destructive">
              {failure}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : isNew ? "Add course" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
