import { demoProjectJourney } from "./demo/project-journey";
import { demoPassport } from "./demo/passport";
import { isTestMode } from "./testMode";
import { verificationDecision, verificationScore } from "./verification";
import { supabase } from "./supabase";

export type StudentProjectJourney = {
  applicationId: string;
  projectId: string;
  projectTitle: string;
  applicationStatus: "applied" | "accepted" | "rejected" | "withdrawn" | "completed";
  deliverables: { id: string; attempt: number; link: string; reflection: string; handedInAt: string; rating?: { scores: number[]; score: number; comment: string; ratedAt: string } }[];
};

export async function getStudentProjectJourney(applicationId: string): Promise<StudentProjectJourney> {
  const db = supabase();
  const { data: app, error: appError } = await db.from("applications")
    .select("id, project_id, status, micro_projects(title)").eq("id", applicationId).single()
    .overrideTypes<{ id: string; project_id: string; status: StudentProjectJourney["applicationStatus"]; micro_projects: { title: string } | null }, { merge: false }>();
  if (appError || !app) throw new Error(`Couldn’t load this application: ${appError?.message ?? "not found"}`);
  const { data, error } = await db.from("deliverables")
    .select("id, attempt, link, reflection, handed_in_at, ratings(scores, verification_score, comment, rated_at)")
    .eq("application_id", applicationId).order("attempt", { ascending: true })
    .overrideTypes<{ id: string; attempt: number; link: string; reflection: string; handed_in_at: string; ratings: { scores: number[]; verification_score: number; comment: string; rated_at: string }[] }[], { merge: false }>();
  if (error) throw new Error(`Couldn’t load hand-ins and ratings: ${error.message}`);
  return {
    applicationId: app.id, projectId: app.project_id, projectTitle: app.micro_projects?.title ?? "Project",
    applicationStatus: app.status,
    deliverables: (data ?? []).map((item) => ({
      id: item.id, attempt: item.attempt, link: item.link, reflection: item.reflection, handedInAt: item.handed_in_at,
      rating: item.ratings[0] ? { scores: item.ratings[0].scores, score: item.ratings[0].verification_score, comment: item.ratings[0].comment, ratedAt: item.ratings[0].rated_at } : undefined,
    })),
  };
}

export async function submitProjectDeliverable(applicationId: string, attempt: number, link: string, reflection: string) {
  const normalized = link.trim();
  if (!/^https:\/\//i.test(normalized)) throw new Error("Use an https:// link to your live work or public repository.");
  if (wordCount(reflection) > 150) throw new Error("Keep the reflection to 150 words or fewer.");
  const { data: userData, error: authError } = await supabase().auth.getUser();
  if (authError || !userData.user) throw new Error("Log in before handing in your work.");
  const { error } = await supabase().from("deliverables").insert({
    owner_id: userData.user.id, application_id: applicationId, attempt, link: normalized, reflection: reflection.trim(),
  });
  if (error) throw new Error(`Couldn’t save your hand-in: ${error.message}`);
}

/** The sample lifecycle is only available in TEST MODE; no application or review is stored. */
export function getProjectJourney(projectId: string) {
  if (!isTestMode || projectId !== demoProjectJourney.projectId) return null;
  const score = verificationScore(demoProjectJourney.ratings.map((item) => item.score));
  return { ...demoProjectJourney, verificationScore: score, decision: verificationDecision(score) };
}

/** Passport details sent with a demo application, derived from the Module 5 sample passport. */
export function getProjectPassportSummary() {
  if (!isTestMode) return null;
  return {
    name: demoPassport.student.name,
    pathLabel: demoPassport.student.pathLabel,
    publicLink: demoPassport.share.link,
    verifiedCount: demoPassport.skills.filter((skill) => skill.status === "verified").length,
    practisedCount: demoPassport.skills.filter((skill) => skill.status === "practised").length,
    shownCount: demoPassport.skills.filter((skill) => skill.shown).length,
    totalCount: demoPassport.skills.length,
  };
}

/** Demo actions deliberately do not submit data or call an AI service. */
export function recordDemoProjectStep(projectId: string): { recorded: false } {
  if (!isTestMode || projectId !== demoProjectJourney.projectId) {
    throw new Error("Project applications and hand-ins are not connected outside TEST MODE.");
  }
  return { recorded: false };
}

/** Word count for the mentor note and reflection limits. */
export function wordCount(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}
