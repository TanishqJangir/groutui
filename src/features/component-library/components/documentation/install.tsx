import type { ComponentDoc } from "@/registry";
import { InstallCommand } from "./install-command";

export function Install({ doc }: { doc: ComponentDoc }) {
  return (
    <>
      <InstallCommand packages={["groutui@latest", "add", doc.slug]} run />
      <p className="mt-4 text-sm/6 text-pretty text-muted-foreground">{doc.requirements}</p>
    </>
  );
}
