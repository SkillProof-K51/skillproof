import { useCallback, useRef, useState } from "react";

import { isMatchSaved, setMatchSaved } from "../../lib/savedMatches";
import { isTestMode } from "../../lib/testMode";
import { useLoad } from "../../lib/useLoad";
import { Button, Text, useToast } from "../ui";

type Props = {
  projectId: string;
  initiallySaved?: boolean;
  onSaved?: () => void;
};

export function SavedMatchButton({ projectId, initiallySaved, onSaved }: Props) {
  const load = useCallback(() => initiallySaved === undefined ? isMatchSaved(projectId) : Promise.resolve(initiallySaved), [initiallySaved, projectId]);
  const { data, error, reload } = useLoad(load);
  const [selection, setSelection] = useState<boolean>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const toast = useToast();
  const saved = selection ?? data;

  async function toggle() {
    if (saved === undefined || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      await setMatchSaved(projectId, !saved);
      setSelection(!saved);
      const message = saved ? "Project removed from saved projects." : "Project saved.";
      toast({ message: isTestMode ? `Test mode: ${message}` : message, tone: "success" });
      onSaved?.();
    } catch (failure) {
      toast({ message: failure instanceof Error ? failure.message : "Couldn't update saved projects. Try again.", tone: "error" });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  if (error) return <><Text color="secondary">{error}</Text><Button label="Try again" variant="text" onPress={reload} /></>;
  return (
    <Button label={saving ? "Saving…" : saved ? "Unsave project" : "Save project"}
      variant="secondary" disabled={saved === undefined || saving} block onPress={() => void toggle()} />
  );
}
