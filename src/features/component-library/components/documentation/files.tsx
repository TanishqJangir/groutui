"use client";

import { useState, type ReactNode } from "react";
import { Code, FileIcon } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icons";
import type { ComponentSource } from "@/features/component-library/lib/merge-files";
import { branch } from "../sidebar";
import { InstallCommand } from "./install-command";

const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);
const folderOf = (file: string) => file.slice(0, file.lastIndexOf("/") + 1);
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

type Entry = { id: string; folder: string; name: string; icon: ReactNode; bar?: string; body: ReactNode };

// Everything the component adds to a project, as a tree. What is picked in it shows below.
export function Files({
  source,
  assets,
  packages,
}: {
  source: ComponentSource;
  assets: string[];
  packages: string[];
}) {
  const entries: Entry[] = [
    {
      id: source.file,
      folder: `components/ui/${folderOf(source.file)}`,
      name: nameOf(source.file),
      icon: <FileIcon />,
      body: <Source {...source} />,
    },
    ...[...new Set(assets.map(folderOf))].map((folder) => {
      const files = assets.filter((file) => folderOf(file) === folder);
      return {
        id: folder,
        folder: `public/${folder}`,
        name: files.length === 1 ? nameOf(files[0]) : count(files.length, "file"),
        icon: <Icon name="download" />,
        bar: "Click a file to download it",
        body: <Downloads files={files} />,
      };
    }),
    ...(packages.length
      ? [
          {
            id: "packages",
            folder: "package.json",
            name: count(packages.length, "package"),
            icon: <Icon name="terminal" />,
            bar: "Install these too",
            body: <InstallCommand packages={packages} />,
          },
        ]
      : []),
  ];
  const [picked, setPicked] = useState(entries[0].id);
  const shown = entries.find(({ id }) => id === picked) ?? entries[0];

  return (
    <div>
      <p className="text-sm/6 text-pretty text-muted-foreground">
        {entries.length > 1
          ? "The install command adds all of this. To do it by hand, save each file in the folder shown."
          : "The install command adds this file. To do it by hand, save it in the folder shown."}
      </p>
      <div className="mt-4 space-y-3">
        {[...new Set(entries.map(({ folder }) => folder))].map((folder) => (
          <div key={folder}>
            <p className="font-mono text-[13px]/6 break-all text-muted-foreground">{folder}</p>
            <ul className="ml-1">
              {entries.filter((entry) => entry.folder === folder).map(({ id, name, icon }) => (
                <li key={id} className={branch}>
                  <button
                    type="button"
                    aria-pressed={id === shown.id}
                    onClick={() => setPicked(id)}
                    className="flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left font-mono text-[13px]/5 text-foreground/85 transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/40 aria-pressed:bg-accent aria-pressed:text-foreground"
                  >
                    {icon}
                    <span className="min-w-0 break-words">{name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-6">
        {shown.bar && <p className="pb-2 text-[13px] text-muted-foreground">{shown.bar}</p>}
        {shown.body}
      </div>
    </div>
  );
}

// The code under its file's name. Long code starts as its first lines, and Expand shows all of it.
function Source({ file, code }: ComponentSource) {
  const [open, setOpen] = useState(false);
  const lines = code.trimEnd().split("\n").length;
  const long = lines > 15;
  return (
    // Clipped, not hidden: that would keep the bar and the button from sticking to the panel.
    <figure
      className={`relative overflow-clip rounded-lg bg-surface ring-1 ring-border ${long ? "[&>pre]:pb-16" : ""} ${
        long && !open ? "[&>pre]:h-96 [&>pre]:overflow-hidden" : ""
      }`}
    >
      {/* -top-4 is the padding of the panel. */}
      <figcaption className="sticky -top-4 z-10 flex min-h-11 items-center gap-2 border-b border-border bg-surface px-4 font-mono text-[13px]">
        <FileIcon />
        <span className="min-w-0 flex-1 truncate">{nameOf(file)}</span>
        <CopyButton text={code} label={`Copy ${file}`} className="font-sans" />
      </figcaption>
      <Code code={code} title={file} />
      {long && (
        <div
          className={`pointer-events-none sticky bottom-0 -mt-24 flex h-24 items-end justify-center pb-4 ${
            open ? "" : "bg-linear-to-t from-surface from-35% to-transparent"
          }`}
        >
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="pointer-events-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 text-[13px] font-medium transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {open ? "Collapse" : `Expand ${lines} lines`}
            <Icon name="chevronDown" className={`size-3.5 ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      )}
    </figure>
  );
}

function Downloads({ files }: { files: string[] }) {
  return (
    <ul className="grid grid-cols-4 gap-2 pb-6">
      {files.map((file) => (
        <li key={file}>
          <a
            href={`/${file}`}
            download
            title={nameOf(file)}
            aria-label={`Download ${nameOf(file)}`}
            className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface transition-opacity duration-150 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {/\.(webp|png|jpe?g|svg|avif|gif)$/.test(file) ? (
              // eslint-disable-next-line @next/next/no-img-element -- the raw file is what gets downloaded
              <img src={`/${file}`} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <span className="p-1 text-center font-mono text-[11px]/4 break-all text-muted-foreground">{nameOf(file)}</span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
