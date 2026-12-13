import AsyncStorage from "@react-native-async-storage/async-storage";

import { getTargetRoles } from "./auth";
import { demoRoles } from "./demo/auth";
import { demoPassport } from "./demo/passport";
import { demoProfileSkills, demoUsedSkillIds } from "./demo/profile";
import { isTestMode } from "./testMode";
import { supabase } from "./supabase";
import { DEMO_ROLE_KEY, getDemoRoleId, getReadinessForRole, getStudentReadiness } from "./readiness";
import { AIMS, getProgrammes, YEARS } from "./onboarding";

export type StudentAim = "internship" | "first_job" | "freelance";
export type ProfileSkill = { id: string; name: string };

const DEMO_SKILLS_KEY = "skillproof:demo:profile-used-skills";
const DEMO_AIM_KEY = "skillproof:demo:profile-aim";

type StudyDetails = { programmeId: string | null; year: number | null };
const DEMO_STUDY_KEY = "skillproof:demo:profile-study";
const DEMO_STUDY: StudyDetails = { programmeId: "bits", year: 2 };
const LEGACY_DEMO_PROGRAMMES: Partial<Record<string, string>> = {
  software: "bits",
  networking: "bitc",
  media: "bitm",
};

export type ProfileData = {
  student: {
    name: string;
    email: string;
    programmeId: string | null;
    programme: string;
    year: number | null;
    aim: StudentAim | null;
  };
  targetRole: string;
  hasTargetRole: boolean;
  readiness: number;
  ready: boolean;
  skills: ProfileSkill[];
};

type StudentProfileRow = {
  programme_id: string | null;
  used_skill_ids: string[];
  year: number | null;
  aim: StudentAim | null;
  job_role_id: string | null;
  programmes: { name: string } | null;
  job_roles: { name: string } | null;
};

/** Profile data. Demo data is only available in TEST MODE. */
export async function getProfileData(): Promise<ProfileData | null> {
  if (isTestMode) {
    const [current, programmes, storedStudy, storedAim] = await Promise.all([
      getStudentReadiness(), getProgrammes(), AsyncStorage.getItem(DEMO_STUDY_KEY),
      AsyncStorage.getItem(DEMO_AIM_KEY),
    ]);
    const study: StudyDetails = storedStudy ? JSON.parse(storedStudy) : DEMO_STUDY;
    const programmeId = study.programmeId && (LEGACY_DEMO_PROGRAMMES[study.programmeId] ?? study.programmeId);
    const programme = programmes.find(({ id }) => id === programmeId);
    return {
      student: {
        name: demoPassport.student.name,
        email: "aina@example.com",
        programmeId: programme?.id ?? null,
        programme: programme?.label ?? "Not set",
        year: study.year,
        aim: PROFILE_AIM_OPTIONS.find(({ value }) => value === storedAim)?.value ?? "internship",
      },
      targetRole: current?.role ?? "Not set",
      hasTargetRole: !!current,
      readiness: current?.percent ?? 0,
      ready: current?.ready ?? false,
      skills: selectedSkills(
        JSON.parse(await AsyncStorage.getItem(DEMO_SKILLS_KEY) ?? "null") ?? demoUsedSkillIds,
        demoProfileSkills,
      ),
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
      "programme_id, used_skill_ids, year, aim, job_role_id, programmes(name), job_roles(name)",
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

  const data: ProfileData = {
    student: {
      name: profile.full_name,
      email: user.email ?? "",
      programmeId: student.programme_id,
      programme: student.programmes?.name ?? "Not set",
      year: student.year,
      aim: student.aim,
    },
    targetRole: student.job_roles?.name ?? "Not set",
    hasTargetRole: !!student.job_roles,
    readiness: 0,
    ready: false,
    skills: selectedSkills(student.used_skill_ids, usedSkills),
  };

  if (!student.job_role_id || !student.job_roles) return data;
  const current = await getReadinessForRole(user.id, student.job_role_id, student.job_roles.name);
  return { ...data, readiness: current.percent, ready: current.ready };
}

export async function updateStudyDetails(programmeId: string, year: number): Promise<void> {
  if (!programmeId || !YEARS.includes(year)) throw new Error("Choose a programme and a study year.");
  if (isTestMode) {
    if (!(await getProgrammes()).some(({ id }) => id === programmeId)) throw new Error("Choose an available programme.");
    await AsyncStorage.setItem(DEMO_STUDY_KEY, JSON.stringify({ programmeId, year }));
    return;
  }
  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to save your study details.");
  const { data, error } = await client.from("student_profiles")
    .update({ programme_id: programmeId, year }).eq("id", user.id).select("id");
  if (error?.code === "23503") throw new Error("That programme is no longer available. Reopen the form and try again.");
  if (error || !data?.length) throw new Error("Couldn't save your study details. Check your connection and try again.");
}

function selectedSkills(ids: readonly string[], catalogue: ProfileSkill[]): ProfileSkill[] {
  const byId = new Map(catalogue.map((skill) => [skill.id, skill]));
  return [...new Set(ids)].flatMap((id) => {
    const skill = byId.get(id);
    return skill ? [skill] : [];
  });
}

export async function getProfileSkillOptions(): Promise<ProfileSkill[]> {
  if (isTestMode) return demoProfileSkills;

  const { data, error } = await supabase().from("skills").select("id, name").order("name");
  if (error) throw new Error("Couldn't load the skills. Check your connection and try again.");
  return data;
}

async function getCurrentTargetRoleId(): Promise<string | null> {
  if (isTestMode) return getDemoRoleId();

  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to view your target role.");

  const { data, error } = await client
    .from("student_profiles")
    .select("job_role_id")
    .eq("id", user.id)
    .single();
  if (error) throw new Error("Couldn't load your target role. Try again.");
  return data.job_role_id;
}

export async function getTargetRoleSettings() {
  const [roles, currentRoleId] = await Promise.all([getTargetRoles(), getCurrentTargetRoleId()]);
  return { roles, currentRoleId };
}

export async function updateTargetRole(roleId: string): Promise<void> {
  if (isTestMode) {
    if (!demoRoles.some(({ id }) => id === roleId)) throw new Error("Choose an available role.");
    await AsyncStorage.setItem(DEMO_ROLE_KEY, roleId);
    return;
  }

  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to save your target role.");

  const { data, error } = await client
    .from("student_profiles")
    .update({ job_role_id: roleId })
    .eq("id", user.id)
    .select("id");
  if (error?.code === "23503") throw new Error("That role is no longer available. Go back and try again.");
  if (error || !data?.length) {
    throw new Error("Couldn't save your target role. Check your connection and try again.");
  }
}

export async function updateUsedSkills(skillIds: string[]): Promise<void> {
  if (isTestMode) {
    await AsyncStorage.setItem(DEMO_SKILLS_KEY, JSON.stringify(skillIds));
    return;
  }

  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to save your skills.");

  const { data, error } = await client
    .from("student_profiles")
    .update({ used_skill_ids: skillIds })
    .eq("id", user.id)
    .select("id");
  if (error?.code === "23514") {
    throw new Error("A selected skill is no longer available. Close the sheet and try again.");
  }
  if (error || !data?.length) {
    throw new Error("Couldn't save your skills. Check your connection and try again.");
  }
}

/** Updates the authenticated student's career aim. */
export async function updateStudentAim(aim: StudentAim): Promise<void> {
  if (isTestMode) {
    await AsyncStorage.setItem(DEMO_AIM_KEY, aim);
    return;
  }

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
