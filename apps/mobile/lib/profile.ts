import { demoRoles } from "./demo/auth";
import { demoHome } from "./demo/home";
import { demoPassport } from "./demo/passport";
import { passportBadges } from "./passport";
import { isTestMode } from "./testMode";
import { readiness, isReady } from "./fitEngine";

export type StudentAim = "internship" | "first_job" | "freelance";

export type ProfileData = {
  student: {
    name: string;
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
};

/** Profile data for the Profile tab. Demo data is only shown in TEST MODE. */
export function getProfileData(): ProfileData | null {
  if (!isTestMode) return null;

  // TEST MODE only (above), so the demo passport; getPassportData() is async since M5 read real data
  const passport = demoPassport;

  const role = demoRoles.find((item) => item.id === "web");

  if (!role) return null;

  const badges = passportBadges(passport);

  const skills = demoHome.readiness.skills;

  const percent = readiness(
    skills.map((s) => ({ id: s.name, status: s.status })),
    Object.fromEntries(skills.map((s) => [s.name, s.weight])),
  );

  return {
    student: {
      name: passport.student.name,
      programme: "Software Development",
      year: 2,
      aim: "internship",
    },
    targetRole: role.label,
    readiness: percent,
    ready: isReady(percent),
    skills: badges.map((item) => ({
      skill: item.skill,
      status: item.status,
    })),
  };
}

/** Updates the authenticated student's career aim. */
export async function updateStudentAim(aim: StudentAim): Promise<void> {
  // Demo data is not saved to Supabase.
  if (isTestMode) return;

  const { supabase } = await import("./supabase");

  const {
    data: { user },
    error: authError,
  } = await supabase().auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("You must be logged in to update your career aim.");
  }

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
