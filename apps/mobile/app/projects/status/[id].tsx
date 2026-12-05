import { colors, gap, layout, space } from "@skillproof/tokens";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, Chip, EmptyState, Hero, Icon, Screen, Text, TopBar } from "../../../components/ui";
import { getProjectJourney, getStudentProjectJourney, type StudentProjectJourney } from "../../../lib/project-journey";
import { getProjectForApplication, type Project } from "../../../lib/projects";
import { isTestMode } from "../../../lib/testMode";
import { useLoad } from "../../../lib/useLoad";

export default function ProjectStatusScreen() {
  const router = useRouter();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    if (isTestMode) return null;
    const journey = await getStudentProjectJourney(id);
    return { journey, project: await getProjectForApplication(journey.projectId) };
  }, [id]);
  const { data: live, error, reload } = useLoad(load);
  const demo = getProjectJourney(id);
  const back = () => router.dismissTo("/(tabs)/projects");
  if (error) return <Screen aboveTabBar={false}><Hero><TopBar title="Your project" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Couldn't load your application" body={error} action={{ label: "Try again", onPress: reload }} /></Card></View></Screen>;
  if (!isTestMode && !live) return <Screen aboveTabBar={false}><Hero><TopBar title="Your project" onBack={back} /></Hero><View style={styles.content}><Card><Text variant="small">Loading application…</Text></Card></View></Screen>;
  const journey = live?.journey as StudentProjectJourney | undefined;
  const project = live?.project as Project | null | undefined;
  if (isTestMode && !demo) return <Screen aboveTabBar={false}><Hero><TopBar title="Your project" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="No sample application" body="The application timeline is only available for the sample project in TEST MODE." action={{ label: "Back to Projects", onPress: back }} /></Card></View></Screen>;
  const stages = isTestMode ? demo!.stages.slice(0, 2).map((stage) => ({ label: stage.label, date: stage.date, done: true })) : [
    { label: "Application sent", date: "", done: true },
    { label: journey!.applicationStatus === "applied" ? "Waiting for mentor decision" : `Application ${journey!.applicationStatus}`, date: "", done: journey!.applicationStatus !== "applied" },
    { label: "Hand-in submitted", date: "", done: journey!.deliverables.length > 0 },
    { label: "Mentor rating", date: "", done: journey!.deliverables.some((item) => !!item.rating) },
  ];
  const accepted = isTestMode || journey?.applicationStatus === "accepted";
  const handin = journey?.deliverables.at(-1);
  return <Screen aboveTabBar={false}><Hero><TopBar title="Your project" subtitle={isTestMode ? "Sample journey" : project?.title} onBack={back} /></Hero><View style={styles.content}>
    <Card style={styles.card}>{stages.map((stage) => <View key={stage.label} style={styles.stage}><View style={[styles.marker, stage.done && styles.completed]}><Icon name={stage.done ? "check" : "clock"} size={space.md} color={stage.done ? colors.status.verified.fg : colors.icon.default} /></View><View style={styles.stageText}><Text variant="bodyStrong">{stage.label}</Text>{!!stage.date && <Text variant="caption" color="secondary">{stage.date}</Text>}</View></View>)}</Card>
    {isTestMode ? <Chip label="TEST MODE · sample status only" tone="butter" /> : <Chip label={`Application ${journey!.applicationStatus}`} tone="neutral" />}
    {handin?.rating ? <Button label="See mentor rating" block onPress={() => router.push({ pathname: "/projects/rating/[id]", params: { id } })} /> : null}
    {accepted && (!journey || journey.deliverables.length === 0 || (journey.deliverables.at(-1)?.rating?.score ?? 5) < 3 && journey.deliverables.length < 2) && <Button label={journey?.deliverables.length ? "Revise and hand in again" : "Hand in your work"} block onPress={() => router.push({ pathname: "/projects/hand-in/[id]", params: { id } })} />}
    {!accepted && <Text variant="small" color="secondary">You can hand in work after the mentor accepts your application.</Text>}
  </View></Screen>;
}

const styles = StyleSheet.create({ content: { paddingHorizontal: layout.gutter, gap: gap.loose }, card: { gap: space.lg }, stage: { flexDirection: "row", alignItems: "center", gap: space.md }, marker: { width: space.xl, height: space.xl, borderRadius: space.xl, backgroundColor: colors.bg.subtle, alignItems: "center", justifyContent: "center" }, completed: { backgroundColor: colors.status.verified.bg }, stageText: { flex: 1, flexDirection: "row", justifyContent: "space-between", gap: space.sm } });
