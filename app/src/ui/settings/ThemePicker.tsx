import { useState } from "react";
import { useData } from "../../data/store.ts";
import { ALL_THEMES, themeLabel } from "../../theme/palette.ts";
import { useUi } from "../app-state.ts";
import {
  pickRandomTheme,
  randomThemeSetting,
  setAppearance,
  setRandomTheme,
  toggleFavoriteTheme,
  useCurrentAppearance,
  useFavoriteThemes,
  type RandomTheme,
} from "../appearance.ts";

const control =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

/** All 191 themes with live preview on hover, favourites and random (§6.2). */
export function ThemePicker() {
  const current = useCurrentAppearance();
  const favs = useFavoriteThemes();
  const random = useData((s) => randomThemeSetting(s.user.settings));
  const [query, setQuery] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = ALL_THEMES.filter(
    (t) =>
      (!favOnly || favs.includes(t.name)) &&
      (!q || themeLabel(t.name).toLowerCase().includes(q)),
  );
  const ordered = [
    ...shown.filter((t) => favs.includes(t.name)),
    ...shown.filter((t) => !favs.includes(t.name)),
  ];
  const preview = (name: string | null) =>
    useUi.setState({ previewTheme: name });

  return (
    <div className="space-y-3" data-testid="theme-picker">
      <div className="flex flex-wrap items-center gap-3 text-xs text-sub">
        <input
          className={`${control} w-56`}
          placeholder="search themes…"
          data-testid="theme-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            data-testid="theme-fav-only"
            checked={favOnly}
            onChange={(e) => setFavOnly(e.target.checked)}
          />
          favourites only
        </label>
        <button
          type="button"
          className={`${control} hover:text-main`}
          data-testid="theme-random-now"
          onClick={() =>
            setAppearance({
              theme: pickRandomTheme(current.theme, favs, favOnly),
            })
          }
        >
          random theme
        </button>
        <label className="flex items-center gap-1.5">
          new theme for every snippet
          <select
            className={control}
            data-testid="theme-random"
            value={random}
            onChange={(e) => setRandomTheme(e.target.value as RandomTheme)}
          >
            <option value="off">off</option>
            <option value="all">any theme</option>
            <option value="favourites">a favourite</option>
          </select>
        </label>
        <span className="ml-auto">
          current:{" "}
          <span className="text-text" data-testid="theme-current">
            {themeLabel(current.theme)}
          </span>
        </span>
      </div>
      <div
        className="grid max-h-96 grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-1.5 overflow-y-auto pr-1"
        onMouseLeave={() => preview(null)}
      >
        {ordered.map((t) => {
          const selected = t.name === current.theme;
          const fav = favs.includes(t.name);
          return (
            <div
              key={t.name}
              data-theme-option={t.name}
              data-selected={selected ? "1" : undefined}
              className="flex items-center gap-2 rounded px-2 py-1.5 text-xs"
              style={{
                background: t.bg,
                color: t.text,
                boxShadow: selected ? `inset 0 0 0 2px ${t.main}` : undefined,
              }}
              onMouseEnter={() => preview(t.name)}
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left"
                data-action="pick"
                onClick={() => {
                  preview(null);
                  setAppearance({ theme: t.name });
                }}
              >
                {themeLabel(t.name)}
              </button>
              <span className="flex gap-0.5" aria-hidden>
                {[t.main, t.sub, t.text].map((c, i) => (
                  <span
                    key={i}
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: c }}
                  />
                ))}
              </span>
              <button
                type="button"
                data-action="favourite"
                aria-label={
                  fav ? "remove from favourites" : "add to favourites"
                }
                aria-pressed={fav}
                style={{ color: fav ? t.main : t.sub }}
                onClick={() => toggleFavoriteTheme(t.name)}
              >
                ★
              </button>
            </div>
          );
        })}
        {ordered.length === 0 && (
          <p className="text-xs text-sub">no theme matches.</p>
        )}
      </div>
    </div>
  );
}
