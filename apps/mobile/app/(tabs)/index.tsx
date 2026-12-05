import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Greeting } from "../../components/home/Greeting";
import { PassportCard } from "../../components/home/PassportCard";
import { ProjectCard } from "../../components/home/ProjectCard";
import { ReadinessCard } from "../../components/home/ReadinessCard";
import { TodayCard } from "../../components/challenges/TodayCard";
import { UnlockCard } from "../../components/home/UnlockCard";
import {
  Button,
  Card,
  Carousel,
  Hero,
  Screen,
  SectionHeader,
  Text,
} from "../../components/ui";
import { getMyAccount } from "../../lib/auth";
import { getHomeData, greetingFor, mascotLine, nextUnlock } from "../../lib/home";
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";

// The slider: the top open matches, then the next locked one as a goal. Everything else → "See all".
const SLIDER_OPEN = 3;
const SLIDER_LOCKED = 1;

/**
 * Home (BitePal-style, Azim 24 Oct): Gem's greeting on the plain page (the garden scene went on
 * 29 Oct — too busy), then the cards — readiness for the target role first, then today's challenge
 * (the one strong CTA), micro-projects, passport.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { data, error, reload, refresh } = useLoad(getHomeData);
  useRefreshOnFocus(refresh);

  if (error) return <HomeEmpty homeError={error} onRetry={reload} />;
  if (data === undefined) return <HomeEmpty loading />;
  if (!data) return <HomeEmpty />;
  const { student, readiness, todaysChallenge, microProjects, passport } = data;
  // Show live project cards without implying a Fit score until Module 2 supplies project matching.
  const slider = [
    ...microProjects.filter((p) => !p.lockedBy).slice(0, SLIDER_OPEN),
    ...microProjects.filter((p) => p.lockedBy).slice(0, SLIDER_LOCKED),
  ];
  const unlock = nextUnlock(data);
  const openProjects = () => router.push("/projects");
  const openChallenges = () => router.push("/challenges");

  return (
    <Screen>
      <Hero>
        <Greeting
          hello={`${greetingFor(new Date())}, ${student.firstName}!`}
          line={mascotLine(data)}
          initials={student.initials}
        />
      </Hero>

      <View style={styles.content}>
        <ReadinessCard
          readiness={readiness}
          pathLabel={student.pathLabel}
          onPressRoadmap={() => router.push("/progress")}
          onPressNext={openChallenges}
        />

        {/* Today's challenge (Module 3) — the one strong CTA on this screen while it is to do */}
        {todaysChallenge ? (
          <>
            <SectionHeader title="Today’s challenge" />
            <TodayCard
              challenge={todaysChallenge}
              onPress={() =>
                todaysChallenge.done ? openChallenges() : router.push({ pathname: "/challenges/[id]", params: { id: todaysChallenge.id } })
              }
            />
            {unlock ? (
              <UnlockCard
                challenge={todaysChallenge}
                projectTitle={unlock.project.title}
                remaining={unlock.remaining}
                onPress={openProjects}
              />
            ) : null}
          </>
        ) : null}

        {/* Micro-projects (Module 4) */}
        {slider.length ? (
          <>
            <SectionHeader title="Micro-projects for you" link="See all" onPressLink={openProjects} />
            <Carousel
              items={slider}
              keyExtractor={(p) => p.id}
              accessibilityLabel="Micro-projects for you, swipe for more"
              renderItem={(project, i) => (
                <ProjectCard
                  project={project}
                  eyebrow={project.fitPercent === undefined ? "Open project" : i === 0 ? "Best match" : "Good fit"}
                  onView={openProjects}
                  onPractise={openChallenges}
                  style={styles.fill}
                />
              )}
            />
          </>
        ) : null}

        {/* Passport snapshot (Module 5) */}
        <SectionHeader title="Your passport" />
        <PassportCard passport={passport} onPress={() => router.push("/passport")} />
      </View>
    </Screen>
  );
}

/**
 * Outside TEST MODE until Modules 2–4 fill Home: who is signed in, read back from the database —
 * proof that sign-up made their profile — and what will appear here.
 */
function HomeEmpty({ homeError, loading, onRetry }: { homeError?: string; loading?: boolean; onRetry?: () => void }) {
  const { data: account, error, reload } = useLoad(getMyAccount);
  return (
    <Screen>
      <Hero>
        <Text variant="title">{account ? `Hi, ${account.firstName}` : "Welcome"}</Text>
      </Hero>
      <View style={styles.content}>
        <Card>
          {homeError || error ? (
            <>
              <Text variant="heading">Couldn’t load your profile</Text>
              <Text variant="small" color="secondary" style={styles.emptyBody}>
                {homeError ?? error}
              </Text>
              <Button label="Try again" variant="secondary" onPress={onRetry ?? reload} style={styles.emptyAction} />
            </>
          ) : loading ? (
            <Text variant="small" color="secondary">Loading your skills and projects…</Text>
          ) : (
            <>
              <Text variant="heading">{account?.jobRole ? `Working towards ${account.jobRole}` : "You’re in"}</Text>
              <Text variant="small" color="secondary" style={styles.emptyBody}>
                Choose a target role and build your skill record to see your real readiness, challenges and projects here.
              </Text>
            </>
          )}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  fill: { flexGrow: 1 },
  emptyBody: { marginTop: space.xs },
  emptyAction: { marginTop: space.md, alignSelf: "flex-start" },
});
