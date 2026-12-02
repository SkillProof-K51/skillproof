import { colors, gap, layout, radius, space } from "@skillproof/tokens";
import { Fragment, useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  Button,
  Card,
  Divider,
  EmptyState,
  Screen,
  SkillLogo,
  Text,
  useToast,
} from "../../components/ui";

import { logOut } from "../../lib/auth";
import {
  getProfileData,
  updateStudentAim,
  type StudentAim,
} from "../../lib/profile";

const LOGO = 22;
const AIM_OPTIONS = [
  { value: "internship", label: "Internship" },
  { value: "first_job", label: "First Job" },
  { value: "freelance", label: "Freelance" },
] as const;

const DEMO_PROJECTS = [
  {
    title: "Café landing page (sample)",
    company: "Contoh Tech",
    skills: "HTML and CSS · React",
    fit: 86,
  },
  {
    title: "Clinic booking form (sample)",
    company: "Teratai Digital",
    skills: "HTML and CSS · JavaScript",
    fit: 74,
  },
];

const AVATAR_SIZE = 64;
const READINESS_SIZE = 100;
const PROJECT_ICON_SIZE = 56;
const ABOUT_ICON_SIZE = 44;

export default function ProfileScreen() {
  const data = getProfileData();

  const [aim, setAim] = useState<StudentAim>(data?.student.aim ?? "internship");

  const toast = useToast();

  const leave = () =>
    logOut().then(
      ({ demo }) => demo && toast({ message: "Test mode: you stay signed in" }),
      (e: unknown) =>
        toast({
          message:
            e instanceof Error ? e.message : "Couldn't log out. Try again.",
          tone: "error",
        }),
    );

  const aimLabel =
    AIM_OPTIONS.find((option) => option.value === aim)?.label ?? "Internship";

  return (
    <Screen>
      <View style={styles.content}>
        {data ? (
          <>
            {/* Profile header */}
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Text variant="title">AS</Text>
              </View>

              <View style={styles.profileInfo}>
                <Text variant="title">{data.student.name}</Text>

                <Text color="secondary">
                  {data.student.programme} (BITS) · Year{" "}
                  {data.student.year ?? "Not set"}
                </Text>
              </View>
            </View>

            {/* Target role + readiness */}
            <Card style={styles.targetCard}>
              <View style={styles.targetLayout}>
                <View style={styles.readinessCircle}>
                  <View style={styles.circleInner}>
                    <Text variant="subheading">{data.readiness}%</Text>
                  </View>
                </View>

                <View style={styles.targetInfo}>
                  <Text color="secondary">Target role</Text>

                  <Text variant="subheading">{data.targetRole}</Text>

                  <Text color="secondary">
                    {data.ready
                      ? "Ready to apply"
                      : "Ready at 70% · Keep practising to improve your readiness"}
                  </Text>
                </View>

                <Text color="secondary">›</Text>
              </View>
            </Card>

            {/* Skills */}
            <View style={styles.sectionHeading}>
              <Text color="secondary">Skills you&apos;ve used</Text>
              <Text variant="subheading">Edit ›</Text>
            </View>

            <Card>
              <View style={styles.skillsWrap}>
                {data.skills.map((skill) => (
                  <View key={skill.skill} style={styles.skillChip}>
                    <SkillLogo skill={skill.skill} size={LOGO} />

                    <Text color="secondary">{skill.skill}</Text>
                  </View>
                ))}
              </View>

              <Text color="secondary">
                These only pick your first challenges. Challenges and mentors
                prove a skill.
              </Text>
            </Card>

            {/* Saved projects */}
            <View style={styles.sectionHeading}>
              <Text color="secondary">Saved projects</Text>
              <Text variant="subheading">See all ›</Text>
            </View>

            <Card style={styles.projectsCard}>
              {DEMO_PROJECTS.map((project, index) => (
                <Fragment key={project.title}>
                  {index > 0 && <Divider />}

                  <View style={styles.projectRow}>
                    <View style={styles.projectIcon}>
                      <Text color="secondary">▣</Text>
                    </View>

                    <View style={styles.projectInfo}>
                      <Text variant="subheading">{project.title}</Text>

                      <Text color="secondary">
                        {project.company} · {project.skills}
                      </Text>
                    </View>

                    <View style={styles.fitBadge}>
                      <Text color="success">Fit {project.fit}%</Text>
                    </View>
                  </View>
                </Fragment>
              ))}
            </Card>

            {/* About you */}
            <Text color="secondary">About you</Text>

            <Card style={styles.aboutCard}>
              <View style={styles.aboutRow}>
                <View style={styles.aboutIcon}>
                  <Text>♧</Text>
                </View>

                <View style={styles.aboutInfo}>
                  <Text variant="subheading">Programme</Text>

                  <Text color="secondary">
                    {data.student.programme} (BITS) · Year{" "}
                    {data.student.year ?? "Not set"}
                  </Text>
                </View>

                <Text color="secondary">›</Text>
              </View>

              <Divider />

              <View style={styles.aboutRow}>
                <View style={styles.aboutIcon}>
                  <Text>♙</Text>
                </View>

                <View style={styles.aboutInfo}>
                  <Text variant="subheading">Aiming for</Text>

                  <Text color="secondary">An {aimLabel.toLowerCase()}</Text>
                </View>

                <Text color="secondary">›</Text>
              </View>

              <View style={styles.aimControl}>
                {AIM_OPTIONS.map((option) => {
                  const selected = aim === option.value;

                  return (
                    <View
                      key={option.value}
                      style={[styles.aimOption, selected && styles.aimSelected]}
                      onTouchEnd={() => {
                        if (selected) return;

                        const previous = aim;
                        setAim(option.value);

                        updateStudentAim(option.value).catch((e: unknown) => {
                          setAim(previous);

                          toast({
                            message:
                              e instanceof Error
                                ? e.message
                                : "Couldn't save your aim. Try again.",
                            tone: "error",
                          });
                        });
                      }}
                    >
                      <Text color={selected ? "success" : "secondary"}>
                        {option.label}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Divider />

              <View style={styles.aboutRow}>
                <View style={styles.aboutIcon}>
                  <Text>✉</Text>
                </View>

                <View style={styles.aboutInfo}>
                  <Text variant="subheading">Email</Text>

                  <Text color="secondary">aina@example.com</Text>
                </View>
              </View>
            </Card>
          </>
        ) : (
          <Card>
            <EmptyState
              icon="user"
              title="Your profile will appear here"
              body="Complete your profile to see your skills and target role."
            />
          </Card>
        )}

        <Button label="Log out" variant="secondary" block onPress={leave} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
    paddingTop: space.xl,
    gap: gap.loose,
  },

  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
  },

  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.bg.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  profileInfo: {
    flex: 1,
    gap: space.xxs,
  },

  targetCard: {
    padding: space.lg,
  },

  targetLayout: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  readinessCircle: {
    width: READINESS_SIZE,
    height: READINESS_SIZE,
    borderRadius: radius.full,
    borderWidth: 6,
    borderColor: colors.accent.progress,
    alignItems: "center",
    justifyContent: "center",
  },

  circleInner: {
    alignItems: "center",
    justifyContent: "center",
  },

  targetInfo: {
    flex: 1,
    gap: space.xxs,
  },

  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginBottom: space.md,
  },

  skillChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    backgroundColor: colors.bg.subtle,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
  },

  projectsCard: {
    gap: space.md,
  },

  projectRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  projectIcon: {
    width: PROJECT_ICON_SIZE,
    height: PROJECT_ICON_SIZE,
    borderRadius: radius.lg,
    backgroundColor: colors.accent.skySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  projectInfo: {
    flex: 1,
    gap: space.xxs,
  },

  fitBadge: {
    backgroundColor: colors.status.verified.bg,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
  },

  aboutCard: {
    gap: space.md,
  },

  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },

  aboutIcon: {
    width: ABOUT_ICON_SIZE,
    height: ABOUT_ICON_SIZE,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.subtle,
    alignItems: "center",
    justifyContent: "center",
  },

  aboutInfo: {
    flex: 1,
    gap: space.xxs,
  },

  aimControl: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },

  aimOption: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.default,
  },

  aimSelected: {
    backgroundColor: colors.accent.skySoft,
    borderColor: colors.accent.brand,
  },
});
