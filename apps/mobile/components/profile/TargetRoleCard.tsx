import { space } from "@skillproof/tokens";
import { StyleSheet, View } from "react-native";

import { Card, ProgressRing, Text } from "../ui";

type Props = {
  targetRole: string;
  readiness: number;
  ready: boolean;
};

export function TargetRoleCard({ targetRole, readiness, ready }: Props) {
  return (
    <Card style={styles.card}>
      <View style={styles.container}>
        <ProgressRing percent={readiness} size={100} />

        <View style={styles.info}>
          <Text color="secondary">Target role</Text>
          <Text variant="subheading">{targetRole}</Text>

          <Text color="secondary">
            {ready
              ? "Ready to apply"
              : "Keep practising to improve your readiness"}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space.lg,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  info: {
    flex: 1,
    gap: space.xxs,
  },
});
