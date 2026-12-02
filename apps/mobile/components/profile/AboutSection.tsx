import {
  Card,
  Divider,
  IconBadge,
  ListRow,
  SegmentedControl,
  Text,
} from "../ui";

import {
  PROFILE_AIM_OPTIONS,
  type ProfileData,
  type StudentAim,
} from "../../lib/profile";

type Props = {
  student: ProfileData["student"];
  aim: StudentAim;
  onAimChange: (nextAim: StudentAim) => void;
};

export function AboutSection({ student, aim, onAimChange }: Props) {
  const aimLabel =
    PROFILE_AIM_OPTIONS.find((option) => option.value === aim)?.label ??
    "An internship";

  return (
    <>
      <Text color="secondary">About you</Text>

      <Card>
        <ListRow
          title="Programme"
          subtitle={`${student.programme} · Year ${student.year ?? "Not set"}`}
          leading={<IconBadge icon="graduation" tone="grey" />}
        />

        <Divider />

        <ListRow
          title="Aiming for"
          subtitle={aimLabel}
          leading={<IconBadge icon="star" tone="blue" />}
        />

        <SegmentedControl
          options={PROFILE_AIM_OPTIONS}
          value={aim}
          accessibilityLabel="Career aim"
          onChange={onAimChange}
        />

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
