import type { ComponentDoc } from "@/registry";

export function About({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="text-sm/6">
      <p className="text-base/7 text-pretty">{doc.description}</p>
      <p className="mt-3 text-pretty text-muted-foreground">{doc.hint}.</p>

      <h3 className="mt-10 text-base font-medium tracking-[-0.01em]">Good to know</h3>
      <ul className="mt-3 space-y-3 text-pretty text-muted-foreground">
        {[doc.usageNote, ...doc.notes].map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
