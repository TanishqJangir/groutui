import type { ReactNode } from "react";
import Link from "next/link";
import { Contours, ProfileCard, SiteHero, SiteNav, StayCard } from "../components/site";
import styles from "./layers.module.css";

function Layer({ href, name, children }: { href: string; name: string; children: ReactNode }) {
  return (
    <Link href={href} aria-label={`${name} in the library`} className={styles.layer}>
      <span className={styles.name}>{name}</span>
      <div aria-hidden className={styles.sheet}>{children}</div>
    </Link>
  );
}

// One web page lifted apart into what the library has: its background, its section and its components.
export function Layers() {
  return (
    <div className={styles.stage}>
      <div className={styles.stack}>
        <Layer href="/background" name="Background"><Contours /></Layer>
        <Layer href="/section" name="Section"><SiteNav /><SiteHero /></Layer>
        <Layer href="/component" name="Components">
          <div className={styles.first}><ProfileCard /></div>
          <div className={styles.second}><StayCard /></div>
        </Layer>
      </div>
    </div>
  );
}
