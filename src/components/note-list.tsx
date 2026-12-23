import Link from "next/link";
import type { NoteMeta } from "@/lib/notes";
import { ArrowIcon } from "./icons";
import { Reveal } from "./reveal";

export type NoteListItem = NoteMeta & {
  snippet?: string;
};

function formatDate(dateStr: string): string {
  if (!dateStr) {
    return "";
  }

  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function NoteRow({
  note,
  headingLevel = "h3",
}: {
  note: NoteListItem;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;

  return (
    <Link
      href={`/notes/${note.slug}`}
      className="group flex flex-col gap-2 px-6 py-5 transition-colors hover:bg-panel-2/70 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
    >
      <div className="min-w-0">
        <Heading className="text-base font-medium text-ink transition-colors group-hover:text-accent">
          {note.title}
        </Heading>
        <p className="mt-1 line-clamp-2 text-sm text-muted">
          {note.snippet ?? note.summary}
        </p>
        {note.tags.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded border border-edge px-1.5 py-0.5 font-mono text-[10px] text-faint"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-4 font-mono text-[11px] text-faint">
        <time dateTime={note.date}>{formatDate(note.date)}</time>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">{note.readingTime} min</span>
        <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}

export function NoteList({
  notes,
  animate = true,
  headingLevel = "h3",
}: {
  notes: NoteListItem[];
  animate?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  return (
    <ul className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel/50">
      {notes.map((note, i) => (
        <li key={note.slug}>
          {animate ? (
            <Reveal delay={i * 50}>
              <NoteRow note={note} headingLevel={headingLevel} />
            </Reveal>
          ) : (
            <NoteRow note={note} headingLevel={headingLevel} />
          )}
        </li>
      ))}
    </ul>
  );
}
