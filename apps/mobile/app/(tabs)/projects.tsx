import { gap, layout, space } from "@skillproof/tokens";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ProjectCard } from "../../components/home/ProjectCard";
import { Button, Card, Chip, Hero, Screen, SegmentedControl, Text } from "../../components/ui";
import { getProjectBoardData, getProjectTabExample, type ProjectListApplication } from "../../lib/projects";
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";

const applicationStatusLabels: Record<ProjectListApplication["status"], string> = { applied: "Applied", accepted: "Accepted", rejected: "Not accepted", withdrawn: "Withdrawn", completed: "Completed" };

/** Project matches, applications and completed work. */
export default function ProjectsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<"for-you" | "applied" | "done">("for-you");
  const { data: board, error, reload, refresh } = useLoad(getProjectBoardData);
  useRefreshOnFocus(refresh);

  if (error) return <Screen><Hero><Text variant="title">Projects</Text></Hero><View style={styles.content}><Card><Text variant="heading">Couldn’t load projects</Text><Text variant="small" color="secondary">{error}</Text><Button label="Try again" variant="secondary" onPress={reload} /></Card></View></Screen>;
  if (!board) return <Screen><Hero><Text variant="title">Projects</Text></Hero><View style={styles.content}><Card><Text variant="small" color="secondary">Loading projects…</Text></Card></View></Screen>;

  const openProjects = board.projects.filter((project) => !project.lockedBy);
  const lockedProjects = board.projects.filter((project) => project.lockedBy);
  const example = filter === "for-you" ? null : getProjectTabExample(filter);
  const applications = board.applications.filter((application) => filter === "applied" ? application.status !== "completed" : application.status === "completed");
  const openProject = (id: string) => router.push({ pathname: "/projects/[id]", params: { id } });
  const practise = () => router.navigate("/(tabs)/challenges");

  return (
    <Screen>
      <Hero>
        <View style={styles.heading}>
          <Text variant="title">Projects</Text>
          <Text variant="small" color="secondary">Real briefs from companies. A mentor&apos;s rating makes a skill Verified.</Text>
        </View>
      </Hero>
      <View style={styles.content}>
        <SegmentedControl
          options={[{ value: "for-you", label: "For you" }, { value: "applied", label: "Applied" }, { value: "done", label: "Done" }]}
          value={filter}
          onChange={setFilter}
          accessibilityLabel="Filter projects"
        />
        {filter === "for-you" ? (
          <>
            {board.projects.length === 0 && <Card><Text color="secondary">No open projects yet.</Text></Card>}
            {openProjects.map((project, index) => (
              <ProjectCard key={project.id} project={project} eyebrow={project.fitPercent === undefined ? "Open project" : index === 0 ? "Best match" : "Good fit"} onView={() => openProject(project.id)} onPractise={practise} />
            ))}
            {lockedProjects.length ? (
              <>
                <Text variant="sectionLabel" color="secondary">Locked</Text>
                {lockedProjects.map((project) => (
                  <View key={project.id}>
                    <ProjectCard project={project} eyebrow="Locked" onView={() => openProject(project.id)} onPractise={practise} />
                    <Button label="View project" variant="text" onPress={() => openProject(project.id)} />
                  </View>
                ))}
              </>
            ) : null}
          </>
        ) : example ? (
          <Card style={styles.applicationCard}>
            <View style={styles.row}>
              <View style={styles.grow}>
                <Text variant="sectionLabel" color={filter === "applied" ? "practised" : "verified"}>{example.statusLabel}</Text>
                <Text variant="heading">{example.title}</Text>
                <Text variant="caption" color="secondary">{example.summary}</Text>
              </View>
              <Chip label={example.badgeLabel} tone={filter === "applied" ? "practised" : "verified"} />
            </View>
            <Button
              label={example.actionLabel}
              variant="secondary"
              block
              onPress={() => router.push({ pathname: filter === "applied" ? "/projects/status/[id]" : "/projects/rating/[id]", params: { id: example.projectId } })}
            />
          </Card>
        ) : applications.length ? applications.map((application) => (
          <Card key={application.id} style={styles.applicationCard}>
            <View style={styles.row}>
              <View style={styles.grow}>
                <Text variant="sectionLabel" color={application.status === "completed" ? "verified" : "practised"}>{applicationStatusLabels[application.status]}</Text>
                <Text variant="heading">{application.title}</Text>
                <Text variant="caption" color="secondary">{application.summary}</Text>
              </View>
              <Chip label={applicationStatusLabels[application.status]} tone={application.status === "completed" ? "verified" : "practised"} />
            </View>
            <Button
              label={application.status === "completed" ? "View rating" : "View application"}
              variant="secondary"
              block
              onPress={() => router.push({ pathname: application.status === "completed" ? "/projects/rating/[id]" : "/projects/status/[id]", params: { id: application.id } })}
            />
          </Card>
        )) : <Card><Text variant="small" color="secondary">{filter === "applied" ? "Your applications will appear here." : "Completed projects will appear here."}</Text></Card>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.xxs },
  content: { paddingHorizontal: layout.gutter, gap: gap.loose },
  applicationCard: { gap: space.md },
  row: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: space.sm },
  grow: { flex: 1, gap: space.xs },
});
