import { colors, gap, layout } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, EmptyState, Hero, Screen, Select, Text, TopBar, useToast } from "../../components/ui";
import { getProgrammes, YEARS } from "../../lib/onboarding";
import { getProfileData, updateStudyDetails } from "../../lib/profile";
import { isTestMode } from "../../lib/testMode";
import { useLoad } from "../../lib/useLoad";

const yearOptions = YEARS.map((year) => ({ value: String(year), label: `Year ${year}` }));

async function loadStudyDetails() {
  const [profile, programmes] = await Promise.all([getProfileData(), getProgrammes()]);
  return { student: profile?.student, programmes };
}

export default function StudyDetailsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { data, error, reload } = useLoad(loadStudyDetails);
  const [draftProgramme, setProgramme] = useState<string>();
  const [draftYear, setYear] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const programme = draftProgramme ?? data?.student?.programmeId ?? undefined;
  const year = draftYear ?? String(data?.student?.year ?? "");
  const ready = Boolean(programme && data?.programmes.some(({ id }) => id === programme) && yearOptions.some(({ value }) => value === year));

  function close() {
    if (pending.current) return;
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }

  async function save() {
    if (!programme || !ready || pending.current) return;
    pending.current = true;
    setSaving(true);
    setSaveError(undefined);
    try {
      await updateStudyDetails(programme, Number(year));
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : "Couldn't save your study details. Try again.");
      return;
    } finally {
      pending.current = false;
      setSaving(false);
    }
    toast({ message: isTestMode ? "Test mode: study details saved on this device." : "Study details saved.", tone: "success" });
    close();
  }

  return (
    <Screen aboveTabBar={false} footer={data?.student ? <Button label={saving ? "Saving…" : "Save"} block disabled={!ready || saving} onPress={() => void save()} /> : undefined}>
      <Hero>
        <TopBar title="Study details" onBack={close} />
      </Hero>
      <View style={styles.content}>
        {error ? <EmptyState title="Couldn't load your study details" body={error} action={{ label: "Try again", onPress: reload }} />
          : !data ? <Text color="secondary">Loading your study details…</Text>
            : !data.student ? <EmptyState title="Your student profile isn't available" />
              : (
                <Card style={styles.form}>
                  <Select label="Programme" value={programme} onChange={setProgramme} disabled={saving}
                    options={data.programmes.map(({ id, label }) => ({ value: id, label }))} />
                  <Select label="Study year" value={year} onChange={setYear} options={yearOptions} disabled={saving} />
                  {saveError && <Text color={colors.feedback.error.fg} accessibilityLiveRegion="polite">{saveError}</Text>}
                </Card>
              )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter },
  form: { gap: gap.loose },
});
