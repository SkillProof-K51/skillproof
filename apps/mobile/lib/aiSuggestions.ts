import { FunctionsHttpError } from "@supabase/supabase-js";

import { demoMatchExplanation, demoRoadmap } from "./demo/aiSuggestions";
import type { SkillStatus } from "./fitEngine";
import type { Project } from "./projects";
import { getStudentReadiness } from "./readiness";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

type Source = "gemini" | "demo";
export type LearningStep = {
  id: string;
  name: string;
  status: SkillStatus;
  why: string;
  resource: { title: string; url: string };
};
type Roadmap = { source: Source; role: string | null; steps: LearningStep[] };
type MatchExplanation = { source: Source; sentences: [string, string] };

export function suggestionLabel(source: Source) {
  return source === "demo" ? "AI suggestion · TEST MODE mock" : "AI suggestion · Gemini";
}

async function invoke<T>(body: { kind: "roadmap" } | { kind: "match"; projectId: string }): Promise<T> {
  const { data, error } = await supabase().functions.invoke<T>("m2-suggestions", { body });
  if (error instanceof FunctionsHttpError) {
    const status = error.context.status;
    if (status === 401 || status === 403) throw new Error("Sign in as a student to see AI suggestions.");
    if (status === 404) throw new Error("This AI suggestion is unavailable right now.");
  }
  if (error || !data) throw new Error("AI suggestions are temporarily unavailable. Try again.");
  return data;
}

export async function getLearningRoadmap(): Promise<Roadmap> {
  if (!isTestMode) return invoke({ kind: "roadmap" });
  const readiness = await getStudentReadiness();
  return { source: "demo", role: readiness?.role ?? null, steps: demoRoadmap(readiness?.skills ?? []) };
}

export async function getMatchExplanation(projectId: string, skills: Project["requiredSkills"]): Promise<MatchExplanation> {
  if (isTestMode) return { source: "demo", sentences: demoMatchExplanation(skills) };
  return invoke({ kind: "match", projectId });
}
