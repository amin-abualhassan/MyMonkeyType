/** Local API routes served by data-plugin (checked by the path guard test). */
export const API_PATHS = {
  health: "/api/health",
  user: "/api/user",
  attempts: "/api/attempts",
  /** POST an export bundle: { mode: "merge" | "replace", user, attempts } */
  dataImport: "/api/import",
  /** Phase 2.5: "my misses" (GET list, POST {text, context}, DELETE ?id=) */
  misses: "/api/misses",
  /** question track attempts (GET list, POST one) */
  questionAttempts: "/api/question-attempts",
  /** question track: POST {questionId, answer} -> the grader's verdict */
  answer: "/api/answer",
  /** solve from blank: POST {snippetId, body} -> the tests' verdict */
  solve: "/api/solve",
} as const;
