import { space } from "@skillproof/tokens";
import { View } from "react-native";

import { Card, Chip, SkillLogo, Text } from "../ui";
import type { ProfileData } from "../../lib/profile";

type Props = {
  skills: ProfileData["skills"];
};

export function SkillsSection({ skills }: Props) {
  return (
    <>
      <Text color="secondary">Skills you&apos;ve used</Text>

      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          {skills.map((skill) => (
            <Chip
              key={skill.skill}
              label={skill.skill}
              leading={<SkillLogo skill={skill.skill} size={22} />}
            />
          ))}
        </View>

        <Text color="secondary">
          These only pick your first challenges. Challenges and mentors prove a
          skill.
        </Text>
      </Card>
    </>
  );
}
