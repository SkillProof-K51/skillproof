import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Card, Chip, Divider, EmptyState, Hero, ListRow, ProgressRing, Screen, SectionHeader, SkillLogo, StatusBadge, Text, TopBar } from "../components/ui";
import { getStudentReadiness } from "../lib/readiness";
import { useLoad, useRefreshOnFocus } from "../lib/useLoad";

const GAUGE_SIZE = 220;
const LOGO = 24;
const SLOT = LOGO * 2 + space.xxs; // room for a combined skill's two logos, so the rows line up
const INSET = SLOT + space.md;

export default function ProgressScreen() {
  const router = useRouter();
  const { data: current, error, reload, refresh } = useLoad(getStudentReadiness);
  useRefreshOnFocus(refresh);
  const skills = current ? [...current.skills].sort((a, b) => b.weight - a.weight) : [];

  return (
    <Screen aboveTabBar={false}>
      <Hero>
        <TopBar title="Readiness" subtitle={current?.role} />
      </Hero>

      <View style={styles.content}>
        {error ? (
          <Card>
            <EmptyState title="Couldn't load your readiness" body={error} action={{ label: "Try again", onPress: reload }} />
          </Card>
        ) : current === undefined ? (
          <Text color="secondary">Loading your readiness…</Text>
        ) : current ? (
          <>
            <Card style={styles.summary}>
              <ProgressRing shape="half" size={GAUGE_SIZE} percent={current.percent} caption="ready" />
              <Chip label={`Ready at ${current.readyAt}%`} tone={current.ready ? "verified" : "neutral"} icon={current.ready ? "check" : undefined} />
              <Text variant="small" color="secondary" align="center">
                {skills.length === 0
                  ? "A skills roadmap hasn’t been added for this role yet."
                  : current.ready
                    ? `You’ve reached the readiness target for ${current.role}.`
                    : `${current.pointsToReady} percentage points to reach the readiness target.`}
              </Text>
            </Card>
            {skills.length > 0 && (
              <>
                <SectionHeader title="Your skills, by what employers ask for" />
                <Card style={styles.list}>
                  {skills.map((skill, index) => (
                    <Fragment key={skill.id}>
                      {index > 0 && <Divider inset={INSET} />}
                      <ListRow
                        title={skill.name}
                        subtitle={`${skill.weight}% of this role’s Readiness`}
                        leading={<View style={styles.slot}><SkillLogo skill={skill.name} size={LOGO} /></View>}
                        trailing={<StatusBadge status={skill.status} />}
                      />
                    </Fragment>
                  ))}
                </Card>
                <Card style={styles.explainer}>
                  <Text variant="subheading">Why {current.percent}%</Text>
                  <Text>
                    Readiness adds up what you’ve earned for each skill, weighted by how often employers ask for it.
                  </Text>
                </Card>
                <Text variant="small" color="secondary" align="center">
                  Verified counts in full, Practised counts half, and Not yet counts zero.
                </Text>
                <Button label="Explore challenges" icon="arrow-right" block onPress={() => router.navigate("/challenges")} />
              </>
            )}
          </>
        ) : (
          <Card>
            <EmptyState
              icon="chart"
              title="Choose your target role"
              body="Pick a role to see its skill requirements and your readiness."
              action={{ label: "Choose target role", variant: "primary", onPress: () => router.push("/profile/target-role") }}
            />
          </Card>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  summary: { alignItems: "center", gap: space.sm },
  explainer: { gap: space.xs },
  list: { paddingVertical: space.xs },
  slot: { width: SLOT, alignItems: "center" },
});
