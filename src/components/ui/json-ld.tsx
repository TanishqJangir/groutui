// What the page is about, in schema.org's words, for search engines and AI.
export function JsonLd({ data }: { data: object }) {
  // Escaped, so no text in it can end the script tag.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
