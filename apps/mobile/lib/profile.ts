import { demoHome } from "./demo/home";
import { demoPassport } from "./demo/passport";
import { demoProfileProjects, demoUsedSkills } from "./demo/profile";
import { isTestMode } from "./testMode";
import { supabase } from "./supabase";
import { readiness, isReady } from "./fitEngine";
import { AIMS } from "./onboarding";

export type StudentAim = "internship" | "first_job" | "freelance";

export type SavedProject = {
  title: string;
  company: string;
  skills: string;
  fit: number;
};

export type ProfileData = {
  student: {
    name: string;
    email: string;
    programme: string;
    year: number | null;
    aim: StudentAim | null;
  };
  targetRole: string;
  readiness: number;
  ready: boolean;
  skills: string[];
  projects: SavedProject[];
};

type StudentProfileRow = {
  used_skill_ids: string[];
  year: number | null;
  aim: StudentAim | null;
  job_role_id: string | null;
  programmes: { name: string } | null;
  job_roles: { name: string } | null;
};

type RoleSkillRow = {
  skill_id: string;
  weight: number;
};

type StudentSkillRow = {
  skill_id: string;
  status: "verified" | "practised" | "not_yet";
};

/** Profile data. Demo data is only available in TEST MODE. */
export async function getProfileData(): Promise<ProfileData | null> {
  if (isTestMode) {
    const skills = demoHome.readiness.skills.map((item) => ({
      id: item.name,
      status: item.status,
    }));

    const weights = Object.fromEntries(
      demoHome.readiness.skills.map((item) => [item.name, item.weight]),
    );

    const percent = readiness(skills, weights);

    return {
      student: {
        name: demoPassport.student.name,
        email: "aina@example.com",
        programme: "Software Development",
        year: 2,
        aim: "internship",
      },
      targetRole: "Web Developer",
      readiness: percent,
      ready: isReady(percent),
      skills: demoUsedSkills,
      projects: demoProfileProjects,
    };
  }

  const client = supabase();

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError) throw new Error("Couldn’t load your profile. Sign in again and retry.");
  if (!user) return null;

  const { data: student, error: studentError } = await client
    .from("student_profiles")
    .select(
      "used_skill_ids, year, aim, job_role_id, programmes(name), job_roles(name)",
    )
    .eq("id", user.id)
    .maybeSingle()
    .overrideTypes<StudentProfileRow, { merge: false }>();

  if (studentError) throw new Error("Couldn’t load your profile. Check your connection and try again.");
  if (!student) return null;

  const [{ data: profile, error: profileError }, { data: usedSkills, error: usedSkillsError }] =
    await Promise.all([
      client.from("profiles").select("full_name").eq("id", user.id).single(),
      student.used_skill_ids.length
        ? client.from("skills").select("id, name").in("id", student.used_skill_ids)
        : { data: [], error: null },
    ]);

  if (profileError || usedSkillsError) {
    throw new Error("Couldn’t load your profile details. Check your connection and try again.");
  }

  const namesById = new Map(usedSkills.map(({ id, name }) => [id, name]));
  const data: ProfileData = {
    student: {
      name: profile.full_name,
      email: user.email ?? "",
      programme: student.programmes?.name ?? "Not set",
      year: student.year,
      aim: student.aim,
    },
    targetRole: student.job_roles?.name ?? "Not set",
    readiness: 0,
    ready: false,
    skills: student.used_skill_ids.flatMap((id) => {
      const name = namesById.get(id);
      return name ? [name] : [];
    }),
    projects: [],
  };

  if (!student.job_role_id) return data;

  const [
    { data: roleSkills, error: roleSkillsError },
    { data: studentSkills, error: studentSkillsError },
  ] = await Promise.all([
    client
      .from("job_role_skills")
      .select("skill_id, weight")
      .eq("job_role_id", student.job_role_id)
      .order("position")
      .overrideTypes<RoleSkillRow[], { merge: false }>(),

    client
      .from("student_skills")
      .select("skill_id, status")
      .eq("student_id", user.id)
      .overrideTypes<StudentSkillRow[], { merge: false }>(),

  ]);

  if (roleSkillsError || studentSkillsError) {
    throw new Error("Couldn’t load your readiness. Check your connection and try again.");
  }

  const statusBySkill = new Map(
    studentSkills.map((item) => [item.skill_id, item.status]),
  );
  const percent = readiness(
    roleSkills.map(({ skill_id }) => ({
      id: skill_id,
      status: statusBySkill.get(skill_id) ?? "not_yet",
    })),
    Object.fromEntries(roleSkills.map(({ skill_id, weight }) => [skill_id, weight])),
  );

  return { ...data, readiness: percent, ready: isReady(percent) };
}

/** Updates the authenticated student's career aim. */
export async function updateStudentAim(aim: StudentAim): Promise<void> {
  if (isTestMode) return;

  const {
    data: { user },
    error: authError,
  } = await supabase().auth.getUser();

  if (authError) throw new Error("Couldn’t verify your sign-in. Try again.");
  if (!user)
    throw new Error("You must be logged in to update your career aim.");

  const { data, error } = await supabase()
    .from("student_profiles")
    .update({ aim })
    .eq("id", user.id)
    .select("id");

  if (error) throw new Error("Couldn’t save your aim. Check your connection and try again.");
  if (!data?.length) {
    throw new Error("Your student profile could not be updated.");
  }
}

/** Shared onboarding labels for the Profile aim selector. */
export const PROFILE_AIM_OPTIONS = AIMS.map((item) => ({
  value: item.id as StudentAim,
  label: item.label,
}));
