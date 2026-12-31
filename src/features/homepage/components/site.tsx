import type { ReactNode } from "react";
import styles from "./site.module.css";
import { Contours } from "./contours";

// The website that the homepage takes apart: mountain huts above the treeline. It is drawn for this
// page only, and every size in it is in em, so whoever shows a part sets its scale by the font size.

export function SiteNav() {
  return (
    <div className={styles.nav}>
      <span className={styles.brand}>Fjellro</span>
      <span>Huts</span>
      <span>Routes</span>
      <span>Journal</span>
    </div>
  );
}

export function SiteHero() {
  return (
    <div className={styles.hero}>
      <p className={styles.title}>Sleep above the treeline.</p>
      <p className={styles.lead}>Forty-one huts, a day’s walk apart. The stove is lit and the door is open.</p>
      <p className={styles.actions}>
        <span className={styles.action}>Find a hut</span>
        <span>See the routes</span>
      </p>
    </div>
  );
}

const PROFILE = "M0 74C14 70 20 60 32 58S50 66 62 60 78 34 92 32 108 44 120 38 138 12 152 10 172 30 184 34 202 28 214 40 230 58 240 56";

export function ProfileCard() {
  return (
    <div className={`${styles.card} ${styles.profile}`}>
      <p className={styles.row}>
        <span className={styles.strong}>Day two</span>
        <span>14.2 km</span>
      </p>
      <svg viewBox="0 0 240 90" className={styles.chart}>
        <path d={`${PROFILE}V90H0Z`} fill="var(--shade)" />
        <path d={PROFILE} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M152 10V90" stroke="var(--summit)" strokeWidth="1" strokeDasharray="2 3" />
        <circle cx="152" cy="10" r="4" fill="var(--summit)" stroke="var(--card)" strokeWidth="2" />
      </svg>
      <p className={styles.row}>
        <span>Glittertind hut</span>
        <span>1,384 m</span>
      </p>
    </div>
  );
}

export function StayCard() {
  return (
    <div className={`${styles.card} ${styles.stay}`}>
      <p className={styles.strong}>Two nights at Glittertind</p>
      <div className={styles.days}>
        {["11", "12", "13", "14", "15"].map((day, i) => (
          <span key={day} data-on={i > 0 && i < 4 ? "" : undefined}>{day}</span>
        ))}
      </div>
      <p className={styles.row}>
        <span>2 beds</span>
        <span className={styles.action}>Reserve</span>
      </p>
    </div>
  );
}

export function WeatherCard() {
  return (
    <div className={`${styles.card} ${styles.weather}`}>
      <p className={styles.degrees}>−4°</p>
      <p>Clear until six</p>
    </div>
  );
}

const huts = [["Glittertind", "1,384 m"], ["Skogadal", "834 m"], ["Fannaråk", "2,068 m"], ["Leirvass", "1,400 m"]];

export function HutList() {
  return (
    <div className={styles.list}>
      <p className={styles.subtitle}>Huts on this route</p>
      {huts.map(([name, height]) => (
        <p key={name} className={styles.row}>
          <span className={styles.strong}>{name}</span>
          <span>{height}</span>
        </p>
      ))}
    </div>
  );
}

// A pane that a part is shown in. Its font size is `scale` percent of its own width.
export function Pane({ scale, className = "", children }: { scale: number; className?: string; children: ReactNode }) {
  return (
    <div aria-hidden className={`${styles.pane} ${className}`}>
      <div className={styles.scaled} style={{ fontSize: `${scale}cqw` }}>{children}</div>
    </div>
  );
}

export { Contours, styles as site };
