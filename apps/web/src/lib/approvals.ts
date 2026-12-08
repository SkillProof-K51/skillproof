import "server-only";

import { demoPending } from "./demo/portal";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** A company, mentor or coordinator waiting for the admin (profiles.status = pending). */
export type PendingAccount = {
  id: string;
  kind: "company" | "mentor" | "coordinator";
  /** The company's name, or the mentor's or coordinator's own. */
  name: string;
  contactName: string;
  email: string;
  ssmNo?: string;
  website?: string;
  documentPath?: string;
  faculty?: string;
  /** A mentor: the company whose join code they signed up with, and their job there. */
  company?: string;
  jobTitle?: string;
  createdAt: string;
};

type Row = {
  id: string;
  full_name: string;
  email: string | null;
  role: "company" | "mentor" | "coordinator";
  created_at: string;
  companies: One<{ name: string; ssm_no: string; website: string | null; document_path: string | null }>;
  mentors: One<{ job_title: string; companies: One<{ name: string }> }>;
  coordinators: One<{ faculty: string }>;
};

// PostgREST returns a one-to-one embed as an object; typed loosely and normalised below.
type One<T> = T | T[] | null;
const one = <T,>(x: One<T>): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);

/** Who waits for the admin. A student never does. */
const WAITING_ROLES = ["company", "mentor", "coordinator"];

/** Everyone waiting for approval, oldest first. RLS lets only an admin read them. */
export async function getPendingAccounts(): Promise<PendingAccount[]> {
  if (isTestMode) return demoPending;
  const { data, error } = await (await createClient())
    .from("profiles")
    .select(
      "id, full_name, email, role, created_at, " +
        "companies!companies_owner_id_fkey (name, ssm_no, website, document_path), " +
        "mentors!mentors_id_fkey (job_title, companies (name)), " +
        "coordinators (faculty)",
    )
    .eq("status", "pending")
    .in("role", WAITING_ROLES)
    .order("created_at", { ascending: true })
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error("Couldn’t load the accounts waiting for approval. Refresh to try again.");
  return data.map((r) => {
    const company = one(r.companies);
    const mentor = one(r.mentors);
    return {
      id: r.id,
      kind: r.role,
      name: company?.name ?? r.full_name,
      contactName: r.full_name,
      email: r.email ?? "",
      ssmNo: company?.ssm_no,
      website: company?.website ?? undefined,
      documentPath: company?.document_path ?? undefined,
      faculty: one(r.coordinators)?.faculty,
      company: one(mentor?.companies ?? null)?.name,
      jobTitle: mentor?.job_title,
      createdAt: r.created_at,
    };
  });
}

/** How many are waiting (the sidebar's count). */
export async function getPendingCount(): Promise<number> {
  if (isTestMode) return demoPending.length;
  const { count, error } = await (await createClient())
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .in("role", WAITING_ROLES);
  if (error) throw new Error("Couldn’t count the accounts waiting for approval.");
  return count ?? 0;
}
