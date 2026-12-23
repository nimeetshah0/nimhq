import { getAllNotes, getAllTags } from "@/lib/notes";
import { site } from "@/lib/site";

function buildNotesDirectoryMarkdown(): string {
  const notes = getAllNotes();
  const tags = getAllTags();

  const lines: string[] = [
    `# Notes — ${site.name} (${site.brand})`,
    "",
    "Published writing and engineering notes in Markdown.",
    "",
    "## Machine-Readable Endpoints",
    "",
    "- Search API: `/api/notes/search?q=<query>&tag=<tag>` (returns JSON by default; pass `format=markdown` or `Accept: text/markdown` for Markdown)",
    "- Full-text JSON index: `/notes/index.json`",
    "- RSS 2.0 feed: `/notes/rss.xml`",
    "- This directory: `/notes.md`",
    "- Individual note Markdown: `/notes/<slug>.md`",
    "",
  ];

  if (tags.length > 0) {
    lines.push(`**Tags:** ${tags.join(", ")}`, "");
  }

  lines.push(`## All Notes (${notes.length})`, "");

  for (const note of notes) {
    const tagList = note.tags.length > 0 ? note.tags.join(", ") : "none";
    lines.push(
      `### ${note.title}`,
      `- Date: ${note.date || "undated"}`,
      `- Tags: ${tagList}`,
      `- Summary: ${note.summary}`,
      `- HTML: ${site.url}/notes/${note.slug}`,
      `- Markdown: ${site.url}/notes/${note.slug}.md`,
    );

    if (note.originalUrl) {
      lines.push(`- Original: ${note.originalUrl}`);
    }

    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

const notesDirectoryMarkdown = buildNotesDirectoryMarkdown();

export async function GET() {
  return new Response(notesDirectoryMarkdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      Link: `</notes>; rel="alternate"; type="text/html", </notes/index.json>; rel="alternate"; type="application/json", </notes/rss.xml>; rel="alternate"; type="application/rss+xml"`,
    },
  });
}
