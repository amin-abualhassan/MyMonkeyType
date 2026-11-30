/**
 * History and user state in the app. Writes are optimistic: the attempt
 * shows up at once, then goes to the API, or to the offline queue (with an
 * "unsynced" badge) when the API is unreachable, and is sent later.
 */
import { create } from "zustand";
import { api } from "./api.ts";
import { offlineQuestionQueue, offlineQueue } from "./offline-queue.ts";
import { defaultUser, type AttemptRecord, type UserState } from "./schema.ts";
import type { QuestionAttempt } from "./question-schema.ts";

export const FLUSH_INTERVAL_MS = 10_000;

type DataState = {
  loaded: boolean;
  /** user.json could not be read: nothing is written over it until it can */
  userError: string | null;
  /** history could not be read (new attempts are still appended) */
  historyError: string | null;
  /** user.json was read successfully at least once (writes allowed) */
  userLoaded: boolean;
  /** server history plus not-yet-sent attempts, oldest first */
  attempts: AttemptRecord[];
  user: UserState;
  /** attempts waiting in the offline queue */
  unsynced: number;
  /** user.json changes that didn't reach the server yet */
  userDirty: boolean;
  /** question track attempts (data/question-history.jsonl plus unsent ones), oldest first */
  questionAttempts: QuestionAttempt[];
};

export const useData = create<DataState>(() => ({
  loaded: false,
  userError: null,
  historyError: null,
  userLoaded: false,
  attempts: [],
  user: defaultUser(),
  unsynced: 0,
  userDirty: false,
  questionAttempts: [],
}));

const byFinished = (a: AttemptRecord, b: AttemptRecord) => a.finishedAt.localeCompare(b.finishedAt);

function merge(a: AttemptRecord[], b: AttemptRecord[]): AttemptRecord[] {
  const seen = new Map<string, AttemptRecord>();
  for (const x of [...a, ...b]) seen.set(x.id, x);
  return [...seen.values()].sort(byFinished);
}

function mergeQuestions(a: QuestionAttempt[], b: QuestionAttempt[]): QuestionAttempt[] {
  const seen = new Map<string, QuestionAttempt>();
  for (const x of [...a, ...b]) seen.set(x.id, x);
  return [...seen.values()].sort((x, y) => x.finishedAt.localeCompare(y.finishedAt));
}

async function queuedCount(): Promise<number> {
  try {
    return (await offlineQueue.all()).length + (await offlineQuestionQueue.all()).length;
  } catch {
    return 0;
  }
}

/**
 * Loads history and user state, each on its own: a history that can't be
 * read doesn't block settings, and a user.json that can't be read is never
 * overwritten with defaults (DECISIONS #110).
 */
const settle = <T,>(p: Promise<T>): Promise<PromiseSettledResult<T>> =>
  p.then(
    (value) => ({ status: "fulfilled" as const, value }),
    (reason: unknown) => ({ status: "rejected" as const, reason }),
  );

export async function loadData(): Promise<void> {
  // everything at once: a slow first load widens the window in which a
  // change can be made before user.json is in (see pendingChanges)
  const [queued, queuedQ, history, user, questions] = await Promise.all([
    offlineQueue.all().catch(() => [] as AttemptRecord[]),
    offlineQuestionQueue.all().catch(() => [] as QuestionAttempt[]),
    settle(api.getAttempts()),
    settle(api.getUser()),
    settle(api.getQuestionAttempts()),
  ]);
  // changes made before user.json was read are applied to it and saved
  const replay = user.status === "fulfilled" ? pendingChanges.splice(0) : [];
  const loadedUser =
    user.status === "fulfilled" ? replay.reduce((u, change) => change(u), user.value) : null;
  useData.setState((s) => ({
    loaded: true,
    questionAttempts: mergeQuestions(
      questions.status === "fulfilled" ? questions.value.attempts : s.questionAttempts,
      queuedQ,
    ),
    attempts: merge(history.status === "fulfilled" ? history.value.attempts : s.attempts, queued),
    historyError: history.status === "rejected" ? String((history.reason as Error).message) : null,
    ...(loadedUser
      ? { user: loadedUser, userLoaded: true, userError: null, userDirty: replay.length > 0 }
      : { userError: String(((user as PromiseRejectedResult).reason as Error).message) }),
    unsynced: queued.length + queuedQ.length,
  }));
  if (loadedUser && replay.length) {
    api
      .putUser(loadedUser)
      .then(() => {
        if (useData.getState().user === loadedUser) useData.setState({ userDirty: false });
      })
      .catch(() => undefined);
  }
}

