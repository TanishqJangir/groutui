import pkg from "../../package.json";

export const siteConfig = {
  name: "Grout UI",
  version: pkg.version,
  url: "https://groutui.com",
  email: "tanishqjangir001@gmail.com",
  repoUrl: "https://github.com/TanishqJangir/groutui",
  coffeeUrl: "https://buymeacoffee.com/tanishqjangir",
  // Shown while no brand is paying (features/sponsor). With null, the place asks for a sponsor.
  sponsor: { name: "Inboxian", href: "https://inboxian.si" } as { name: string; href: string } | null,
};
