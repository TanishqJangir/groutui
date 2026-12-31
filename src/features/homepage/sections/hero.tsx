import Link from "next/link";
import { button, display, frame } from "../components/styles";
import { Wall } from "./wall";

export function Hero() {
  return (
    <section className={`${frame} grid items-center gap-16 pt-14 pb-24 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-2 lg:gap-20 lg:py-12`}>
      <div>
        <h1 className={`${display} text-[clamp(2.9rem,5.2vw,4.75rem)]`}>The web has enough plain tiles.</h1>
        <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-muted-foreground">
          Grout UI is a library of animated React components, backgrounds and pages. Copy the code, paste it into your project
          and make it yours.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/component" className={`${button} bg-primary text-primary-foreground hover:bg-primary/85`}>
            Browse components
          </Link>
          <a href="#how" className={`${button} ring-1 ring-border ring-inset hover:bg-muted`}>
            How it works
          </a>
        </div>
      </div>
      <Wall />
    </section>
  );
}
