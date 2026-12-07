"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { FormState } from "@/lib/auth-rules";
import { saveChallenge } from "@/lib/challenge-actions";
import { MODES, type ChallengeFormValues, type Mode } from "@/lib/challenge-form";
import type { SkillOption } from "@/lib/challenges";

import { TextBox, TextInput } from "./FormBits";
import { KeyFields } from "./KeyFields";

type Props = { initial: ChallengeFormValues; skills: SkillOption[]; isNew: boolean };

/**
 * Add or edit a challenge (Module 3). The fields under "Answer key" follow how the student answers.
 * Saving keeps it a draft; Go live (beside it) proves it with the real grader.
 */
export function ChallengeForm({ initial, skills, isNew }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveChallenge, {});
  const [mode, setMode] = useState<Mode>(initial.mode);
  const values = { ...initial, ...(state.values as Partial<ChallengeFormValues> | undefined), ordered: initial.ordered } as ChallengeFormValues;
  const e = (state.errors ?? {}) as Partial<Record<keyof ChallengeFormValues, string>>;
  const fixedLanguage = mode === "run" ? "javascript" : mode === "query" ? "sql" : null;

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="existing" value={isNew ? "no" : "yes"} />
      {isNew ? null : <input type="hidden" name="id" value={initial.id} />}
      <Card>
        <CardHeader>
          <CardTitle>What the student sees</CardTitle>
          <CardDescription>The task, the code and the time it takes.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput name="id" label="Id" defaultValue={values.id} disabled={!isNew} error={e.id} description={isNew ? "Lower case and dashes, e.g. js-basket-total. It can't change later." : "Fixed once saved: answers and links point at it."} />
            <Field data-invalid={e.skill_id ? true : undefined}>
              <FieldLabel>Skill</FieldLabel>
              <Select name="skill_id" items={skills} defaultValue={values.skill_id || null}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pick a skill" />
                </SelectTrigger>
                <SelectContent>
                  {skills.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {e.skill_id ? <FieldError>{e.skill_id}</FieldError> : null}
            </Field>
          </div>
          <Field data-invalid={e.mode ? true : undefined}>
            <FieldLabel>How the student answers</FieldLabel>
            <Select name="mode" items={MODES} value={mode} onValueChange={(m) => m && setMode(m as Mode)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem_8rem]">
            <TextInput name="title" label="Title" defaultValue={values.title} error={e.title} />
            {fixedLanguage ? (
              <TextInput name="language" label="Language" value={fixedLanguage} readOnly />
            ) : (
              <TextInput name="language" label="Language" defaultValue={values.language} placeholder="php" error={e.language} />
            )}
            <TextInput name="minutes" label="Minutes" inputMode="numeric" defaultValue={values.minutes} error={e.minutes} />
          </div>
          <TextBox name="task" label="Task" rows={2} defaultValue={values.task} error={e.task} description="What to do, in a sentence or two." />
          <TextBox
            name="code"
            label={mode === "explain" ? "Code to explain (may be empty for a concept question)" : mode === "query" ? "The tables (as comments) and the query with the bug" : "The code, with the bug"}
            code
            rows={8}
            defaultValue={values.code}
            error={e.code}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Answer key</CardTitle>
          <CardDescription>Only the grader reads this. Go live proves it before students see the challenge.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <KeyFields key={mode} mode={mode} values={values} errors={e} />
          <TextInput name="hint" label="Hint after a miss" defaultValue={values.hint} error={e.hint} description="A nudge, never the answer." />
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Add as a draft" : "Save"}
        </Button>
        {state.message ? (
          <p role="status" className={state.tone === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
