import { getAllNotes } from "@/lib/notes";
import { resumeMarkdown } from "@/lib/resume";
import { site } from "@/lib/site";

const CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";

function buildLlmsTxt(): string {
  const notes = getAllNotes();
  const lines: string[] = [
    resumeMarkdown.trimEnd(),
    "",
    "---",
    "",
    "## Notes",
    "",
    `- HTML index: ${site.url}/notes`,
    `- Markdown directory: ${site.url}/notes.md`,
    `- Full-text JSON index: ${site.url}/notes/index.json`,
    `- Search API: ${site.url}/api/notes/search?q=<query>&tag=<tag>`,
    `- RSS 2.0 feed: ${site.url}/notes/rss.xml`,
    "",
  ];

  for (const note of notes) {
    const tagList = note.tags.length > 0 ? note.tags.join(", ") : "none";
    lines.push(
      `- [${note.title}](${site.url}/notes/${note.slug}.md) (${note.date || "undated"} · tags: ${tagList}) — ${note.summary}`,
    );
  }

  return `${lines.join("\n")}\n`;
}

const llmsTxtBody = buildLlmsTxt();

export async function GET() {
  return new Response(llmsTxtBody, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      Link: `<${site.resume.markdown}>; rel="alternate"; type="text/markdown", <${site.resume.pdf}>; rel="alternate"; type="application/pdf"`,
    },
  });
}
