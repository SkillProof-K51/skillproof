import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { Linking, StyleSheet, View } from "react-native";

import { Button, Card, Chip, EmptyState, Hero, Screen, SectionHeader, SkillLogo, StatusBadge, Text, TopBar, useToast } from "../components/ui";
import { getLearningRoadmap, suggestionLabel, type LearningStep } from "../lib/aiSuggestions";
import { useLoad, useRefreshOnFocus } from "../lib/useLoad";

function StepCard({ step, first }: { step: LearningStep; first?: boolean }) {
  const toast = useToast();
  const openResource = () => {
    void Linking.openURL(step.resource.url).catch(() => {
      toast({ message: "Couldn't open this resource. Try again.", tone: "error" });
    });
  };
  return (
    <Card tone={first ? "role" : "surface"} style={styles.step}>
      <View style={styles.stepHeader}>
        <SkillLogo skill={step.name} />
        <Text variant="subheading" style={styles.name}>{step.name}</Text>
        <StatusBadge status={step.status} />
      </View>
      <Text color="secondary">{step.why}</Text>
      <Button variant={first ? "primary" : "secondary"} label={step.resource.title} icon="arrow-right" block onPress={openResource} />
    </Card>
  );
}

export default function RoadmapScreen() {
  const router = useRouter();
  const { data, error, reload, refresh } = useLoad(getLearningRoadmap);
  useRefreshOnFocus(refresh);
  const [first, ...next] = data?.steps ?? [];
  return (
    <Screen aboveTabBar={false}>
      <Hero><TopBar title="Your roadmap" subtitle={data?.role ?? undefined} /></Hero>
      <View style={styles.content}>
        {error ? (
          <Card><EmptyState icon="ai" title="Couldn't load your AI roadmap" body={error}
            action={{ label: "Try again", onPress: reload }} /></Card>
        ) : !data ? (
          <Text color="secondary" accessibilityLiveRegion="polite">Preparing your AI roadmap…</Text>
        ) : !data.role ? (
          <Card><EmptyState icon="compass" title="Choose your target role" body="Your roadmap uses the skills for that role."
            action={{ label: "Choose target role", onPress: () => router.push("/profile/target-role"), variant: "primary" }} /></Card>
        ) : !first ? (
          <Card><EmptyState icon="ai" title="No skill suggestions right now" body="You may already have verified the skills with available learning resources." /></Card>
        ) : (
          <>
            <Chip label={suggestionLabel(data.source)} icon="ai" />
            <SectionHeader title="Start here" />
            <StepCard step={first} first />
            {next.length > 0 && <SectionHeader title="Then" />}
            {next.map((step) => <StepCard key={step.id} step={step} />)}
            <Text variant="caption" color="secondary">Suggestions use your target role, current skill statuses and career aim. Free resources open in your browser.</Text>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  step: { gap: space.sm },
  stepHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  name: { flex: 1 },
});
