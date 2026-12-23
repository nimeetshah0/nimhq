import { getAllNotes } from "@/lib/notes";
import { site } from "@/lib/site";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRssDate(dateStr: string): string | null {
  if (!dateStr) {
    return null;
  }

  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toUTCString();
}

function buildRssXml(): string {
  const notes = getAllNotes();
  const latestDate = notes.map((note) => toRssDate(note.date)).find(Boolean);

  const items = notes.map((note) => {
    const link = `${site.url}/notes/${note.slug}`;
    const pubDate = toRssDate(note.date);
    const categories = note.tags
      .map((tag) => `      <category>${escapeXml(tag)}</category>`)
      .join("\n");

    const lines = [
      "    <item>",
      `      <title>${escapeXml(note.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
    ];

    if (pubDate) {
      lines.push(`      <pubDate>${escapeXml(pubDate)}</pubDate>`);
    }

    lines.push(`      <description>${escapeXml(note.summary)}</description>`);

    if (categories) {
      lines.push(categories);
    }

    lines.push("    </item>");

    return lines.join("\n");
  });

  const channelLines = [
    `    <title>${escapeXml(`${site.name} — Notes`)}</title>`,
    `    <link>${escapeXml(`${site.url}/notes`)}</link>`,
    `    <description>${escapeXml(`Notes and engineering writing by ${site.name} (${site.brand}).`)}</description>`,
    "    <language>en-us</language>",
    `    <atom:link href="${escapeXml(`${site.url}/notes/rss.xml`)}" rel="self" type="application/rss+xml" />`,
  ];

  if (latestDate) {
    channelLines.push(
      `    <lastBuildDate>${escapeXml(latestDate)}</lastBuildDate>`,
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    ...channelLines,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

const rssXml = buildRssXml();

export async function GET() {
  return new Response(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
