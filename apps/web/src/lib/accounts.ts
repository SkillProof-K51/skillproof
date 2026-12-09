import "server-only";

import { demoAccounts } from "./demo/accounts-list";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

// Every account, for the admin's Accounts page (shared core, Azim, 3 Dec). Approvals only shows
// who is still waiting; this is everyone, whatever their status. Read-only: approving stays on
// Approvals. RLS already lets an admin read profiles, companies, mentors, coordinators and
// student_profiles, so nobody else gets anything from this query.

export type AccountStatus = "pending" | "active" | "rejected";

export type CompanyAccount = { id: string; name: string; contactName: string; email: string; ssmNo: string; status: AccountStatus; mentors: number; createdAt: string };
export type MentorAccount = { id: string; fullName: string; email: string; jobTitle: string; company: string; status: AccountStatus; createdAt: string };
export type CoordinatorAccount = { id: string; fullName: string; email: string; faculty: string; status: AccountStatus; createdAt: string };
export type StudentAccount = { id: string; fullName: string; email: string; targetRole: string; programme: string; createdAt: string };
export type AdminAccount = { id: string; fullName: string; email: string; createdAt: string };

export type Accounts = {
  companies: CompanyAccount[];
  mentors: MentorAccount[];
  coordinators: CoordinatorAccount[];
  students: StudentAccount[];
  admins: AdminAccount[];
};

// PostgREST returns a one-to-one embed as an object; typed loosely and normalised below.
type One<T> = T | T[] | null;
const one = <T,>(x: One<T>): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);

type Row = {
  id: string;
  full_name: string;
  email: string | null;
  role: "student" | "company" | "mentor" | "coordinator" | "admin";
  status: AccountStatus;
  created_at: string;
  companies: One<{ name: string; ssm_no: string; mentors: { count: number }[] }>;
  mentors: One<{ job_title: string; companies: One<{ name: string }> }>;
  coordinators: One<{ faculty: string }>;
  student_profiles: One<{ programme_id: string | null; job_roles: One<{ name: string }> }>;
};

/** Everyone, newest first, split by role. */
export async function getAccounts(): Promise<Accounts> {
  if (isTestMode) return demoAccounts;
  const { data, error } = await (await createClient())
    .from("profiles")
    .select(
      "id, full_name, email, role, status, created_at, " +
        "companies!companies_owner_id_fkey (name, ssm_no, mentors (count)), " +
        "mentors!mentors_id_fkey (job_title, companies (name)), " +
        "coordinators (faculty), " +
        "student_profiles (programme_id, job_roles (name))",
    )
    .order("created_at", { ascending: false })
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`Couldn’t load the accounts: ${error.message}`);

  const accounts: Accounts = { companies: [], mentors: [], coordinators: [], students: [], admins: [] };
  for (const r of data) {
    const base = { id: r.id, fullName: r.full_name, email: r.email ?? "", createdAt: r.created_at };
    if (r.role === "company") {
      const c = one(r.companies);
      accounts.companies.push({
        id: r.id,
        name: c?.name ?? r.full_name,
        contactName: r.full_name,
        email: base.email,
        ssmNo: c?.ssm_no ?? "",
        status: r.status,
        mentors: c?.mentors?.[0]?.count ?? 0,
        createdAt: r.created_at,
      });
    } else if (r.role === "mentor") {
      const m = one(r.mentors);
      accounts.mentors.push({ ...base, jobTitle: m?.job_title ?? "", company: one(m?.companies ?? null)?.name ?? "", status: r.status });
    } else if (r.role === "coordinator") {
      accounts.coordinators.push({ ...base, faculty: one(r.coordinators)?.faculty ?? "", status: r.status });
    } else if (r.role === "student") {
      const s = one(r.student_profiles);
      accounts.students.push({ ...base, targetRole: one(s?.job_roles ?? null)?.name ?? "", programme: s?.programme_id ?? "" });
    } else {
      accounts.admins.push(base);
    }
  }
  return accounts;
}
