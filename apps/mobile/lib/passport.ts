import { demoPassport } from "./demo/passport";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

/** One skill on the passport, with what proves its status. */
export type PassportSkill = {
  /** The skill's id in the catalogue (`javascript`, `html_css`). */
  id: string;
  skill: string;
  status: "practised" | "verified";
  /** What proves it: a micro-project a mentor rated (Verified, Module 4) or the challenges passed (Practised, Module 3). */
  evidence: { kind: "project"; project: string; rating: number; outOf: number } | { kind: "challenges"; passed: number; best: number };
  /** On the public passport — the student chooses, skill by skill. A new skill is shown until they hide it. */
  shown: boolean;
};

/** What the Passport tab displays (Module 5). Statuses come from Modules 3 and 4; Module 5 only reads them. */
export type PassportData = {
  student: { name: string; pathLabel: string };
  /** Verified first, then Practised, newest first within each. */
  skills: PassportSkill[];
  /** The role's roadmap skills in order (Module 2) — one badge each, locked until Practised. */
  roadmap: string[];
  /**
   * isPublic = anyone with the link can open the passport. `link` is the address to show (no
   * https://), `url` the one to open; both null until the first time the passport goes public.
   */
  share: { isPublic: boolean; link: string | null; url: string | null };
};

// ─── real data ────────────────────────────────────────────────────────────────────────────────

const failed = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`Couldn’t ${what}: ${e.message}`);
};

async function studentId(): Promise<string> {
  const { data, error } = await supabase().auth.getUser();
  if (error || !data.user) throw new Error("Log in to see your passport.");
  return data.user.id;
}

/** The public page's address on the web portal: /p/<slug>. */
function shareAddress(slug: string): { link: string; url: string } {
  const portal = process.env.EXPO_PUBLIC_PORTAL_URL;
  if (!portal) throw new Error("Missing EXPO_PUBLIC_PORTAL_URL — copy it from apps/mobile/.env.example to .env");
  const url = `${portal.replace(/\/+$/, "")}/p/${slug}`;
  return { url, link: url.replace(/^https?:\/\//, "") };
}

type SkillRow = {
  skill_id: string;
  skill: string;
  status: "practised" | "verified";
  shown: boolean;
  passed: number;
  best: number;
  projects: { title: string; rating: number; out_of: number; link: string | null }[];
};

/** A rated project proves more than challenges, so it is the evidence shown when there is one. */
function toSkill(r: SkillRow): PassportSkill {
  const project = r.projects[0];
  return {
    id: r.skill_id,
    skill: r.skill,
    status: r.status,
    shown: r.shown,
    evidence: project
      ? { kind: "project", project: project.title, rating: project.rating, outOf: project.out_of }
      : { kind: "challenges", passed: r.passed, best: r.best },
  };
}

/**
 * The student's passport: their proven skills with evidence (the database's passport_skills(),
 * the one place that sums it up — rule 2), their roadmap and their link.
 */
export async function getPassportData(): Promise<PassportData | null> {
  if (isTestMode) return demoPassport;
  const db = supabase();
  const me = await studentId();
  const [profile, student, skills, link] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", me).maybeSingle<{ full_name: string }>(),
    db.from("student_profiles").select("job_role_id, job_roles(name)").eq("id", me).maybeSingle<{ job_role_id: string | null; job_roles: { name: string } | null }>(),
    db.rpc("passport_skills", { p_student: me }),
    db.from("share_links").select("slug, is_public").eq("student_id", me).maybeSingle<{ slug: string; is_public: boolean }>(),
  ]);
  failed("load your profile", profile.error);
  failed("load your target role", student.error);
  failed("load your skills", skills.error);
  failed("load your link", link.error);
  if (!profile.data || !student.data) return null; // not a student account

  let roadmap: string[] = [];
  if (student.data.job_role_id) {
    const steps = await db
      .from("job_role_skills")
      .select("position, skills(name)")
      .eq("job_role_id", student.data.job_role_id)
      .order("position");
    failed("load your roadmap", steps.error);
    roadmap = ((steps.data ?? []) as unknown as { skills: { name: string } | null }[]).flatMap((s) => (s.skills ? [s.skills.name] : []));
  }

  const role = student.data.job_roles?.name;
  return {
    student: { name: profile.data.full_name, pathLabel: role ? `${role} path` : "No target role yet" },
    skills: ((skills.data ?? []) as SkillRow[]).map(toSkill),
    roadmap,
    share: link.data
      ? { isPublic: link.data.is_public, ...shareAddress(link.data.slug) }
      : { isPublic: false, link: null, url: null },
  };
}

