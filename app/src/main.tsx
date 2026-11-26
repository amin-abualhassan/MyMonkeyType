import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./dev/handle.ts";
import { App } from "./ui/App.tsx";
import { startDataSync } from "./data/store.ts";
import { applyPalette, DEFAULT_PALETTE, getPalette } from "./theme/palette.ts";

const palette = getPalette(DEFAULT_PALETTE);
if (palette) applyPalette(palette);
startDataSync();

const root = document.getElementById("root");
if (!root) throw new Error("#root missing from index.html");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
