import { create } from "zustand";
import initialIndex from "virtual:snippets";
import type { ContentIndex } from "./types.ts";

/** The live snippet index; replaced in place when content/ changes. */
export const useContent = create<ContentIndex>(() => initialIndex);

if (import.meta.hot) {
  import.meta.hot.on("mmt:content", (index: ContentIndex) => {
    useContent.setState(index, true);
  });
}