/** A badge on the passport: one skill and how far it has come. */
export type PassportBadge = { skill: string; status: PassportSkill["status"] | "not_yet" };

/** One badge per roadmap skill in roadmap order, then any proven skill that isn't on the roadmap. */
export function passportBadges(data: PassportData): PassportBadge[] {
  const status = new Map(data.skills.map((s) => [s.skill, s.status]));
  const offRoadmap = data.skills.map((s) => s.skill).filter((skill) => !data.roadmap.includes(skill));
  return [...data.roadmap, ...offRoadmap].map((skill) => ({ skill, status: status.get(skill) ?? "not_yet" }));
}

const NBSP = " "; // keeps "rated 4 of 5" and "best 85%" whole when a line wraps

/** "Recipe card layout · rated 4 of 5" / "3 challenges passed · best 92%". */
export function evidenceLabel(e: PassportSkill["evidence"]): string {
  return e.kind === "project"
    ? `${e.project} · rated${NBSP}${e.rating}${NBSP}of${NBSP}${e.outOf}`
    : `${e.passed}${NBSP}challenges passed · best${NBSP}${e.best}%`;
}

// ─── saving (only the owner can: RLS) ─────────────────────────────────────────────────────────
// TEST MODE "saves" nothing; every real failure throws, so the screen shows it (rule 11).

/** Turns the public passport on or off. The first time it goes on, the database draws the link. */
export async function setPassportPublic(isPublic: boolean): Promise<void> {
  if (isTestMode) return;
  const db = supabase();
  const me = await studentId();
  const changed = await db.from("share_links").update({ is_public: isPublic }).eq("student_id", me).select("slug");
  failed("save your switch", changed.error);
  if (changed.data?.length) return;
  const made = await db.from("share_links").insert({ student_id: me, is_public: isPublic });
  failed("make your link", made.error);
}

/**
 * Saves which skills are on the public passport. `shown` = the ids to show; every other passport
 * skill is hidden. Shown means no row (the default), so showing a skill removes its row.
 */
export async function saveShownSkills(all: string[], shown: string[]): Promise<void> {
  if (isTestMode) return;
  const db = supabase();
  const me = await studentId();
  const hide = all.filter((id) => !shown.includes(id));
  const show = all.filter((id) => shown.includes(id));
  if (hide.length) {
    const r = await db.from("skill_visibility").upsert(hide.map((skill_id) => ({ student_id: me, skill_id, shown: false })), { onConflict: "student_id,skill_id" });
    failed("hide those skills", r.error);
  }
  if (show.length) {
    const r = await db.from("skill_visibility").delete().eq("student_id", me).in("skill_id", show);
    failed("show those skills", r.error);
  }
}

/** A new link: the old one and its QR code stop working at once. The public switch stays as it was. */
export async function renewPassportLink(): Promise<void> {
  if (isTestMode) return;
  const { error } = await supabase().rpc("renew_share_link");
  failed("make a new link", error);
}

/** Deletes the link: the public page is gone and the passport is private until it is turned on again. */
export async function deletePassportLink(): Promise<void> {
  if (isTestMode) return;
  const db = supabase();
  const me = await studentId();
  const { error } = await db.from("share_links").delete().eq("student_id", me);
  failed("delete your link", error);
}
