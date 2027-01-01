import { cacheLife } from "next/cache";
import { siteConfig } from "./site";

// The repository's stars, or null when GitHub does not answer. Remote, so all pages share one answer: GitHub allows
// only 60 requests an hour without a key.
export async function getStars(): Promise<number | null> {
  "use cache: remote";
  try {
    const response = await fetch(siteConfig.repoUrl.replace("github.com", "api.github.com/repos"), { signal: AbortSignal.timeout(5_000) });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const { stargazers_count: stars } = await response.json();
    if (typeof stars !== "number") throw new Error("GitHub sent no star count");
    cacheLife("hours");
    return stars;
  } catch (error) {
    // The pages must still open when GitHub is down. Asked again sooner than a real answer.
    console.error("Could not read the GitHub stars", error);
    cacheLife("minutes");
    return null;
  }
}