/**
 * Changes made before user.json was read (a setting picked while the page
 * loads): kept in this tab and replayed on the user.json that arrives, so
 * they are neither lost nor written over an unreadable file (DECISIONS #110).
 */
const pendingChanges: ((u: UserState) => UserState)[] = [];

/**
 * Another tab (or a hand edit) may have changed user.json: read it again
 * when this tab gets focus, unless this tab has changes still to send.
 */
export async function refreshUser(): Promise<void> {
  const { userDirty, userLoaded } = useData.getState();
  if (userDirty) return;
  try {
    const user = await api.getUser();
    if (useData.getState().userDirty) return;
    useData.setState({ user, userLoaded: true, userError: null });
  } catch (e) {
    if (!userLoaded) useData.setState({ userError: (e as Error).message });
  }
}

/** Stores a finished attempt (API, else the offline queue). */
export async function addAttempt(a: AttemptRecord): Promise<"saved" | "queued"> {
  useData.setState((s) => ({ attempts: merge(s.attempts, [a]) }));
  try {
    await api.postAttempt(a);
    return "saved";
  } catch {
    await offlineQueue.add(a);
    useData.setState({ unsynced: await queuedCount() });
    return "queued";
  }
}

/** Stores a question track attempt (API, else the offline queue). */
export async function addQuestionAttempt(a: QuestionAttempt): Promise<"saved" | "queued"> {
  useData.setState((s) => ({ questionAttempts: mergeQuestions(s.questionAttempts, [a]) }));
  try {
    await api.postQuestionAttempt(a);
    return "saved";
  } catch {
    await offlineQuestionQueue.add(a);
    useData.setState({ unsynced: await queuedCount() });
    return "queued";
  }
}

/** Sends queued attempts and unsaved user state; safe to call any time. */
export async function flush(): Promise<void> {
  const queued = await offlineQueue.all().catch(() => [] as AttemptRecord[]);
  for (const a of queued) {
    try {
      await api.postAttempt(a);
      await offlineQueue.remove(a.id);
    } catch {
      break;
    }
  }
  const queuedQ = await offlineQuestionQueue.all().catch(() => [] as QuestionAttempt[]);
  for (const a of queuedQ) {
    try {
      await api.postQuestionAttempt(a);
      await offlineQuestionQueue.remove(a.id);
    } catch {
      break;
    }
  }
  const { userDirty, user, userLoaded } = useData.getState();
  if (userDirty && userLoaded) {
    try {
      await api.putUser(user);
      useData.setState({ userDirty: false });
    } catch {
      // stays dirty; next flush retries
    }
  }
  useData.setState({ unsynced: await queuedCount() });
}

/**
 * Changes user state now and saves it (retried by flush when the API is
 * down). Until user.json has been read, changes stay in this tab only.
 */
export function updateUser(change: (u: UserState) => UserState): void {
  const user = change(useData.getState().user);
  if (!useData.getState().userLoaded) {
    pendingChanges.push(change);
    useData.setState({ user });
    return;
  }
  useData.setState({ user, userDirty: true });
  api
    .putUser(user)
    .then(() => {
      if (useData.getState().user === user) useData.setState({ userDirty: false });
    })
    .catch(() => undefined);
}

export function toggleMark(kind: "stars" | "flags" | "hidden", snippetId: string): void {
  updateUser((u) => ({
    ...u,
    [kind]: u[kind].includes(snippetId) ? u[kind].filter((x) => x !== snippetId) : [...u[kind], snippetId],
  }));
}

let started = false;

/** Loads data, then flushes periodically and whenever the window regains focus. */
export function startDataSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  void loadData().then(flush);
  setInterval(() => void flush(), FLUSH_INTERVAL_MS);
  window.addEventListener("online", () => void flush());
  window.addEventListener("focus", () => void flush().then(refreshUser));
}
