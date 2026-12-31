import Link from "next/link";
import { button, frame } from "../components/styles";
import { Layers } from "./layers";

export function Hero() {
  return (
    <section className={`${frame} grid items-center gap-y-6 overflow-hidden pt-12 lg:min-h-[min(calc(100svh-4rem),900px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-6`}>
      <div>
        <h1 className="max-sm:max-w-[7em] lg:max-w-[7em] text-[clamp(2.75rem,5.3vw,5.25rem)] leading-[0.98] font-[540] tracking-[-0.045em] text-balance">
          React components people want to touch.
        </h1>
        <p className="mt-6 max-w-[40ch] text-[17px] leading-relaxed text-pretty text-muted-foreground lg:mt-7 lg:text-lg">
          Grout UI is a library of animated components, backgrounds, sections and landing pages. Copy the code into your
          project and make it yours.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 lg:mt-9">
          <Link href="/component" className={`${button} bg-primary text-primary-foreground hover:bg-primary/85`}>
            Browse components
          </Link>
          <Link href="/background" className={`${button} bg-foreground/8 hover:bg-foreground/14`}>
            See backgrounds
          </Link>
        </div>
      </div>
      <Layers />
    </section>
  );
}
