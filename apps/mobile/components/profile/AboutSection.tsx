import { useState } from "react";

import {
  Card,
  Divider,
  IconBadge,
  ListRow,
  SegmentedControl,
  SectionHeader,
} from "../ui";

import {
  PROFILE_AIM_OPTIONS,
  type ProfileData,
  type StudentAim,
} from "../../lib/profile";

type Props = {
  student: ProfileData["student"];
  aim: StudentAim | null;
  onAimChange: (nextAim: StudentAim) => void;
  onEditProgramme: () => void;
};

export function AboutSection({ student, aim, onAimChange, onEditProgramme }: Props) {
  const [editingAim, setEditingAim] = useState(false);
  const aimLabel =
    PROFILE_AIM_OPTIONS.find((option) => option.value === aim)?.label ??
    "Not set";

  return (
    <>
      <SectionHeader title="About you" />

      <Card>
        <ListRow
          title="Programme"
          subtitle={`${student.programme} · Year ${student.year ?? "Not set"}`}
          leading={<IconBadge icon="graduation" tone="grey" />}
          onPress={onEditProgramme}
        />

        <Divider />

        <ListRow
          title="Aiming for"
          subtitle={aimLabel}
          leading={<IconBadge icon="rocket" tone="grey" />}
          onPress={() => setEditingAim((open) => !open)}
          accessibilityLabel={`Aiming for. ${aimLabel}. ${editingAim ? "Hide" : "Show"} career aim options`}
        />

        {editingAim && (
          <SegmentedControl
            options={PROFILE_AIM_OPTIONS}
            value={aim ?? ""}
            accessibilityLabel="Career aim"
            onChange={(nextAim) => {
              if (nextAim) onAimChange(nextAim);
              setEditingAim(false);
            }}
          />
        )}

        <Divider />

        <ListRow
          title="Email"
          subtitle={student.email}
          leading={<IconBadge icon="mail" tone="grey" />}
        />
      </Card>
    </>
  );
}
