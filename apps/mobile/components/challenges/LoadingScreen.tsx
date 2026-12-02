import { layout } from "@skillproof/tokens";
import { StyleSheet, View } from "react-native";

import { Card, EmptyState, Hero, Screen, Text, TopBar } from "../ui";

type Props = {
  title: string;
  /** What went wrong (rule 11: shown, never swallowed). Absent = still loading. */
  error?: string;
  onRetry: () => void;
  /** Pages opened from another screen get a back arrow; the tab doesn't. */
  onBack?: () => void;
  /** What is loading, in a few words. */
  loading?: string;
};

/** While a challenge screen's data loads, or when it couldn't: the same title, then the state. */
export function LoadingScreen({ title, error, onRetry, onBack, loading = "Getting your challenges." }: Props) {
  return (
    <Screen aboveTabBar={!onBack}>
      <Hero>{onBack ? <TopBar title={title} onBack={onBack} /> : <Text variant="title">{title}</Text>}</Hero>
      <View style={styles.content}>
        <Card>
          {error ? (
            <EmptyState icon="alert" title="Couldn’t load this" body={error} action={{ label: "Try again", onPress: onRetry }} />
          ) : (
            <EmptyState title="Loading…" body={loading} />
          )}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter },
});
