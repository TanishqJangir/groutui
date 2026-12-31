import { componentHref, type ComponentDoc } from "@/registry";
import list from "../previews.json";

// What scripts/previews.mjs made for a component, under /public/previews.
export type Preview = {
  href: string;
  // Changes with the picture, so browsers can keep each one for good.
  v: string;
  // Has a picture for each theme; otherwise it looks the same in both.
  themed: boolean;
  // Has a short loop as well as a still.
  clip: boolean;
};

type Made = Omit<Preview, "href"> & { added: string };
const madeOf = (doc: ComponentDoc) => (list as Record<string, Made>)[componentHref(doc)] as Made | undefined;

// Undefined until the script has run for a new component; its tile then shows only its name.
export function previewOf(doc: ComponentDoc): Preview | undefined {
  const made = madeOf(doc);
  return made && { href: componentHref(doc), v: made.v, themed: made.themed, clip: made.clip };
}

// One the script has not seen yet comes last: it has no picture to open the gallery with.
const addedAt = (doc: ComponentDoc) => Date.parse(madeOf(doc)?.added ?? "1970-01-01");
export const newestFirst = (docs: ComponentDoc[]) => docs.toSorted((a, b) => addedAt(b) - addedAt(a));
