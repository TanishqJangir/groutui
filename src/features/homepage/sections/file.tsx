import { allDocs } from "@/registry";
import { frame, heading } from "../components/styles";
import { Yours } from "./yours";

export function File() {
  const plain = allDocs.filter((doc) => !doc.dependencies.length).length;
  return (
    <section aria-labelledby="file" className={`${frame} py-20 lg:py-24`}>
      <Yours>
        <h2 id="file" className={`${heading} max-w-[16ch]`}>You take the file, so you can change all of it.</h2>
        <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">
          Every piece is source code you copy into your own project, not a package you import. {plain} of the {allDocs.length} need
          nothing but React and Tailwind. Try it on these mountains, made just for this page.
        </p>
      </Yours>
    </section>
  );
}
