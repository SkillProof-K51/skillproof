import { gap, layout, space } from "@skillproof/tokens";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  Button,
  Card,
  EmptyState,
  Screen,
  Text,
  useToast,
} from "../../components/ui";

import { ProfileHeader } from "../../components/profile/ProfileHeader";
import { TargetRoleCard } from "../../components/profile/TargetRoleCard";
import { SkillsSection } from "../../components/profile/SkillsSection";
import { SavedProjectsSection } from "../../components/profile/SavedProjectsSection";
import { AboutSection } from "../../components/profile/AboutSection";
import { logOut } from "../../lib/auth";
import {
  getProfileData,
  updateStudentAim,
  type ProfileData,
  type StudentAim,
} from "../../lib/profile";

export default function ProfileScreen() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [aim, setAim] = useState<StudentAim>("internship");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const toast = useToast();

  useEffect(() => {
    let active = true;

    getProfileData()
      .then((result) => {
        if (!active) return;

        setData(result);
        setAim(result?.student.aim ?? "internship");
      })
      .catch((error: unknown) => {
        if (!active) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Couldn't load your profile. Try again.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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

  if (loading) {
    return (
      <Screen>
        <View style={styles.content}>
          <Text color="secondary">Loading your profile...</Text>
        </View>
      </Screen>
    );
  }

  if (loadError) {
    return (
      <Screen>
        <View style={styles.content}>
          <EmptyState title="Couldn't load your profile" body={loadError} />
          <Button label="Log out" variant="secondary" block onPress={leave} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.content}>
        <Text variant="title" accessibilityRole="header">
          My Profile
        </Text>
        {data ? (
          <>
            <ProfileHeader student={data.student} />

            <Text color="secondary">
              {data.student.programme} · Year {data.student.year ?? "Not set"}
            </Text>

            <TargetRoleCard
              targetRole={data.targetRole}
              readiness={data.readiness}
              ready={data.ready}
            />

            <SkillsSection skills={data.skills} />

            <SavedProjectsSection projects={data.projects} />

            <AboutSection
              student={data.student}
              aim={aim}
              onAimChange={(nextAim) => {
                const previous = aim;
                setAim(nextAim);

                updateStudentAim(nextAim).catch((e: unknown) => {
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
            />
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
});
