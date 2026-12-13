import { space } from "@skillproof/tokens";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Card, Chip, SectionHeader, SkillLogo, Text } from "../ui";
import type { ProfileData } from "../../lib/profile";
import { EditSkillsSheet } from "./EditSkillsSheet";

const SKILL_LOGO_SIZE = 16;

type Props = {
  skills: ProfileData["skills"];
  onSaved: () => void;
};

export function SkillsSection({ skills, onSaved }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <SectionHeader title="Skills you’ve used" link="Edit" onPressLink={() => setEditing(true)} />

      <Card>
        <View style={styles.skills}>
          {skills.map((skill) => (
            <Chip
              key={skill.id}
              label={skill.name}
              leading={<SkillLogo skill={skill.name} size={SKILL_LOGO_SIZE} />}
            />
          ))}
          {skills.length === 0 && <Text color="secondary">No skills selected yet.</Text>}
        </View>

        <Text color="secondary">
          These only pick your first challenges. Challenges and mentors prove a
          skill.
        </Text>
      </Card>
      {editing && (
        <EditSkillsSheet
          skills={skills}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            onSaved();
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  skills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
