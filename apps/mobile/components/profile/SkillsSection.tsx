import { space } from "@skillproof/tokens";
import { StyleSheet, View } from "react-native";

import { Card, Chip, SectionHeader, SkillLogo, Text } from "../ui";
import type { ProfileData } from "../../lib/profile";

const SKILL_LOGO_SIZE = 16;

type Props = {
  skills: ProfileData["skills"];
};

export function SkillsSection({ skills }: Props) {
  return (
    <>
      <SectionHeader title="Skills you’ve used" />

      <Card>
        <View style={styles.skills}>
          {skills.map((skill) => (
            <Chip
              key={skill}
              label={skill}
              leading={<SkillLogo skill={skill} size={SKILL_LOGO_SIZE} />}
            />
          ))}
          {skills.length === 0 && <Text color="secondary">No skills selected at sign-up.</Text>}
        </View>

        <Text color="secondary">
          These only pick your first challenges. Challenges and mentors prove a
          skill.
        </Text>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  skills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
