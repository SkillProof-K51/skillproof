import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { LoadingScreen } from "../../components/challenges/LoadingScreen";
import { ModulePlaceholder } from "../../components/ModulePlaceholder";
import { PassportBadges } from "../../components/passport/PassportBadges";
import { PassportCover } from "../../components/passport/PassportCover";
import { QrSheet } from "../../components/passport/QrSheet";
import { SharingCard } from "../../components/passport/SharingCard";
import { ShownSkillsSheet } from "../../components/passport/ShownSkillsSheet";
import { SkillEvidenceList } from "../../components/passport/SkillEvidenceList";
import { Card, Dialog, EmptyState, Hero, Screen, SectionHeader, Text, useToast } from "../../components/ui";
import {
  deletePassportLink,
  getPassportData,
  passportBadges,
  renewPassportLink,
  saveShownSkills,
  setPassportPublic,
  type PassportData,
} from "../../lib/passport";
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";

/** The confirmations this screen asks before a change that can't be taken back quietly. */
type Ask = "public" | "newLink" | "deleteLink" | null;

/**
 * Skill Passport (Module 5 home, reference screen): the open passport, its badges, who can see it
 * (public switch with consent, skills shown, Share link, QR code, a new link or none), then every
 * skill with its evidence. Each save re-reads the passport from the database, so the screen shows
 * what was stored; a failure is an error toast that stays (rule 11).
 */
export default function PassportScreen() {
  const { data, error, reload, refresh } = useLoad(getPassportData);
  useRefreshOnFocus(refresh); // a challenge just passed shows up when the student comes back

  if (data === undefined) return <LoadingScreen title="Skill Passport" error={error} onRetry={reload} loading="Getting your passport." />;
  if (data === null) return <ModulePlaceholder title="Skill Passport" module="Module 5" owner="Azim" pose="graduate" />;
  return <Passport data={data} refresh={refresh} />;
}

function Passport({ data, refresh }: { data: PassportData; refresh: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [ask, setAsk] = useState<Ask>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);

  const { skills, share } = data;
  const verified = skills.filter((s) => s.status === "verified");
  const practised = skills.filter((s) => s.status === "practised");
  const shown = skills.filter((s) => s.shown).map((s) => s.id);

  // save, then read back what the database stored; a failure stays on screen until tapped
  const save = async (action: () => Promise<void>, done: string) => {
    setAsk(null);
    try {
      await action();
      toast({ message: done, tone: "success" });
    } catch (e) {
      toast({ message: `Couldn’t save. ${e instanceof Error ? e.message : "Try again."}`, tone: "error" });
    }
    refresh();
  };
  const openSheet = () => {
    setDraft(shown);
    setSheetOpen(true);
  };
  const saveShown = () => {
    setSheetOpen(false);
    save(() => saveShownSkills(skills.map((s) => s.id), draft), `Saved: ${draft.length} of ${skills.length} skills shown`);
  };
  const shareLink = async () => {
    if (!share.url) return;
    try {
      await Share.share({ message: `My SkillProof passport: ${share.url}` });
    } catch (e) {
      // closing the share sheet is a choice, not a failure (the web rejects with AbortError)
      if (e instanceof Error && e.name === "AbortError") return;
      toast({ message: "Sharing isn’t available here. Copy the link from your passport instead.", tone: "error" });
    }
  };

  return (
    <Screen>
      <Hero>
        <View style={styles.heading}>
          <Text variant="title" accessibilityRole="header">
            Skill Passport
          </Text>
          <Text variant="small" color="secondary">
            Your proven skills, ready to share
          </Text>
        </View>
      </Hero>

      <View style={styles.content}>
        <PassportCover student={data.student} verified={verified.length} practised={practised.length} share={share} />
        {skills.length ? (
          <>
            <PassportBadges badges={passportBadges(data)} onUnlockMore={() => router.navigate("/challenges")} />
            <SectionHeader title="Sharing" />
            <SharingCard
              isPublic={share.isPublic}
              shownCount={shown.length}
              total={skills.length}
              onTogglePublic={(on) => (on ? setAsk("public") : save(() => setPassportPublic(false), "Your passport is private now"))}
              onChooseSkills={openSheet}
              onShare={shareLink}
              onShowQr={() => setQrOpen(true)}
              onNewLink={() => setAsk("newLink")}
              onDeleteLink={() => setAsk("deleteLink")}
            />
            {verified.length ? (
              <>
                <SectionHeader title="Verified by a mentor" />
                <SkillEvidenceList skills={verified} />
              </>
            ) : null}
            {practised.length ? (
              <>
                <SectionHeader title="Practised in challenges" />
                <SkillEvidenceList skills={practised} />
              </>
            ) : null}
          </>
        ) : (
          <Card>
            <EmptyState
              icon="id-card"
              title="Your passport is empty for now"
              body="Pass challenges in a skill to add it as Practised. A mentor-reviewed project makes it Verified."
              action={{ label: "Go to challenges", variant: "primary", onPress: () => router.navigate("/challenges") }}
            />
          </Card>
        )}
      </View>

      {/* consent before anything goes public (PDPA) — never flip the switch without it */}
      <Dialog
        visible={ask === "public"}
        title="Make your passport public?"
        body="Anyone with your link will see your name, the skills you choose and their evidence. New skills you prove are added unless you hide them. You can make it private again at any time."
        confirm={{ label: "Make public", onPress: () => save(() => setPassportPublic(true), "Your passport is public") }}
        cancel={{ label: "Not now", onPress: () => setAsk(null) }}
        onClose={() => setAsk(null)}
      />
      <Dialog
        visible={ask === "newLink"}
        title="Make a new link?"
        body="Your current link and QR code stop working straight away. Anyone you gave them to will need the new one."
        confirm={{ label: "New link", onPress: () => save(renewPassportLink, "New link ready") }}
        cancel={{ label: "Keep this one", onPress: () => setAsk(null) }}
        onClose={() => setAsk(null)}
      />
      <Dialog
        visible={ask === "deleteLink"}
        title="Delete your link?"
        body="Your public page is gone and your passport is private. Turning it public again gives you a new link."
        confirm={{ label: "Delete link", onPress: () => save(deletePassportLink, "Link deleted. Your passport is private") }}
        cancel={{ label: "Keep it", onPress: () => setAsk(null) }}
        onClose={() => setAsk(null)}
      />
      <ShownSkillsSheet visible={sheetOpen} skills={skills} value={draft} onChange={setDraft} onSave={saveShown} onClose={() => setSheetOpen(false)} />
      {share.link && share.url ? (
        <QrSheet visible={qrOpen && share.isPublic} onClose={() => setQrOpen(false)} name={data.student.name} link={share.link} url={share.url} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.xxs },
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
});
