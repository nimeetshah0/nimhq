import { getAllNotes, getRawNoteMarkdown } from "@/lib/notes";

export function generateStaticParams() {
  return getAllNotes().map((note) => ({ slug: note.slug }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const markdown = getRawNoteMarkdown(slug);

  if (markdown === null) {
    return new Response("Note not found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      Vary: "Accept",
      Link: `</notes/${slug}>; rel="canonical", </notes.md>; rel="index"; type="text/markdown"`,
    },
  });
}
