import { Field, FieldLabel } from "@/components/ui/field";
import type { ChallengeFormValues, Mode } from "@/lib/challenge-form";

import { TextBox, TextInput } from "./FormBits";

type Props = { mode: Mode; values: ChallengeFormValues; errors: Partial<Record<keyof ChallengeFormValues, string>> };

/** The answer key's fields for one way of answering. Students never see any of these. */
export function KeyFields({ mode, values: v, errors: e }: Props) {
  if (mode === "run") {
    return (
      <>
        <TextBox name="tests" label="Hidden tests (JSON)" code rows={8} defaultValue={v.tests} error={e.tests} description='[{ "label": "Adds three items", "expr": "total([{price: 5}, {price: 7}])", "expect": 12 }] — at least 2.' />
        <TextBox name="solution" label="The fixed code" code rows={6} defaultValue={v.solution} error={e.solution} description="The proof runs it: it must pass every test." />
      </>
    );
  }
  if (mode === "query") {
    return (
      <>
        <TextBox name="setup_sql" label="Tables and rows (run first, SQLite)" code rows={8} defaultValue={v.setup_sql} error={e.setup_sql} />
        <TextBox name="solution" label="The reference query" code rows={4} defaultValue={v.solution} error={e.solution} description="The student's rows are compared with this query's rows." />
        <Field orientation="horizontal">
          <input id="f-ordered" type="checkbox" name="ordered" defaultChecked={v.ordered} className="size-4 accent-primary" />
          <FieldLabel htmlFor="f-ordered">Row order matters (the task asks for ORDER BY)</FieldLabel>
        </Field>
      </>
    );
  }
  if (mode === "pick") {
    return (
      <>
        <TextBox name="options" label="The fixes to pick from (one per line, 2 to 4)" code rows={4} defaultValue={v.options} error={e.options} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput name="bug_line" label="The buggy line's number" inputMode="numeric" defaultValue={v.bug_line} error={e.bug_line} />
          <TextInput name="fix_option" label="The right fix (1, 2, 3 or 4)" inputMode="numeric" defaultValue={v.fix_option} error={e.fix_option} />
        </div>
      </>
    );
  }
  return (
    <TextBox
      name="rubric"
      label="Rubric: what a good answer says"
      rows={5}
      defaultValue={v.rubric}
      error={e.rubric}
      description='3 or 4 lines like "40 | Says the loop stops one item early". Weights add up to 100; the AI marks each line met or not.'
    />
  );
}
