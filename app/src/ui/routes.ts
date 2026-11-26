/** Every client route. The path guard test checks these for ad-blocker words. */
export const ROUTES = {
  practice: "/",
  library: "/library",
  stats: "/stats",
  settings: "/settings",
} as const;

export type RouteName = keyof typeof ROUTES;

export const NAV_ITEMS: { route: RouteName; label: string }[] = [
  { route: "practice", label: "practice" },
  { route: "library", label: "library" },
  { route: "stats", label: "stats" },
  { route: "settings", label: "settings" },
];
