import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { Fragment, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ChallengeRow, KINDS } from "../../components/challenges/ChallengeRow";
import { LoadingScreen } from "../../components/challenges/LoadingScreen";
import { TodayCard } from "../../components/challenges/TodayCard";
import { ModulePlaceholder } from "../../components/ModulePlaceholder";
import {
  Card,
  Divider,
  EmptyState,
  Hero,
  ICON_BADGE_SIZE,
  ListRow,
  ProgressDots,
  Screen,
  SectionHeader,
  SegmentedControl,
  SkillLogo,
  StatusBadge,
  Text,
} from "../../components/ui";
import { getChallengesData, skillRowLabel, type ChallengeKind } from "../../lib/challenges";
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";

const LOGO = 24; // skill logo in the progress rows
const LOGO_INSET = LOGO + space.md; // logo + the row gap: dividers line up with the text
const BADGE_INSET = ICON_BADGE_SIZE + space.md;

type Filter = "all" | ChallengeKind;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...(Object.keys(KINDS) as ChallengeKind[]).map((k) => ({ value: k, label: KINDS[k].label })),
];

/**
 * Challenges (Module 3 home, reference screen): today's challenge (the one strong CTA), the student's
 * skills (still to go first, finished ones with their badge), then every other challenge, filtered by kind.
 */
export default function ChallengesScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const { data, error, reload, refresh } = useLoad(getChallengesData);
  useRefreshOnFocus(refresh); // back from a result: show the new score and passes

  if (data === undefined) return <LoadingScreen title="Challenges" error={error} onRetry={reload} />;
  if (!data) return <ModulePlaceholder title="Challenges" module="Module 3" owner="Azim" pose="laptop" />;
  const { passesToPractise, today, skills, challenges } = data;
  const shown = filter === "all" ? challenges : challenges.filter((c) => c.kind === filter);

  // a challenge opens on its own page (Start is there); today's, once done, opens its result
  const openChallenge = (id: string) => router.push({ pathname: "/challenges/[id]", params: { id } });
  const openResult = (id: string) => router.push({ pathname: "/challenges/result", params: { id } });

  return (
    <Screen>
      <Hero>
        <View style={styles.heading}>
          <Text variant="title">Challenges</Text>
          <Text variant="small" color="secondary">
            Pass {passesToPractise} in a skill to make it Practised
          </Text>
        </View>
      </Hero>

      <View style={styles.content}>
        {today ? (
          <>
            <SectionHeader title="Today’s challenge" />
            <TodayCard challenge={today} onPress={() => (today.done ? openResult(today.id) : openChallenge(today.id))} />
          </>
        ) : null}

        {skills.length ? (
          <>
            <SectionHeader title="Your skills" />
            <Card style={styles.list}>
              {skills.map((s, i) => (
                <Fragment key={s.skill}>
                  {i ? <Divider inset={LOGO_INSET} /> : null}
                  <ListRow
                    title={s.skill}
                    subtitle={skillRowLabel(s)}
                    leading={<SkillLogo skill={s.skill} size={LOGO} />}
                    trailing={s.status === "not_yet" ? <ProgressDots done={s.passed} of={s.of} /> : <StatusBadge status={s.status} />}
                  />
                </Fragment>
              ))}
            </Card>
          </>
        ) : null}

        <SectionHeader title="More challenges" />
        <SegmentedControl accessibilityLabel="Filter challenges by kind" options={FILTERS} value={filter} onChange={setFilter} />
        <Card style={styles.list}>
          {shown.length ? (
            shown.map((c, i) => (
              <Fragment key={c.id}>
                {i ? <Divider inset={BADGE_INSET} /> : null}
                <ChallengeRow challenge={c} onPress={() => openChallenge(c.id)} />
              </Fragment>
            ))
          ) : (
            <EmptyState
              title={filter === "all" ? "No challenges yet" : `No ${KINDS[filter].label} challenges yet`}
              body="New ones arrive each week for the skills on your roadmap."
            />
          )}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.xxs },
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  list: { paddingVertical: space.xs },
});
