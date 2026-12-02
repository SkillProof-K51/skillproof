import { demoHome } from "./demo/home";
import { demoPassport } from "./demo/passport";
import { demoProfileProjects } from "./demo/profile";
import { isTestMode } from "./testMode";
import { supabase } from "./supabase";
import { readiness, isReady } from "./fitEngine";
import { AIMS } from "./onboarding";

export type StudentAim = "internship" | "first_job" | "freelance";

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
  skills: {
    skill: string;
    status: "verified" | "practised" | "not_yet";
  }[];
  projects: typeof demoProfileProjects;
};

type StudentProfileRow = {
  programme_id: string | null;
  year: number | null;
  aim: StudentAim | null;
  job_role_id: string | null;
  programmes: { name: string } | null;
  job_roles: { name: string } | null;
};

type RoleSkillRow = {
  skill_id: string;
  position: number;
  weight: number;
  skills: { name: string } | null;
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
      skills: demoHome.readiness.skills.map((item) => ({
        skill: item.name,
        status: item.status,
      })),
      projects: demoProfileProjects,
    };
  }

  const client = supabase();

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError) throw authError;
  if (!user) return null;

  const { data: student, error: studentError } = await client
    .from("student_profiles")
    .select(
      "programme_id, year, aim, job_role_id, programmes(name), job_roles(name)",
    )
    .eq("id", user.id)
    .maybeSingle()
    .overrideTypes<StudentProfileRow, { merge: false }>();

  if (studentError) throw studentError;
  if (!student) return null;

  if (!student.job_role_id) {
    return {
      student: {
        name: "",
        email: user.email ?? "",
        programme: student.programmes?.name ?? "Not set",
        year: student.year,
        aim: student.aim,
      },
      targetRole: "Not set",
      readiness: 0,
      ready: false,
      skills: [],
      projects: [],
    };
  }

  const [
    { data: roleSkills, error: roleSkillsError },
    { data: studentSkills, error: studentSkillsError },
    { data: profile, error: profileError },
  ] = await Promise.all([
    client
      .from("job_role_skills")
      .select("skill_id, position, weight, skills(name)")
      .eq("job_role_id", student.job_role_id)
      .order("position")
      .overrideTypes<RoleSkillRow[], { merge: false }>(),

    client
      .from("student_skills")
      .select("skill_id, status")
      .eq("student_id", user.id)
      .overrideTypes<StudentSkillRow[], { merge: false }>(),

    client.from("profiles").select("full_name").eq("id", user.id).single(),
  ]);

  if (roleSkillsError) throw roleSkillsError;
  if (studentSkillsError) throw studentSkillsError;
  if (profileError) throw profileError;

  const statusBySkill = new Map(
    studentSkills.map((item) => [item.skill_id, item.status]),
  );

  const skills = roleSkills
    .filter((item) => item.skills)
    .map((item) => ({
      id: item.skill_id,
      name: item.skills!.name,
      status: statusBySkill.get(item.skill_id) ?? ("not_yet" as const),
      weight: item.weight,
    }));

  const percent = readiness(
    skills.map((item) => ({
      id: item.id,
      status: item.status,
    })),
    Object.fromEntries(skills.map((item) => [item.id, item.weight])),
  );

  return {
    student: {
      name: profile.full_name,
      email: user.email ?? "",
      programme: student.programmes?.name ?? "Not set",
      year: student.year,
      aim: student.aim,
    },
    targetRole: student.job_roles?.name ?? "Not set",
    readiness: percent,
    ready: isReady(percent),
    skills: skills.map((item) => ({
      skill: item.name,
      status: item.status,
    })),
    projects: [],
  };
}

/** Updates the authenticated student's career aim. */
export async function updateStudentAim(aim: StudentAim): Promise<void> {
  if (isTestMode) return;

  const {
    data: { user },
    error: authError,
  } = await supabase().auth.getUser();

  if (authError) throw authError;
  if (!user)
    throw new Error("You must be logged in to update your career aim.");

  const { data, error } = await supabase()
    .from("student_profiles")
    .update({ aim })
    .eq("id", user.id)
    .select("id");

  if (error) throw error;
  if (!data?.length) {
    throw new Error("Your student profile could not be updated.");
  }
}

/** Shared onboarding labels for the Profile aim selector. */
export const PROFILE_AIM_OPTIONS = AIMS.map((item) => ({
  value: item.id as StudentAim,
  label: item.label,
}));
