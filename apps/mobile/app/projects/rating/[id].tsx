import { colors, gap, layout, space } from "@skillproof/tokens";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, Chip, EmptyState, Hero, Icon, Screen, Text, TopBar } from "../../../components/ui";
import { getProjectJourney, getStudentProjectJourney, type StudentProjectJourney } from "../../../lib/project-journey";
import { isTestMode } from "../../../lib/testMode";
import { useLoad } from "../../../lib/useLoad";

const RUBRIC = ["Meets the project brief", "Works as described", "Clear and usable", "Technical practices", "Explains the work"];

export default function ProjectRatingScreen() {
  const router = useRouter();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => isTestMode ? Promise.resolve(null) : getStudentProjectJourney(id), [id]);
  const { data, error, reload } = useLoad(load);
  const demo = getProjectJourney(id);
  const back = () => router.dismissTo("/(tabs)/projects");
  if (error) return <Screen aboveTabBar={false}><Hero><TopBar title="Rating" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Couldn't load the rating" body={error} action={{ label: "Try again", onPress: reload }} /></Card></View></Screen>;
  if (!isTestMode && !data) return <Screen aboveTabBar={false}><Hero><TopBar title="Rating" onBack={back} /></Hero><View style={styles.content}><Card><Text variant="small">Loading rating…</Text></Card></View></Screen>;
  if (isTestMode && !demo) return <Screen aboveTabBar={false}><Hero><TopBar title="Rating" onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="No sample rating" body="This preview is available for the sample project in TEST MODE." action={{ label: "Back to Projects", onPress: back }} /></Card></View></Screen>;
  if (!isTestMode) {
    const journey = data as StudentProjectJourney;
    const rated = [...journey.deliverables].reverse().find((item) => item.rating)?.rating;
    if (!rated) return <Screen aboveTabBar={false}><Hero><TopBar title="Rating" subtitle={journey.projectTitle} onBack={back} /></Hero><View style={styles.content}><Card><EmptyState title="Not rated yet" body="Your mentor has not submitted a rating for this hand-in yet." action={{ label: "Back to application", onPress: () => router.push({ pathname: "/projects/status/[id]", params: { id } }) }} /></Card></View></Screen>;
    return <Screen aboveTabBar={false}><Hero><TopBar title="Mentor rating" subtitle={journey.projectTitle} onBack={back} /></Hero><View style={styles.content}>
      <Card style={styles.card}><View style={styles.overall}><View><Text variant="caption" color="secondary">Overall</Text><Text variant="display">{rated.score}<Text variant="bodyStrong" color="secondary"> / 5</Text></Text></View><Chip label={rated.score >= 3 ? "Verified" : "Revision needed"} tone={rated.score >= 3 ? "verified" : "neutral"} /></View>
        {rated.scores.map((score, index) => <View key={RUBRIC[index]} style={styles.ratingRow}><Text variant="small" style={styles.flex}>{RUBRIC[index]}</Text><View style={styles.stars}>{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={space.md} weight="fill" color={i < score ? colors.accent.butter : colors.icon.muted} />)}</View></View>)}
      </Card><Card style={styles.card}><Text variant="label">From your mentor</Text><Text variant="small">{rated.comment || "No written comment was added."}</Text></Card>
      <Chip label="Rating submitted by your project mentor" tone="neutral" /><Button label="Back to Projects" block onPress={back} />
    </View></Screen>;
  }
  return <Screen aboveTabBar={false}><Hero><TopBar title="Rating" subtitle="Sample mentor rating" onBack={back} /></Hero><View style={styles.content}><Card style={styles.card}><View style={styles.overall}><View><Text variant="caption" color="secondary">Overall</Text><Text variant="display">{demo!.verificationScore}<Text variant="bodyStrong" color="secondary"> / 5</Text></Text></View><Chip label={demo!.decision === "verified" ? `${demo!.verifiedSkill} Verified` : "Revise"} tone={demo!.decision === "verified" ? "verified" : "neutral"} /></View>{demo!.ratings.map((item) => <View key={item.label} style={styles.ratingRow}><Text variant="small" style={styles.flex}>{item.label}</Text><View style={styles.stars}>{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={space.md} weight="fill" color={i < item.score ? colors.accent.butter : colors.icon.muted} />)}</View></View>)}</Card><Card style={styles.card}><Text variant="label">From your mentor</Text><Text variant="small">{demo!.mentorComment}</Text></Card><Chip label="TEST MODE · sample rating; passport unchanged" tone="butter" /><Button label="Back to Projects" block onPress={back} /></View></Screen>;
}

const styles = StyleSheet.create({ content: { paddingHorizontal: layout.gutter, gap: gap.loose }, card: { gap: space.md }, overall: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, ratingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm, borderTopWidth: 1, borderColor: colors.border.default, paddingTop: space.sm }, stars: { flexDirection: "row", gap: space.xxs }, flex: { flex: 1 } });
