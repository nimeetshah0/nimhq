import { readFileSync } from "node:fs";
import { join } from "node:path";

// Read once at module scope so GET route handlers stay pure and prerender
// cleanly under `cacheComponents: true`.
export const resumeMarkdown = readFileSync(
  join(process.cwd(), "public/Nimeet_Shah_Resume.md"),
  "utf-8",
);

const CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";

export function createResumeTextResponse(options: {
  contentType: string;
  link: string;
  vary?: string;
}): Response {
  const headers = new Headers({
    "Content-Type": options.contentType,
    "Cache-Control": CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    Link: options.link,
  });

  if (options.vary) {
    headers.set("Vary", options.vary);
  }

  return new Response(resumeMarkdown, {
    status: 200,
    headers,
  });
}
