import { space } from "@skillproof/tokens";
import { StyleSheet, View } from "react-native";

import { Avatar, Text } from "../ui";
import type { ProfileData } from "../../lib/profile";

type Props = {
  student: ProfileData["student"];
};

export function ProfileHeader({ student }: Props) {
  return (
    <View style={styles.container}>
      <Avatar
        initials={student.name
          .split(" ")
          .map((part) => part[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()}
        size={64}
      />

      <View style={styles.info}>
        <Text variant="title">{student.name}</Text>

        <Text color="secondary">
          {student.programme} · Year {student.year ?? "Not set"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
  },
  info: {
    flex: 1,
    gap: space.xxs,
  },
});
