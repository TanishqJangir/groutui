"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

// A link that loads its whole page as soon as the cursor or focus lands on it, so a click opens it
// at once. Until then only the shell that all pages of its kind share is loaded.
export function IntentLink(props: ComponentProps<typeof Link>) {
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  return (
    <Link
      {...props}
      prefetch={wanted || (props.prefetch ?? "auto")}
      onPointerEnter={want}
      onFocus={(event) => {
        want();
        props.onFocus?.(event);
      }}
    />
  );
}
