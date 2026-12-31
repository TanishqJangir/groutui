import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { SponsorBoxes } from "@/components/ui/sponsor-boxes";
import { allDocs, allGroups, componentHref, library, libraryOf } from "@/registry";
import { WorkspaceProvider } from "../workspace-context";
import { newestFirst, previewOf } from "../lib/previews";
import { Search, SearchButton, type SearchEntry } from "./search";
import { Sidebar, type SidebarLibrary } from "./sidebar";

// Only for the site's own text: the previews are pages of their own, and keep theirs.
const monaSans = localFont({
  src: "../../../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

// Only what search needs: the whole registry would be a large part of the page's code.
const entries: SearchEntry[] = [
  // Before the components, so a category wins a tie with one of the same name.
  ...allGroups.map(({ name, description, href }) => ({ name, description, href, where: `All ${library(libraryOf(href)).title.toLowerCase()}` })),
  ...newestFirst(allDocs).map((doc) => {
    const href = componentHref(doc);
    return { name: doc.name, description: doc.description, href, where: `${library(libraryOf(href)).title}, ${doc.category}`, preview: previewOf(doc) };
  }),
];

// Only names and links, for the same reason.
const libraries: SidebarLibrary[] = (["component", "background", "section", "landing page"] as const).map((kind) => {
  const { title, groups } = library(kind);
  return {
    title,
    groups: groups.map(({ name, href, items }) => ({ name, href, items: items.map((doc) => ({ name: doc.name, href: componentHref(doc) })) })),
  };
});

export function Shell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      {/* No site header, sponsors or footer where the sidebar is: an open component has the whole window. */}
      <div className={`${monaSans.className} [&:has(#sidebar)>header]:hidden [&:has(#sidebar)>aside]:hidden [&:has(#sidebar)>footer]:hidden flex min-h-dvh flex-1 flex-col`}>
        <SiteHeader
          className="sticky top-0 z-30 mx-auto w-full max-w-[1920px] bg-background px-5! sm:px-8! lg:px-10!"
          search={<SearchButton />}
          after={<MobileMenu />}
        />
        <div className="flex flex-1">
          <Sidebar libraries={libraries} />
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
        <SponsorBoxes className="max-w-[1920px] px-5 sm:px-8 lg:px-10" />
        <SiteFooter className="max-w-[1920px] px-5 sm:px-8 lg:px-10" />
        <Search entries={entries} />
      </div>
    </WorkspaceProvider>
  );
}
