import { gap, layout, space } from "@skillproof/tokens";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, Checkbox, EmptyState, Hero, Screen, Text, TextField, TopBar, useToast } from "../../../components/ui";
import { getProjectJourney, getStudentProjectJourney, recordDemoProjectStep, submitProjectDeliverable, wordCount, type StudentProjectJourney } from "../../../lib/project-journey";
import { getProjectForApplication, type Project } from "../../../lib/projects";
import { isTestMode } from "../../../lib/testMode";
import { useLoad } from "../../../lib/useLoad";

const MAX_REFLECTION_WORDS = 150;

export default function ProjectHandInScreen() {
  const router = useRouter();
  const toast = useToast();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    if (isTestMode) return { project: null, journey: null };
    const journey = await getStudentProjectJourney(id);
    const project = await getProjectForApplication(journey.projectId);
    return { project, journey };
  }, [id]);
  const { data: live, error, reload } = useLoad(load);
  const demo = getProjectJourney(id);
  const [link, setLink] = useState(demo?.handIn.link ?? "");
  const [reflection, setReflection] = useState(demo?.handIn.reflection ?? "");
  const [checks, setChecks] = useState(demo?.handIn.checklist.map(() => true) ?? []);
  const [saving, setSaving] = useState(false);
  const reflectionWords = wordCount(reflection);
  const back = () => router.back();

  if (error) return <Screen aboveTabBar={false}><Hero><TopBar title="Hand in" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Couldn't load your application" body={error} action={{ label: "Try again", onPress: reload }} /></Card></View></Screen>;
  if (!isTestMode && !live) return <Screen aboveTabBar={false}><Hero><TopBar title="Hand in" onBack={back} /></Hero><View style={styles.content}><Card><Text variant="small">Loading application…</Text></Card></View></Screen>;

  const journey = demo;
  const liveJourney = live?.journey as StudentProjectJourney | null | undefined;
  const project = live?.project as Project | null | undefined;
  const attempt = liveJourney ? liveJourney.deliverables.length + 1 : 1;
  const latest = liveJourney?.deliverables.at(-1);
  const accepted = liveJourney?.applicationStatus === "accepted";
  const attemptAllowed = attempt === 1 || (attempt === 2 && latest?.rating?.score !== undefined && latest.rating.score < 3);
  const checklist = journey?.handIn.checklist ?? ["This is my own work"];
  const ownWorkIndex = checklist.indexOf("This is my own work");
  const ownWorkChecked = ownWorkIndex >= 0 && checks[ownWorkIndex] === true;

  if (isTestMode && !journey) return <Screen aboveTabBar={false}><Hero><TopBar title="Hand in" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="No sample hand-in" body="This hand-in preview is only available for the sample project in TEST MODE." action={{ label: "Back to Projects", onPress: () => router.dismissTo("/(tabs)/projects") }} /></Card></View></Screen>;
  if (!isTestMode && (!liveJourney || !project || !accepted || !attemptAllowed)) return <Screen aboveTabBar={false}><Hero><TopBar title="Hand in" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Hand-in unavailable" body={!liveJourney || !project ? "This application could not be found." : !accepted ? "A hand-in is available after the mentor accepts your application." : "A second hand-in is available after a rating below 3."} action={{ label: "Back to Projects", onPress: () => router.dismissTo("/(tabs)/projects") }} /></Card></View></Screen>;

  const submit = async () => {
    setSaving(true);
    try {
      if (isTestMode) recordDemoProjectStep(id);
      else await submitProjectDeliverable(id, attempt, link, reflection);
      router.replace({ pathname: "/projects/review/[id]", params: { id } });
    } catch (err) { toast({ message: err instanceof Error ? err.message : "This hand-in could not be saved.", tone: "error" }); }
    finally { setSaving(false); }
  };

  return <Screen aboveTabBar={false} footer={<View style={styles.footer}><Button label={saving ? "Saving…" : "Hand in for review"} block disabled={saving || reflectionWords > MAX_REFLECTION_WORDS || !ownWorkChecked || (!isTestMode && !link.trim())} onPress={submit} /></View>}>
    <Hero><TopBar title="Hand in" subtitle={isTestMode ? `${journey!.handIn.dueLabel}` : `${project!.title} · attempt ${attempt}`} onBack={back} /></Hero>
    <View style={styles.content}>
      <Card style={styles.card}><Text variant="label">Link to your work</Text><TextField label="Live link or repository" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" helper="Use an https:// live site or public repository" /><TextField label="Reflection" value={reflection} onChangeText={setReflection} multiline numberOfLines={6} helper={`${reflectionWords} of ${MAX_REFLECTION_WORDS} words`} /></Card>
      <Card style={styles.card}><Text variant="label">Before you hand in</Text>{checklist.map((label, index) => <Checkbox key={label} checked={checks[index] ?? false} onChange={(checked) => setChecks((current) => checklist.map((_, i) => i === index ? checked : current[i] ?? false))} label={label} />)}</Card>
      {isTestMode && <Text variant="caption" color="secondary">TEST MODE: this hand-in is not uploaded, saved, or reviewed by AI.</Text>}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({ content: { paddingHorizontal: layout.gutter, gap: gap.loose }, card: { gap: space.md }, footer: { gap: space.sm } });
