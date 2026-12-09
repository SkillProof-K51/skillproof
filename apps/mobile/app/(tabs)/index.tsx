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

  if (!data || error) return <HomeEmpty loading={data === undefined && !error} loadError={error} retry={reload} />;
  const { student, readiness, todaysChallenge, microProjects, passport } = data;
  // The list arrives ranked by the fit engine; Home only picks what goes in the slider.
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
                  eyebrow={i === 0 ? "Best match" : "Good fit"}
                  onView={() => router.push({ pathname: "/projects/[id]", params: { id: project.id, returnTo: "home" } })}
                  onPractise={openChallenges}
                  style={styles.fill}
                />
              )}
            />
          </>
        ) : null}

        {/* Passport snapshot (Module 5) */}
        {passport && (
          <>
            <SectionHeader title="Your passport" />
            <PassportCard passport={passport} onPress={() => router.push("/passport")} />
          </>
        )}
      </View>
    </Screen>
  );
}

function HomeEmpty({ loading, loadError, retry }: { loading: boolean; loadError?: string; retry: () => void }) {
  const router = useRouter();
  const { data: account, error, reload } = useLoad(getMyAccount);
  return (
    <Screen>
      <Hero>
        <Text variant="title">{account ? `Hi, ${account.firstName}` : "Welcome"}</Text>
      </Hero>
      <View style={styles.content}>
        <Card>
          {loading ? (
            <Text color="secondary">Loading your readiness…</Text>
          ) : loadError || error ? (
            <>
              <Text variant="heading">Couldn’t load your profile</Text>
              <Text variant="small" color="secondary" style={styles.emptyBody}>
                {loadError ?? error}
              </Text>
              <Button label="Try again" variant="secondary" onPress={loadError ? retry : reload} style={styles.emptyAction} />
            </>
          ) : (
            <>
              <Text variant="heading">Choose your target role</Text>
              <Text variant="small" color="secondary" style={styles.emptyBody}>
                Your readiness shows how close you are to the skills your target role needs.
              </Text>
              <Button label="Choose target role" onPress={() => router.push("/profile/target-role")} style={styles.emptyAction} />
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
