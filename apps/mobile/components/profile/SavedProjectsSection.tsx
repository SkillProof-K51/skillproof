import { Fragment } from "react";

import { Card, Divider, IconBadge, ListRow, Text } from "../ui";
import type { ProfileData } from "../../lib/profile";

type Props = {
  projects: ProfileData["projects"];
};

export function SavedProjectsSection({ projects }: Props) {
  return (
    <>
      <Text color="secondary">Saved projects</Text>

      <Card>
        {projects.map((project, index) => (
          <Fragment key={project.title}>
            {index > 0 && <Divider />}

            <ListRow
              title={project.title}
              subtitle={`${project.company} · ${project.skills}`}
              leading={<IconBadge icon="briefcase" tone="blue" />}
              trailing={<Text color="secondary">{project.fit}%</Text>}
            />
          </Fragment>
        ))}
      </Card>
    </>
  );
}
