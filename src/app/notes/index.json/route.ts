import { getAllNotesWithContent, getAllTags } from "@/lib/notes";
import { site } from "@/lib/site";

function buildNotesIndexPayload(): string {
  const notes = getAllNotesWithContent();
  const tags = getAllTags();

  const payload = {
    site: site.url,
    count: notes.length,
    tags,
    searchEndpoint: "/api/notes/search",
    notes: notes.map((note) => ({
      slug: note.slug,
      title: note.title,
      date: note.date,
      summary: note.summary,
      tags: note.tags,
      readingTime: note.readingTime,
      url: `/notes/${note.slug}`,
      markdownUrl: `/notes/${note.slug}.md`,
      originalUrl: note.originalUrl ?? null,
      content: note.content,
    })),
  };

  return JSON.stringify(payload, null, 2);
}

const notesIndexJson = buildNotesIndexPayload();

export async function GET() {
  return new Response(notesIndexJson, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
