import Link from "next/link";
import { getAllNotes } from "@/lib/notes";
import { ArrowIcon } from "./icons";
import { NoteList } from "./note-list";
import { Section } from "./section";

const LIMIT = 5;

export function Notes() {
  const allNotes = getAllNotes();
  const visibleNotes = allNotes.slice(0, LIMIT);

  return (
    <Section
      id="notes"
      eyebrow="ls ~/notes"
      title="Notes"
      description="Notes and thoughts on engineering, products, and physics — plus articles originally published on Medium."
    >
      <search aria-label="Search notes" className="mb-6">
        <form
          action="/notes"
          method="GET"
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <label htmlFor="home-notes-search" className="sr-only">
            Search notes
          </label>
          <input
            id="home-notes-search"
            name="q"
            type="search"
            placeholder="Search notes & thoughts..."
            className="min-h-10 flex-1 rounded-lg border border-edge bg-panel px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          />
          <button
            type="submit"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-edge-2 bg-panel-2 px-4 py-2 font-mono text-xs text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Search
          </button>
        </form>
      </search>

      {visibleNotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-edge-2 bg-panel/40 p-8 text-center font-mono text-sm text-muted">
          No notes published yet.
        </div>
      ) : (
        <NoteList notes={visibleNotes} />
      )}

      <div className="mt-8">
        <Link
          href="/notes"
          className="inline-flex items-center gap-2 font-mono text-sm text-accent transition-opacity hover:opacity-80"
        >
          All notes ({allNotes.length})
          <ArrowIcon className="h-4 w-4" />
        </Link>
      </div>
    </Section>
  );
}
