import { colors, gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, EmptyState, Hero, IconBadge, OptionList, Screen, Text, TopBar, useToast } from "../../components/ui";
import type { IconName } from "../../components/ui/Icon";
import { getTargetRoleSettings, updateTargetRole } from "../../lib/profile";
import { isTestMode } from "../../lib/testMode";
import { useLoad } from "../../lib/useLoad";

const ROLE_ICONS: Record<string, IconName> = {
  web: "briefcase",
  mobile: "mobile",
  qa: "bug",
  data: "chart",
};

export default function TargetRoleScreen() {
  const router = useRouter();
  const toast = useToast();
  const { data, error, reload } = useLoad(getTargetRoleSettings);
  const [selectedId, setSelectedId] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const savePending = useRef(false);
  const selection = selectedId ?? data?.currentRoleId ?? undefined;
  const selectedRole = data?.roles.find(({ id }) => id === selection);
  const currentRole = data?.roles.find(({ id }) => id === data.currentRoleId);
  const canSave = !!selectedRole && selectedRole.id !== data?.currentRoleId && !saving;

  function close() {
    if (savePending.current) return;
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }

  async function save() {
    if (!selectedRole || !canSave || savePending.current) return;
    savePending.current = true;
    setSaveError(undefined);
    setSaving(true);

    try {
      await updateTargetRole(selectedRole.id);
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : "Couldn't save your target role. Try again.");
      return;
    } finally {
      savePending.current = false;
      setSaving(false);
    }

    toast({
      message: isTestMode ? "Test mode: target role saved on this device." : "Your target role was saved.",
      tone: "success",
    });
    close();
  }

  return (
    <Screen
      aboveTabBar={false}
      footer={data?.roles.length ? (
        <Button
          label={saving ? "Saving…" : canSave && selectedRole ? `Switch to ${selectedRole.label}` : "Save target role"}
          disabled={!canSave}
          block
          onPress={() => void save()}
        />
      ) : undefined}
    >
      <Hero>
        <TopBar title="Target role" subtitle={currentRole ? `Now: ${currentRole.label}` : undefined} onBack={close} />
      </Hero>
      <View style={styles.content}>
        {error ? (
          <EmptyState title="Couldn't load target roles" body={error} action={{ label: "Try again", onPress: reload }} />
        ) : !data ? (
          <Text color="secondary">Loading target roles…</Text>
        ) : data.roles.length === 0 ? (
          <EmptyState title="No target roles available yet" />
        ) : (
          <>
            <Text color="secondary">Pick a role to work towards and see how ready you are for it on your profile.</Text>
            <OptionList
              accessibilityLabel="Target roles"
              value={selection}
              onChange={(id) => {
                if (savePending.current) return;
                setSelectedId(id);
                setSaveError(undefined);
              }}
              options={data.roles.map((role) => ({
                value: role.id,
                label: role.label,
                description: role.description,
                leading: <IconBadge icon={ROLE_ICONS[role.id] ?? "briefcase"} tone="grey" />,
              }))}
            />
            <Card tone="role" style={styles.note}>
              <Text variant="subheading">What changes</Text>
              <Text variant="small" color="secondary">
                Readiness is recalculated using the new role’s required skills and weights. Your Practised and Verified skills stay with you.
              </Text>
            </Card>
            {saveError && (
              <Text color={colors.feedback.error.fg} accessibilityLiveRegion="polite">{saveError}</Text>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  note: { gap: space.xs },
});
