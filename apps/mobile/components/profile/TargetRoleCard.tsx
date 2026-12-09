import { colors, opacity, space } from "@skillproof/tokens";
import { Pressable, StyleSheet, View } from "react-native";

import { Card, Icon, ProgressRing, Text } from "../ui";

const RING_SIZE = 72;
const CHEVRON_SIZE = 20;

type Props = {
  targetRole: string;
  readiness: number;
  ready: boolean;
  onEditRole: () => void;
  onOpenReadiness?: () => void;
};

export function TargetRoleCard({ targetRole, readiness, ready, onEditRole, onOpenReadiness }: Props) {
  const ring = <ProgressRing percent={readiness} size={RING_SIZE} />;
  return (
    <Card style={styles.card}>
      {onOpenReadiness ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Readiness & gap. ${readiness}% ready.`}
          onPress={onOpenReadiness}
          style={({ pressed }) => pressed && styles.pressed}
        >
          {ring}
        </Pressable>
      ) : ring}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Change target role. ${targetRole}.`}
        onPress={onEditRole}
        style={({ pressed }) => [styles.role, pressed && styles.pressed]}
      >
        <View style={styles.info}>
          <Text color="secondary">Target role</Text>
          <Text variant="subheading">{targetRole}</Text>

          <Text color="secondary">
            {ready
              ? "Ready to apply"
              : onOpenReadiness
                ? "Keep practising to improve your readiness"
                : "Choose a role to see your readiness"}
          </Text>
        </View>
        <Icon name="chevron-right" size={CHEVRON_SIZE} color={colors.icon.default} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  role: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  pressed: { opacity: opacity.pressed },
  info: {
    flex: 1,
    gap: space.xxs,
  },
});
