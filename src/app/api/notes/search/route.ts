import { prefersMarkdown } from "@/lib/agent";
import { searchNotes, type NoteSearchResult } from "@/lib/notes";
import { site } from "@/lib/site";

const BASE_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=3600",
  "X-Content-Type-Options": "nosniff",
  Vary: "Accept",
};

function parseLimit(raw: string | null): number | undefined {
  if (!raw) {
    return undefined;
  }

  const parsed = Number.parseInt(raw, 10);
  if (
    !Number.isFinite(parsed) ||
    parsed <= 0 ||
    String(parsed) !== raw.trim()
  ) {
    return undefined;
  }

  return parsed;
}

function formatMarkdownResults(options: {
  query: string;
  tag: string;
  results: NoteSearchResult[];
}): string {
  const lines: string[] = [
    `# Notes Search — ${site.name} (${site.brand})`,
    "",
    `- Query: ${options.query || "(all)"}`,
    `- Tag: ${options.tag || "(all)"}`,
    `- Matches: ${options.results.length}`,
    "",
  ];

  if (options.results.length === 0) {
    lines.push(
      "No matching notes found.",
      "",
      "Browse all notes at `/notes.md` or fetch the full index at `/notes/index.json`.",
    );

    return `${lines.join("\n")}\n`;
  }

  for (const result of options.results) {
    const tagList = result.tags.length > 0 ? result.tags.join(", ") : "none";
    lines.push(
      `## ${result.title}`,
      `- Date: ${result.date || "undated"}`,
      `- Tags: ${tagList}`,
      `- HTML: ${site.url}${result.url}`,
      `- Markdown: ${site.url}${result.markdownUrl}`,
      `- Snippet: ${result.snippet}`,
      "",
    );
  }

  return `${lines.join("\n")}\n`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const tag = searchParams.get("tag")?.trim() ?? "";
  const limit = parseLimit(searchParams.get("limit"));
  const format = searchParams.get("format")?.trim().toLowerCase() ?? "";

  const results = searchNotes({
    q: query || undefined,
    tag: tag || undefined,
    limit,
  });

  const wantsMarkdown =
    format === "markdown" ||
    (format !== "json" && prefersMarkdown(request.headers.get("accept")));

  if (wantsMarkdown) {
    return new Response(formatMarkdownResults({ query, tag, results }), {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        "Content-Type": "text/markdown; charset=utf-8",
      },
    });
  }

  return new Response(
    JSON.stringify(
      {
        query,
        tag,
        total: results.length,
        results,
      },
      null,
      2,
    ),
    {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
      },
    },
  );
}
