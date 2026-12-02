import { colors, radius, space, type } from "@skillproof/tokens";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { fontFamilyFor } from "./fonts";
import { Text } from "./Text";

const MIN_HEIGHT = 180; // about 8 lines: room for a short function or query
const FOCUS_RING = 2;

type Props = {
  value: string;
  onChangeText: (code: string) => void;
  /** What's being edited, for screen readers and the label above, e.g. "Your fix". */
  label: string;
  /** Under the editor, e.g. "Runs against hidden tests". */
  helper?: string;
  editable?: boolean;
};

/**
 * Where a student writes code or a query (Module 3: Fix the bug, SQL live). The same dark box as
 * <CodeBlock> — VS Code's Dark+ — but editable: monospace, no autocorrect or capitals, tabs as
 * typed. Plain text (no colours while typing); the colours stay on <CodeBlock> for reading.
 */
export function CodeEditor({ value, onChangeText, label, helper, editable = true }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text variant="label" color="secondary">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        textAlignVertical="top"
        accessibilityLabel={label}
        selectionColor={colors.code.keyword}
        cursorColor={colors.code.keyword}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.editor, focused && styles.focused]}
      />
      {helper ? (
        <Text variant="small" color="secondary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  editor: {
    minHeight: MIN_HEIGHT,
    backgroundColor: colors.code.bg,
    color: colors.code.text,
    borderRadius: radius.tile,
    padding: space.md,
    borderWidth: FOCUS_RING,
    borderColor: colors.code.bg,
    fontFamily: fontFamilyFor(type.code.family, type.code.weight),
    fontSize: type.code.size,
    lineHeight: type.code.lineHeight,
    // web: the border shows focus, not the browser's ring (see TextField)
    outlineStyle: "none" as unknown as "solid",
  },
  focused: { borderColor: colors.code.keyword },
});
