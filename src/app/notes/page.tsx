import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { NotesSearch, type SearchableNote } from "@/components/notes-search";
import { getAllNotes, getNoteBySlug } from "@/lib/notes";

export const metadata: Metadata = {
  title: "Notes",
  description:
    "Notes, thoughts, and articles on engineering, products, and physics by Nimeet Shah.",
  alternates: { canonical: "/notes" },
};

function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s+/gm, "")
    .replace(/[*_~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function NotesPage() {
  const notes = getAllNotes();
  const searchableNotes: SearchableNote[] = notes.map((meta) => {
    const fullNote = getNoteBySlug(meta.slug);

    return {
      ...meta,
      plainText: fullNote ? stripMarkdown(fullNote.content) : "",
    };
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs text-muted transition-colors hover:text-accent"
      >
        <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
        nimhq
      </Link>

      <div className="mt-8 flex items-center gap-3 font-mono text-xs tracking-wide text-accent">
        <span className="text-faint">$</span>
        <span>ls -lt ~/notes</span>
      </div>

      <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
        Notes
      </h1>

      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
        Notes and thoughts on engineering, products, and physics — plus articles
        originally published on Medium.{" "}
        <span className="font-mono text-xs text-faint">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </span>
      </p>

      <div className="mt-10">
        {notes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-edge-2 bg-panel/40 p-8 text-center font-mono text-sm text-muted">
            No notes published yet.
          </div>
        ) : (
          <NotesSearch notes={searchableNotes} />
        )}
      </div>
    </div>
  );
}
