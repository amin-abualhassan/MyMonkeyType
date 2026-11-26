/** Client for the local data API (app/plugins/data-plugin.ts). */
import { API_PATHS } from "./api-paths.ts";
import type { AttemptRecord, UserState } from "./schema.ts";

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
};
