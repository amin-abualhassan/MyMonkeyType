/** Local API routes served by data-plugin (checked by the path guard test). */
export const API_PATHS = {
  health: "/api/health",
  user: "/api/user",
  attempts: "/api/attempts",
} as const;
