import { useRouter } from "expo-router";
import { Fragment } from "react";

import { Card, Chip, Divider, EmptyState, IconBadge, ListRow, SectionHeader, Text } from "../ui";
import { loadSavedMatches } from "../../lib/savedMatches";
import { useLoad, useRefreshOnFocus } from "../../lib/useLoad";
import { SavedMatchButton } from "./SavedMatchButton";

export function SavedProjectsSection() {
  const router = useRouter();
  const { data, error, reload, refresh } = useLoad(loadSavedMatches);
  useRefreshOnFocus(refresh);
  return (
    <>
      <SectionHeader title="Saved projects" />

      <Card>
        {error ? <EmptyState title="Couldn't load saved projects" body={error} action={{ label: "Try again", onPress: reload }} />
          : !data ? <Text color="secondary">Loading saved projects…</Text>
            : data.length === 0 ? <EmptyState title="Projects you save will show here" />
              : data.map(({ id, project }, index) => (
          <Fragment key={id}>
            {index > 0 && <Divider />}

            {project ? (
              <ListRow
                title={project.title}
                subtitle={[project.partner, project.skillsLabel].filter(Boolean).join(" · ")}
                leading={<IconBadge icon="briefcase" tone="blue" />}
                trailing={<Chip label={`Fit ${project.fitPercent}%`} tone="verified" />}
                onPress={() => router.push({ pathname: "/projects/[id]", params: { id, returnTo: "profile" } })}
              />
            ) : (
              <>
                <ListRow title="Project no longer available" />
                <SavedMatchButton projectId={id} initiallySaved onSaved={refresh} />
              </>
            )}
          </Fragment>
        ))}
      </Card>
    </>
  );
}
