import { colors, space } from "@skillproof/tokens";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { getProfileSkillOptions, updateUsedSkills, type ProfileSkill } from "../../lib/profile";
import { isTestMode } from "../../lib/testMode";
import { useLoad } from "../../lib/useLoad";
import { BottomSheet, Button, Checkbox, EmptyState, Text, useToast } from "../ui";

type Props = {
  skills: ProfileSkill[];
  onClose: () => void;
  onSaved: () => void;
};

export function EditSkillsSheet({ skills, onClose, onSaved }: Props) {
  const { data: options, error: loadError, reload } = useLoad(getProfileSkillOptions);
  const [selected, setSelected] = useState(() => skills.map(({ id }) => id));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const savePending = useRef(false);
  const toast = useToast();

  async function save() {
    if (savePending.current) return;
    savePending.current = true;
    setSaving(true);
    setSaveError(undefined);

    try {
      await updateUsedSkills(selected);
      toast({
        message: isTestMode ? "Test mode: skills saved on this device." : "Your skills were saved.",
        tone: "success",
      });
      onSaved();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Couldn't save your skills. Try again.");
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible title="Skills you’ve used" onClose={() => {
      if (!savePending.current) onClose();
    }}>
      <Text variant="small" color="secondary">
        Choose the skills you’ve used. Challenges and mentors prove a skill.
      </Text>
      {loadError ? (
        <EmptyState title="Couldn't load skills" body={loadError} action={{ label: "Try again", onPress: reload }} />
      ) : options ? (
        <>
          <View style={styles.options}>
            {options.map(({ id, name }) => (
              <Checkbox
                key={id}
                label={name}
                checked={selected.includes(id)}
                disabled={saving}
                onChange={(checked) => setSelected((ids) => checked ? [...ids, id] : ids.filter((value) => value !== id))}
              />
            ))}
            {options.length === 0 && <Text color="secondary">No skills are available yet.</Text>}
          </View>
          {saveError && (
            <Text variant="small" color={colors.feedback.error.fg} accessibilityLiveRegion="polite">
              {saveError}
            </Text>
          )}
          <Button label={saving ? "Saving…" : "Save"} block disabled={saving} onPress={() => void save()} />
        </>
      ) : (
        <Text color="secondary">Loading skills…</Text>
      )}
      <Button label="Cancel" variant="text" block disabled={saving} onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  options: { gap: space.md, marginVertical: space.sm },
});
