declare module "virtual:snippets" {
  import type { ContentIndex } from "./content/types.ts";
  const index: ContentIndex;
  export default index;
}
