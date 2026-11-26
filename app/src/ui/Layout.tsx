import { NavLink, Outlet } from "react-router";
import { NAV_ITEMS, ROUTES } from "./routes.ts";
import { ContentProblems } from "./components/ContentProblems.tsx";
import { UnsyncedBadge } from "./components/UnsyncedBadge.tsx";
import { CommandPalette } from "./CommandPalette.tsx";
import { GlobalShortcuts } from "./GlobalShortcuts.tsx";

export function Layout() {
  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col px-8">
      <header className="flex items-center gap-8 py-6">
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
        <ContentProblems />
        <Outlet />
      </main>
      <GlobalShortcuts />
      <CommandPalette />
    </div>
  );
}
