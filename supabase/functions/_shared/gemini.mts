// One Gemini call, with a second try and a backup model (Module 3, Azim, 3 Dec).
//
// Google's free tier often answers 503 ("the model is overloaded") for a moment, and 429 when one
// model's own quota is used up. So each call tries the main model twice, then a backup model that
// has a quota of its own. Explain it (grade-attempt) and Suggest a variant (challenge-admin) both
// call Gemini through here. Plain fetch only, so `pnpm db:check` can run it in Node with a fake.

/** Google's alias for its current Flash model. GEMINI_MODEL (a Supabase secret) pins another. */
export const DEFAULT_MODEL = "gemini-flash-latest";
/** The backup, tried when the main model is busy. GEMINI_FALLBACK_MODEL pins another. */
export const DEFAULT_FALLBACK_MODEL = "gemini-flash-lite-latest";

const TRIES_PER_MODEL = 2;
const WAIT_MS = 1500;
// Busy for a moment: worth one more try on the same model.
const BUSY = new Set([500, 502, 503, 504]);

export type GeminiCall = {
  apiKey: string;
  /** Tried in order; duplicates are skipped. */
  models: string[];
  /** The generateContent request body. */
  body: unknown;
  timeoutMs: number;
  fetch?: typeof fetch;
  waitMs?: number;
};

/** The reply's text, or why there is none: the last HTTP status, or 0 when nothing answered in time. */
export type GeminiResult = { ok: true; text: string } | { ok: false; status: number };

/** The models to try, from the Edge Function's secrets (or the defaults). */
export function geminiModels(env: (name: string) => string | undefined): string[] {
  return [env("GEMINI_MODEL") || DEFAULT_MODEL, env("GEMINI_FALLBACK_MODEL") || DEFAULT_FALLBACK_MODEL];
}

export async function callGemini({ apiKey, models, body, timeoutMs, fetch: doFetch = fetch, waitMs = WAIT_MS }: GeminiCall): Promise<GeminiResult> {
  let status = 0;
  for (const model of [...new Set(models.filter(Boolean))]) {
    for (let attempt = 1; attempt <= TRIES_PER_MODEL; attempt++) {
      let res: Response;
      try {
        res = await doFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        status = 0; // no answer in time: waiting again on the same model would double the delay
        break;
      }
      if (res.ok) {
        const reply = (await res.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        return { ok: true, text: reply.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "" };
      }
      status = res.status;
      if (status === 429 || status === 404) break; // this model's quota is used up, or it doesn't exist: next model
      if (!BUSY.has(status)) return { ok: false, status }; // a bad key or request: no model will do better
      if (attempt < TRIES_PER_MODEL) await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  return { ok: false, status };
}
