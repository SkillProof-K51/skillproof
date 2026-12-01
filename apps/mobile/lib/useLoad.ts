import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export type Loaded<T> = {
  /** undefined until it arrives */
  data?: T;
  /** What went wrong, to show on screen (rule 11: never swallow it). */
  error?: string;
  /** Try again, e.g. from the error's button. */
  reload: () => void;
  /** Read again but keep showing what's there until the new data arrives (no blank flash). */
  refresh: () => void;
};

/**
 * Runs one of lib's async reads when the screen opens. Pass a function defined in lib (not an
 * inline arrow), so it only runs once.
 */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ data }),
      (e: unknown) => live && setState({ error: e instanceof Error ? e.message : "Couldn’t load this. Try again." }),
    );
    return () => {
      live = false;
    };
  }, [load, attempt]);
  const reload = useCallback(() => {
    setState({});
    setAttempt((n) => n + 1);
  }, []);
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload, refresh };
}

/**
 * Calls `refresh` each time the screen comes back into view (not the first time: useLoad already
 * read it). E.g. a tab that should show a score the student just earned on another screen.
 */
export function useRefreshOnFocus(refresh: () => void) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      refresh();
    }, [refresh]),
  );
}
