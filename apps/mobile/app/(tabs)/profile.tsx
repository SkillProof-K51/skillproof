import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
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
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";
import { logOut } from "../../lib/auth";
import {
  getProfileData,
  updateStudentAim,
  type StudentAim,
} from "../../lib/profile";

export default function ProfileScreen() {
  const router = useRouter();
  const { data, error: loadError, reload, refresh } = useLoad(getProfileData);
  useRefreshOnFocus(refresh);
  const [selectedAim, setSelectedAim] = useState<StudentAim>();
  const aim = selectedAim ?? data?.student.aim ?? "internship";
  const savingAim = useRef(false);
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

  if (data === undefined && !loadError) {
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
          <EmptyState
            title="Couldn't load your profile"
            body={loadError}
            action={{ label: "Try again", onPress: reload }}
          />
          <Button label="Log out" variant="secondary" block onPress={leave} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.content}>
        {data ? (
          <>
            <ProfileHeader student={data.student} />

            <TargetRoleCard
              targetRole={data.targetRole}
              readiness={data.readiness}
              ready={data.ready}
              onEditRole={() => router.push("/profile/target-role")}
              onOpenReadiness={data.hasTargetRole ? () => router.push("/progress") : undefined}
            />

            <SkillsSection skills={data.skills} onSaved={refresh} />

            <SavedProjectsSection />

            <AboutSection
              student={data.student}
              aim={aim}
              onEditProgramme={() => router.push("/profile/study-details")}
              onAimChange={(nextAim) => {
                if (savingAim.current) return;
                savingAim.current = true;
                const previous = selectedAim;
                setSelectedAim(nextAim);

                updateStudentAim(nextAim).catch((e: unknown) => {
                  setSelectedAim(previous);

                  toast({
                    message:
                      e instanceof Error
                        ? e.message
                        : "Couldn't save your aim. Try again.",
                    tone: "error",
                  });
                }).finally(() => {
                  savingAim.current = false;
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
