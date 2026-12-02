import type { ComponentProps } from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Common = { name: string; label: string; description?: string; error?: string };

/** A labelled one-line input with its error underneath. */
export function TextInput({ name, label, description, error, ...input }: Common & Omit<ComponentProps<typeof Input>, "name">) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={`f-${name}`}>{label}</FieldLabel>
      <Input id={`f-${name}`} name={name} aria-invalid={error ? true : undefined} {...input} />
      {error ? <FieldError>{error}</FieldError> : description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  );
}

/** A labelled multi-line box; `code` makes it monospace (code, tests, SQL). */
export function TextBox({ name, label, description, error, code, ...area }: Common & { code?: boolean } & Omit<ComponentProps<typeof Textarea>, "name">) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={`f-${name}`}>{label}</FieldLabel>
      <Textarea id={`f-${name}`} name={name} aria-invalid={error ? true : undefined} spellCheck={!code} className={code ? "font-mono text-xs" : undefined} {...area} />
      {error ? <FieldError>{error}</FieldError> : description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  );
}
