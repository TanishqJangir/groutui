import { CodeBlock } from "@/components/ui/code-block";
import type { ComponentDoc } from "@/registry";

export function Usage({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="text-sm/6">
      <p className="mb-5 text-pretty text-muted-foreground">{doc.usage.intro}</p>
      <CodeBlock title="Import" code={doc.usage.imports} />
      <p className="mt-3 mb-7 text-[13px]/5 text-pretty text-muted-foreground">
        If your components are not in <code className="font-mono text-foreground">@/components/ui</code>, change the import.
      </p>
      <CodeBlock title="Example" code={doc.usage.example} />
    </div>
  );
}
