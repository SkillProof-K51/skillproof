import { colors, gap, layout, space } from "@skillproof/tokens";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, Chip, EmptyState, Hero, Icon, Screen, Text, TopBar } from "../../../components/ui";
import { getProjectJourney, getStudentProjectJourney, type StudentProjectJourney } from "../../../lib/project-journey";
import { getProjectForApplication, type Project } from "../../../lib/projects";
import { isTestMode } from "../../../lib/testMode";
import { useLoad } from "../../../lib/useLoad";

export default function ProjectReviewScreen() {
  const router = useRouter();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    if (isTestMode) return null;
    const journey = await getStudentProjectJourney(id);
    return { journey, project: await getProjectForApplication(journey.projectId) };
  }, [id]);
  const { data, error, reload } = useLoad(load);
  const demo = getProjectJourney(id);
  const back = () => router.dismissTo("/(tabs)/projects");
  if (error) return <Screen aboveTabBar={false}><Hero><TopBar title="In review" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Couldn't load your hand-in" body={error} action={{ label: "Try again", onPress: reload }} /></Card></View></Screen>;
  if (!isTestMode && !data) return <Screen aboveTabBar={false}><Hero><TopBar title="In review" onBack={back} /></Hero><View style={styles.content}><Card><Text variant="small">Loading hand-in…</Text></Card></View></Screen>;
  if (isTestMode && !demo) return <Screen aboveTabBar={false}><Hero><TopBar title="In review" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="No sample review" body="Review details are available for the sample project in TEST MODE." action={{ label: "Back to Projects", onPress: back }} /></Card></View></Screen>;
  const journey = data?.journey as StudentProjectJourney | undefined;
  const project = data?.project as Project | null | undefined;
  const latest = journey?.deliverables.at(-1);
  if (!isTestMode && (!journey || !project || !latest)) return <Screen aboveTabBar={false}><Hero><TopBar title="In review" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="No hand-in found" body="Submit a hand-in from your accepted application first." action={{ label: "Back to Projects", onPress: back }} /></Card></View></Screen>;
  if (!isTestMode) return <Screen aboveTabBar={false}><Hero><TopBar title="Your hand-in" subtitle={project!.title} onBack={back} /></Hero><View style={styles.content}>
    <Card style={styles.card}><View style={styles.row}><Icon name={latest!.rating ? "check-circle" : "clock"} size={space.lg} color={latest!.rating ? colors.status.verified.fg : colors.icon.default} /><Text variant="bodyStrong">{latest!.rating ? "Mentor rating received" : "Waiting for mentor review"}</Text></View><Text variant="small" color="secondary">Attempt {latest!.attempt} · handed in {new Date(latest!.handedInAt).toLocaleDateString()}</Text><Text variant="small">{latest!.link}</Text><Text variant="caption" color="secondary">{latest!.reflection}</Text></Card>
    {latest!.rating ? <Button label="See mentor rating" block onPress={() => router.push({ pathname: "/projects/rating/[id]", params: { id } })} /> : <Chip label="Your mentor will add the rating in the web portal." tone="neutral" />}
    <Button label="Back to application" variant="secondary" block onPress={() => router.push({ pathname: "/projects/status/[id]", params: { id } })} />
  </View></Screen>;
  return <Screen aboveTabBar={false}><Hero><TopBar title="Your project" subtitle="Café landing page · sample" onBack={back} /></Hero><View style={styles.content}>
    <Card style={styles.card}>{demo!.stages.map((stage, index) => <View key={stage.label} style={styles.row}><Icon name={index < 4 ? "check-circle" : "clock"} size={space.lg} color={index < 4 ? colors.status.verified.fg : colors.icon.default} /><Text variant="small">{stage.label}</Text><Text variant="caption" color="secondary">{stage.date}</Text></View>)}</Card>
    <View style={styles.row}><Text variant="subheading">AI first review</Text><Chip label="Demo AI review" tone="butter" /></View><Card style={styles.card}>{demo!.review.map((item) => <View key={item.label} style={styles.row}><Icon name={item.passed ? "check-circle" : "x-circle"} size={space.md} color={item.passed ? colors.status.verified.fg : colors.feedback.error.fg} /><Text variant="small">{item.label}</Text></View>)}<Text variant="caption" color="secondary">Static sample feedback only; no AI model was called.</Text></Card>
    <Button label="See sample verification result" block onPress={() => router.push({ pathname: "/projects/verified/[id]", params: { id } })} /><Button label="Update my hand-in" variant="secondary" block onPress={() => router.push({ pathname: "/projects/hand-in/[id]", params: { id } })} />
  </View></Screen>;
}

const styles = StyleSheet.create({ content: { paddingHorizontal: layout.gutter, gap: gap.loose }, card: { gap: space.md }, row: { flexDirection: "row", alignItems: "center", gap: space.sm } });
