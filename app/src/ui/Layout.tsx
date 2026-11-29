import { MissBox } from "./MissBox.tsx";
import { Profiler } from "react";
import { NavLink, Outlet } from "react-router";
import { devHandle } from "../dev/handle.ts";
import { NAV_ITEMS, ROUTES } from "./routes.ts";
import { ContentProblems } from "./components/ContentProblems.tsx";
import { DataProblems } from "./components/DataProblems.tsx";
import { UnsyncedBadge } from "./components/UnsyncedBadge.tsx";
import { CommandPalette } from "./CommandPalette.tsx";
import { GlobalShortcuts } from "./GlobalShortcuts.tsx";
import {
  AppearanceRoot,
  focusClass,
  useFocusHidden,
} from "./AppearanceRoot.tsx";
import { useEffectiveAppearance } from "./appearance.ts";

const countCommit = () => {
  devHandle.commits++;
};

export function Layout() {
  const look = useEffectiveAppearance();
  const hidden = useFocusHidden();
  return (
    <Profiler id="app" onRender={countCommit}>
      <div
        className={
          look.layout === "vscode"
            ? "flex min-h-full w-full flex-col px-6"
            : "mx-auto flex min-h-full max-w-6xl flex-col px-8"
        }
      >
        <AppearanceRoot />
        <header
          className={`flex items-center gap-8 ${look.layout === "vscode" ? "py-3" : "py-6"} ${focusClass(hidden)}`}
          data-testid="app-header"
          data-focus-hidden={hidden ? "1" : undefined}
        >
          <NavLink
            to={ROUTES.practice}
            className="text-2xl text-text no-underline"
            data-testid="logo"
          >
            <span className="text-main">my</span>monkeytype
          </NavLink>
          <nav className="flex gap-5 text-sm" aria-label="main">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.route}
                to={ROUTES[item.route]}
                end
                data-testid={`nav-${item.route}`}
                className={({ isActive }) =>
                  `transition-colors hover:text-text ${isActive ? "text-main" : "text-sub"}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <UnsyncedBadge />
        </header>
        <main className="flex-1 pb-10">
          <DataProblems />
          <ContentProblems />
          <Outlet />
        </main>
        <GlobalShortcuts />
        <CommandPalette />
        <MissBox />
      </div>
    </Profiler>
  );
}
