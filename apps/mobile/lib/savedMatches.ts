import AsyncStorage from "@react-native-async-storage/async-storage";

import { loadProjectMatches } from "./projects";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

const DEMO_KEY = "skillproof:demo:saved-matches";

export type SavedMatch = {
  id: string;
  project: Awaited<ReturnType<typeof loadProjectMatches>>[number] | undefined;
};

async function studentId() {
  const { data: { user }, error } = await supabase().auth.getUser();
  if (error || !user) throw new Error("Sign in again to manage saved projects.");
  return user.id;
}

async function getSavedIds(): Promise<string[]> {
  if (isTestMode) return JSON.parse(await AsyncStorage.getItem(DEMO_KEY) ?? '["cafe","clinic"]');
  const ownerId = await studentId();
  const { data, error } = await supabase().from("saved_matches")
    .select("project_id").eq("owner_id", ownerId).order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load your saved projects. Check your connection and try again.");
  return data.map(({ project_id }) => project_id);
}

export async function loadSavedMatches(): Promise<SavedMatch[]> {
  const ids = await getSavedIds();
  const projects = new Map((await loadProjectMatches(ids)).map((project) => [project.id, project]));
  return ids.map((id) => ({ id, project: projects.get(id) }));
}

export async function isMatchSaved(projectId: string): Promise<boolean> {
  return (await getSavedIds()).includes(projectId);
}

export async function setMatchSaved(projectId: string, saved: boolean): Promise<void> {
  if (isTestMode) {
    const ids = (await getSavedIds()).filter((id) => id !== projectId);
    await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(saved ? [projectId, ...ids] : ids));
    return;
  }
  const ownerId = await studentId();
  const table = supabase().from("saved_matches");
  const { error } = await (saved
    ? table.upsert({ owner_id: ownerId, project_id: projectId }, { onConflict: "owner_id,project_id", ignoreDuplicates: true })
    : table.delete().eq("owner_id", ownerId).eq("project_id", projectId));
  if (error) {
    throw new Error(saved
      ? "Couldn't save this project. Check that it is still open and try again."
      : "Couldn't remove this project. Check your connection and try again.");
  }
}
