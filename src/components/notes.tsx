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
