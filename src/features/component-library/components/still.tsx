import type { Preview } from "../lib/previews";

const fileOf = ({ href, v, themed }: Preview, dark: boolean, end: string) =>
  `/previews${href}${themed ? (dark ? ".dark" : ".light") : ""}${end}?v=${v}`;

// The still picture of a component, over the whole of its parent. A themed one has a picture for each theme, and
// the hidden one is never loaded.
export function Still({ preview, sizes }: { preview: Preview; sizes: string }) {
  return (preview.themed ? [true, false] : [true]).map((dark) => (
    // eslint-disable-next-line @next/next/no-img-element -- already made in the sizes and format it is shown in
    <img
      key={String(dark)}
      alt=""
      decoding="async"
      loading="lazy"
      sizes={sizes}
      srcSet={`${fileOf(preview, dark, ".800.avif")} 800w, ${fileOf(preview, dark, ".avif")} 1600w`}
      src={fileOf(preview, dark, ".800.avif")}
      className={`absolute inset-0 size-full object-cover ${preview.themed ? (dark ? "hidden dark:block" : "dark:hidden") : ""}`}
    />
  ));
}
