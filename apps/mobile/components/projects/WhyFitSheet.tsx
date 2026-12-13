import { space } from "@skillproof/tokens";
import { Fragment, useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { getMatchExplanation, suggestionLabel } from "../../lib/aiSuggestions";
import { skillCreditPercent } from "../../lib/fitEngine";
import type { Project } from "../../lib/projects";
import { useLoad } from "../../lib/useLoad";
import { BottomSheet, Button, Card, Chip, Divider, ListRow, SkillLogo, StatusBadge, Text } from "../ui";
import { ProgressBar } from "../ui/ProgressBar";

type Props = {
  project: Project;
  visible: boolean;
  onClose: () => void;
};

const CONTRIBUTION = {
  verified: "Counts in full",
  practised: "Counts half",
  not_yet: "Earns no points yet",
};

function MatchSuggestion({ project }: { project: Project }) {
  const load = useCallback(() => getMatchExplanation(project.id, project.requiredSkills), [project]);
  const { data, error, reload } = useLoad(load);
  return (
    <Card tone="role" style={styles.explanation}>
      <Text variant="subheading">Why this match?</Text>
      {data && <Chip label={suggestionLabel(data.source)} icon="ai" />}
      <Text variant="small" color="secondary" accessibilityLiveRegion="polite">
        {error ?? data?.sentences.join(" ") ?? "Preparing your AI explanation…"}
      </Text>
      {error && <Button label="Try again" variant="text" onPress={reload} />}
    </Card>
  );
}

export function WhyFitSheet({ project, visible, onClose }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Why Fit ${project.fitPercent}%`}>
      <Text variant="small" color="secondary">{project.title}</Text>
      <ProgressBar percent={project.fitPercent} />

      {project.requiredSkills.length ? (
        <>
          <Text variant="sectionLabel" color="secondary">Required skills</Text>
          <View style={styles.skills}>
            {project.requiredSkills.map((skill, index) => (
              <Fragment key={skill.id}>
                {index > 0 && <Divider />}
                <View style={styles.skill}>
                  <ListRow
                    title={skill.name}
                    subtitle={CONTRIBUTION[skill.status]}
                    leading={<SkillLogo skill={skill.name} />}
                    trailing={<StatusBadge status={skill.status} />}
                  />
                  <ProgressBar percent={skillCreditPercent(skill.status)} />
                </View>
              </Fragment>
            ))}
          </View>
          <Card tone="role" style={styles.explanation}>
            <Text variant="subheading">How your Fit adds up</Text>
            <Text variant="small" color="secondary">Every required skill has the same weight. Your Fit is the percentage earned across those skills.</Text>
          </Card>
        </>
      ) : (
        <Text color="secondary">This project hasn’t listed any required skills yet.</Text>
      )}

      {visible && project.requiredSkills.length > 0 && <MatchSuggestion project={project} />}
      <Button label="Done" variant="secondary" block onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  skills: { gap: space.xs, marginTop: space.xxs },
  skill: { paddingBottom: space.xs },
  explanation: { gap: space.xs },
});
