import { gap, layout, space } from "@skillproof/tokens";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { KINDS } from "../../components/challenges/ChallengeRow";
import { LoadingScreen } from "../../components/challenges/LoadingScreen";
import { Button, Card, CodeBlock, CodeEditor, Hero, OptionList, Screen, Text, TextField, TopBar, useToast } from "../../components/ui";
import { EXPLAIN_MIN_WORDS, getChallengeDetail, pickAnswer, submitAttempt, wordCount, type ChallengeDetail } from "../../lib/challenges";
import { useLoad } from "../../lib/useLoad";

/**
 * Answering a challenge (Module 3). How depends on its mode: edit the JavaScript (hidden tests run
 * it), write the SQL (it runs on a practice copy of the tables), tap the buggy line and pick the
 * fix (other languages), or explain the code in your own words (graded by AI against a rubric).
 * Submit sends it to the grader on the server; the score comes back from there, never from this
 * screen. `/challenges/attempt?id=<challenge>`
 */
export default function AttemptScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getChallengeDetail(id ?? ""), [id]);
  const { data: challenge, error, reload } = useLoad(load);

  if (challenge === undefined) return <LoadingScreen title="Challenge" error={error} onRetry={reload} onBack={() => router.back()} />;
  if (!challenge?.answer) {
    return <LoadingScreen title="Challenge" error="This challenge can’t be answered here." onRetry={() => router.back()} onBack={() => router.back()} />;
  }
  return <Answer challenge={challenge} answer={challenge.answer} />;
}

function Answer({ challenge, answer }: { challenge: ChallengeDetail; answer: NonNullable<ChallengeDetail["answer"]> }) {
  const router = useRouter();
  const toast = useToast();
  const kind = KINDS[challenge.kind];
  const [code, setCode] = useState(answer.code);
  const [explanation, setExplanation] = useState("");
  const [line, setLine] = useState<number | null>(null); // 0-based while picking
  const [fix, setFix] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  const lines = answer.code.split("\n");
  const words = wordCount(explanation);
  const ready =
    answer.mode === "pick" ? line !== null && fix !== undefined : answer.mode === "explain" ? words >= EXPLAIN_MIN_WORDS : code.trim() !== "";

  const submit = async () => {
    if (!ready || sending) return;
    setSending(true);
    try {
      const sent = answer.mode === "pick" ? pickAnswer((line ?? 0) + 1, Number(fix)) : answer.mode === "explain" ? explanation : code;
      await submitAttempt(challenge, sent);
      router.replace({ pathname: "/challenges/result", params: { id: challenge.id, fresh: "1" } });
    } catch (e) {
      // rule 11: say what went wrong; the answer stays on screen to try again
      toast({ message: e instanceof Error ? e.message : "Couldn’t send your answer. Try again.", tone: "error" });
      setSending(false);
    }
  };

  return (
    <Screen
      aboveTabBar={false}
      tint={kind.colours.page}
      footer={<Button label={sending ? (answer.mode === "explain" ? "Marking…" : "Checking…") : "Submit"} icon="check" block disabled={!ready || sending} onPress={submit} />}
    >
      <Hero>
        <TopBar title={kind.label} subtitle={`${challenge.skill} · about ${challenge.minutes} min`} onBack={() => router.back()} />
      </Hero>

      <View style={styles.content}>
        <Card>
          <Text variant="heading">{challenge.title}</Text>
          <Text variant="body" color="secondary" style={styles.task}>
            {challenge.task}
          </Text>
        </Card>

        {answer.mode === "run" || answer.mode === "query" ? (
          <CodeEditor
            label={answer.mode === "run" ? "Your fix" : "Your query"}
            value={code}
            onChangeText={setCode}
            editable={!sending}
            helper={answer.mode === "run" ? "Hidden tests run your code when you submit." : "It runs on a practice copy of these tables (SQLite)."}
          />
        ) : null}

        {answer.mode === "pick" ? (
          <>
            <Card>
              <Text variant="label" color="secondary">
                1 · Tap the line with the bug
              </Text>
              <CodeBlock
                lines={lines}
                language={answer.language === "sql" ? "sql" : "javascript"}
                onPressLine={sending ? undefined : setLine}
                marks={line === null ? undefined : { [line]: "picked" }}
                accessibilityLabel="The code: tap the line with the bug"
                style={styles.code}
              />
            </Card>
            <Text variant="label" color="secondary">
              2 · Pick the fix{line === null ? "" : ` for line ${line + 1}`}
            </Text>
            <OptionList
              accessibilityLabel="The fix"
              options={answer.options.map((o, i) => ({ value: String(i), label: o }))}
              value={fix}
              onChange={setFix}
            />
          </>
        ) : null}

        {answer.mode === "explain" ? (
          <>
            {answer.code ? (
              <Card>
                <CodeBlock lines={lines} language={answer.language === "sql" ? "sql" : "javascript"} accessibilityLabel="The code to explain" />
              </Card>
            ) : null}
            <TextField
              label="Your explanation"
              rows={8}
              value={explanation}
              onChangeText={setExplanation}
              editable={!sending}
              placeholder="In your own words: what it does, and why."
              helper={`Graded by AI against our rubric. ${words < EXPLAIN_MIN_WORDS ? `At least ${EXPLAIN_MIN_WORDS} words (${words} so far).` : `${words} words.`}`}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.gutter, gap: gap.loose, paddingBottom: space.lg },
  task: { marginTop: space.xs },
  code: { marginTop: space.md },
});
