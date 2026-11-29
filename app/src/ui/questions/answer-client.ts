/** The grader's routes from the app (S1.2, S5): only ids and answers go out. */
import { API_PATHS } from "../../data/api-paths.ts";

export type Verdict = {
  ok: boolean;
  kind: string;
  reason: string;
  detail?: string;
  stdout?: string;
  stderr?: string;
  expected?: string;
  correctOptions?: number[];
  wrongPicked?: number[];
  whys?: Record<string, string>;
  matchedStandard?: boolean | null;
  blank?: number;
  time?: boolean;
  space?: boolean;
};

async function post(url: string, body: unknown): Promise<Verdict> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as Verdict & {
      error?: string;
    };
    if (!res.ok)
      return {
        ok: false,
        kind: "invalid",
        reason: data.error ?? `the server said ${res.status}`,
      };
    return data;
  } catch (e) {
    return {
      ok: false,
      kind: "invalid",
      reason: `the server can't be reached (${(e as Error).message})`,
    };
  }
}

export const submitAnswer = (questionId: string, answer: unknown) =>
  post(API_PATHS.answer, { questionId, answer });

export const submitSolution = (snippetId: string, body: string) =>
  post(API_PATHS.solve, { snippetId, body });
