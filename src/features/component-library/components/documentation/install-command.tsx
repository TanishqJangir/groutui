"use client";

import type { KeyboardEvent } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { useWorkspace, type PackageManager } from "@/features/component-library/workspace-context";

const commands: Record<PackageManager, string> = {
  pnpm: "pnpm add",
  npm: "npm install",
  yarn: "yarn add",
  bun: "bun add",
};
// Yarn 1 has no dlx, and newer ones refuse a package version for some time after it comes out, so Yarn gets npx.
const runners: Record<PackageManager, string> = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "npx",
  bun: "bunx",
};
const managers = Object.keys(commands) as PackageManager[];

// One command for any list of packages, in whichever manager the reader picked.
// With run, the first package is run with the rest as its arguments, not installed.
// The choice lives in the layout, so it holds across tabs and components.
export function InstallCommand({ packages, run = false }: { packages: string[]; run?: boolean }) {
  const { packageManager, setPackageManager } = useWorkspace();
  const start = (run ? runners : commands)[packageManager];
  const command = `${start} ${packages.join(" ")}`;

  function onKey(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = managers[(managers.indexOf(packageManager) + step + managers.length) % managers.length];
    setPackageManager(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-manager="${next}"]`)?.focus();
  }

  return (
    <figure>
      <div className="flex items-center justify-between gap-2 pb-1.5">
        <div role="tablist" aria-label="Package manager" onKeyDown={onKey} className="flex gap-4">
          {managers.map((manager) => (
            <button
              key={manager}
              type="button"
              role="tab"
              data-manager={manager}
              aria-selected={manager === packageManager}
              tabIndex={manager === packageManager ? 0 : -1}
              onClick={() => setPackageManager(manager)}
              className="h-8 cursor-pointer rounded-sm text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-selected:font-medium aria-selected:text-foreground"
            >
              {manager}
            </button>
          ))}
        </div>
        <CopyButton text={command} label="Copy command" />
      </div>
      <pre className="rounded-lg bg-surface px-4 py-3.5 font-mono text-sm/6 break-words whitespace-pre-wrap">
        {/* Remounts per manager so the new command fades in. */}
        <code key={packageManager} className="block transition-opacity duration-200 starting:opacity-0">
          <span className="text-[#6f42c1] dark:text-[#b392f0]">{start}</span>{" "}
          <span className="text-[#032f62] dark:text-[#9ecbff]">
            {/* A name moves to the next line whole, not cut at its hyphens. */}
            {packages.map((name) => (
              <span key={name}>
                <span className="inline-block max-w-full">{name}</span>{" "}
              </span>
            ))}
          </span>
        </code>
      </pre>
    </figure>
  );
}
