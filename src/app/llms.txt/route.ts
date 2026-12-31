import { siteConfig } from "@/lib/site";
import { componentHref, library } from "@/registry";

// The whole library as plain text, for AI assistants (llmstxt.org). Written at build time.
export function GET() {
  const { name, url, repoUrl } = siteConfig;
  const libraries = (["component", "background", "section", "landing page"] as const).map((kind) => {
    const { title, items } = library(kind);
    return `## ${title}\n\n${items.map((doc) => `- [${doc.name}](${url}${componentHref(doc)}): ${doc.description}`).join("\n")}`;
  });
  const text = `# ${name}

> Free, animated React components, backgrounds, sections and landing pages for Tailwind CSS v4. The code is copied into your project, so you can change all of it.

- Add one: \`npx groutui@latest add <slug>\`, where the slug is the last part of its address below, such as \`earthrise\`. It goes in \`components/ui\`.
- Its code as JSON, with its packages and files: ${url}/r/<slug>.json
- It needs React and Tailwind CSS v4. Anything more is listed on its page.
- The code is under the MIT license, for personal and commercial work. The pictures, characters and names in the demos are not part of it.
- Source: ${repoUrl}

${libraries.join("\n\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
