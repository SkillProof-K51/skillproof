import { Fragment } from "react";

import { Card, Chip, Divider, EmptyState, IconBadge, ListRow, SectionHeader } from "../ui";
import type { ProfileData } from "../../lib/profile";

type Props = {
  projects: ProfileData["projects"];
};

export function SavedProjectsSection({ projects }: Props) {
  return (
    <>
      <SectionHeader title="Saved projects" />

      <Card>
        {projects.length === 0 && (
          <EmptyState title="Projects you save will show here" />
        )}
        {projects.map((project, index) => (
          <Fragment key={project.title}>
            {index > 0 && <Divider />}

            <ListRow
              title={project.title}
              subtitle={`${project.company} · ${project.skills}`}
              leading={<IconBadge icon="briefcase" tone="blue" />}
              trailing={<Chip label={`Fit ${project.fit}%`} tone="verified" />}
            />
          </Fragment>
        ))}
      </Card>
    </>
  );
}
