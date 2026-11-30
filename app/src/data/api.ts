/** Client for the local data API (app/plugins/data-plugin.ts). */
import { API_PATHS } from "./api-paths.ts";
import type { AttemptRecord, UserState } from "./schema.ts";
import type { ImportMode } from "./transfer.ts";
import type { MissEntry } from "./misses.ts";
import type { QuestionAttempt } from "./question-schema.ts";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `${init?.method ?? "GET"} ${url}: ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
  getUser: () => fetchJson<UserState>(API_PATHS.user),
  putUser: (user: UserState) =>
    fetchJson<UserState>(API_PATHS.user, { method: "PUT", body: JSON.stringify(user) }),
  getAttempts: () =>
    fetchJson<{ attempts: AttemptRecord[]; skipped: number }>(API_PATHS.attempts),
  postAttempt: (a: AttemptRecord) =>
    fetchJson<{ id: string; duplicate: boolean }>(API_PATHS.attempts, {
      method: "POST",
      body: JSON.stringify(a),
    }),
  importData: (
    mode: ImportMode,
    user: UserState,
    attempts: AttemptRecord[],
    questionAttempts: QuestionAttempt[] = [],
  ) =>
    fetchJson<{ attempts: number; added: number }>(API_PATHS.dataImport, {
      method: "POST",
      body: JSON.stringify({ mode, user, attempts, questionAttempts }),
    }),
  getQuestionAttempts: () =>
    fetchJson<{ attempts: QuestionAttempt[]; skipped: number }>(API_PATHS.questionAttempts),
  postQuestionAttempt: (a: QuestionAttempt) =>
    fetchJson<{ id: string; duplicate: boolean }>(API_PATHS.questionAttempts, {
      method: "POST",
      body: JSON.stringify(a),
    }),
  // Phase 2.5: "my misses" (content/_inbox/misses.md)
  getMisses: () => fetchJson<{ entries: MissEntry[] }>(API_PATHS.misses),
  addMiss: (text: string, context: string) =>
    fetchJson<{ entry: MissEntry }>(API_PATHS.misses, {
      method: "POST",
      body: JSON.stringify({ text, context }),
    }),
  deleteMiss: (id: string) =>
    fetchJson<{ id: string }>(
      `${API_PATHS.misses}?id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
};
