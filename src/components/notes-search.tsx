"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { NoteMeta } from "@/lib/notes";
import { NoteList, type NoteListItem } from "./note-list";

export type SearchableNote = NoteMeta & {
  plainText: string;
};

const urlListeners = new Set<() => void>();

function subscribeToUrl(onChange: () => void): () => void {
  urlListeners.add(onChange);
  window.addEventListener("popstate", onChange);

  return () => {
    urlListeners.delete(onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function getUrlSearch(): string {
  return window.location.search;
}

function getServerUrlSearch(): string {
  return "";
}

function replaceUrlParams(query: string, tag: string | null): void {
  const params = new URLSearchParams(window.location.search);
  const trimmed = query.trim();

  if (trimmed) {
    params.set("q", trimmed);
  } else {
    params.delete("q");
  }

  if (tag) {
    params.set("tag", tag);
  } else {
    params.delete("tag");
  }

  const nextSearch = params.toString();
  const nextUrl = nextSearch
    ? `${window.location.pathname}?${nextSearch}`
    : window.location.pathname;

  window.history.replaceState(null, "", nextUrl);

  for (const listener of urlListeners) {
    listener();
  }
}

function buildSnippet(text: string, term: string, maxLength = 160): string {
  const lower = text.toLowerCase();
  const index = lower.indexOf(term);

  if (index === -1) {
    return "";
  }

  const half = Math.floor((maxLength - term.length) / 2);
  let start = Math.max(0, index - half);
  let end = Math.min(text.length, start + maxLength);

  if (end - start < maxLength) {
    start = Math.max(0, end - maxLength);
  }

  if (start > 0) {
    const nextSpace = text.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < index) {
      start = nextSpace + 1;
    }
  }

  if (end < text.length) {
    const prevSpace = text.lastIndexOf(" ", end);
    if (prevSpace > index + term.length) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";

  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

function scoreAndFilterNotes(
  notes: SearchableNote[],
  query: string,
  selectedTag: string | null,
): NoteListItem[] {
  const normalizedTag = selectedTag?.toLowerCase() ?? null;
  const trimmed = query.trim().toLowerCase();
  const terms = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];

  const filtered = normalizedTag
    ? notes.filter((note) =>
        note.tags.some((tag) => tag.toLowerCase() === normalizedTag),
      )
    : notes;

  if (terms.length === 0) {
    return filtered;
  }

  const ranked: Array<{ item: NoteListItem; score: number }> = [];

  for (const note of filtered) {
    const titleLower = note.title.toLowerCase();
    const tagsLower = note.tags.map((tag) => tag.toLowerCase());
    const summaryLower = note.summary.toLowerCase();
    const bodyLower = note.plainText.toLowerCase();

    let score = 0;
    let matchesAll = true;
    let firstBodyTerm: string | null = null;

    for (const term of terms) {
      let termMatched = false;

      if (titleLower.includes(term)) {
        score += 10;
        termMatched = true;
      }

      if (tagsLower.some((tag) => tag.includes(term))) {
        score += 6;
        termMatched = true;
      }

      if (summaryLower.includes(term)) {
        score += 4;
        termMatched = true;
      }

      if (bodyLower.includes(term)) {
        score += 1;
        termMatched = true;

        if (!firstBodyTerm && !summaryLower.includes(term)) {
          firstBodyTerm = term;
        }
      }

      if (!termMatched) {
        matchesAll = false;
        break;
      }
    }

    if (!matchesAll) {
      continue;
    }

    if (titleLower.includes(trimmed)) {
      score += 5;
    }

    const snippet = firstBodyTerm
      ? buildSnippet(note.plainText, firstBodyTerm)
      : undefined;

    ranked.push({
      item: snippet ? { ...note, snippet } : note,
      score,
    });
  }

  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      b.item.date.localeCompare(a.item.date) ||
      a.item.slug.localeCompare(b.item.slug),
  );

  return ranked.map((entry) => entry.item);
}

function getStatusMessage(
  count: number,
  total: number,
  trimmedQuery: string,
  selectedTag: string | null,
): string {
  if (!trimmedQuery && !selectedTag) {
    return `Showing ${total} ${total === 1 ? "note" : "notes"}`;
  }

  if (count === 0) {
    if (trimmedQuery && selectedTag) {
      return `No notes match "${trimmedQuery}" in tag "${selectedTag}"`;
    }

    if (trimmedQuery) {
      return `No notes match "${trimmedQuery}"`;
    }

    return `No notes match tag "${selectedTag}"`;
  }

  return `Showing ${count} of ${total} ${total === 1 ? "note" : "notes"}`;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName;

  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable
  );
}

export function NotesSearch({ notes }: { notes: SearchableNote[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const urlSearch = useSyncExternalStore(
    subscribeToUrl,
    getUrlSearch,
    getServerUrlSearch,
  );
  const [localQuery, setLocalQuery] = useState<string | null>(null);

  const searchParams = useMemo(
    () => new URLSearchParams(urlSearch),
    [urlSearch],
  );
  const urlQuery = searchParams.get("q") ?? "";
  const selectedTagParam = searchParams.get("tag");
  const query = localQuery ?? urlQuery;
  const trimmedQuery = query.trim();

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags) {
        tagSet.add(tag);
      }
    }

    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const selectedTag = useMemo(() => {
    if (!selectedTagParam) {
      return null;
    }

    const match = allTags.find(
      (tag) => tag.toLowerCase() === selectedTagParam.toLowerCase(),
    );

    return match ?? selectedTagParam;
  }, [allTags, selectedTagParam]);

  const results = useMemo(
    () => scoreAndFilterNotes(notes, query, selectedTag),
    [notes, query, selectedTag],
  );

  const statusMessage = useMemo(
    () =>
      getStatusMessage(results.length, notes.length, trimmedQuery, selectedTag),
    [results.length, notes.length, trimmedQuery, selectedTag],
  );

  const [announcedStatus, setAnnouncedStatus] = useState(
    `Showing ${notes.length} ${notes.length === 1 ? "note" : "notes"}`,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAnnouncedStatus(statusMessage);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  useEffect(() => {
    function handleGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableElement(event.target)
      ) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    }

    window.addEventListener("keydown", handleGlobalKeyDown);

    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  function handleQueryChange(nextQuery: string) {
    setLocalQuery(nextQuery);
    replaceUrlParams(nextQuery, selectedTag);
  }

  function handleTagSelect(nextTag: string | null) {
    replaceUrlParams(query, nextTag);
  }

  function handleClearQuery() {
    setLocalQuery("");
    replaceUrlParams("", selectedTag);
    inputRef.current?.focus();
  }

  function handleResetFilters() {
    setLocalQuery("");
    replaceUrlParams("", null);
    inputRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    replaceUrlParams(query, selectedTag);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape" && query) {
      event.preventDefault();
      handleClearQuery();
    }
  }

  const hasActiveFilters = Boolean(trimmedQuery || selectedTag);

  return (
    <div>
      <search aria-label="Search notes">
        <form action="/notes" method="GET" onSubmit={handleSubmit}>
          <label
            htmlFor="notes-search"
            className="block font-mono text-xs text-muted"
          >
            Search notes
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                id="notes-search"
                name="q"
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search title, tags, or body..."
                autoComplete="off"
                className="min-h-11 w-full rounded-lg border border-edge bg-panel px-4 py-2.5 pr-20 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={handleClearQuery}
                  className="absolute right-2 top-1/2 min-h-8 -translate-y-1/2 rounded-md border border-edge-2 bg-panel-2 px-2.5 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-ink"
                >
                  Clear
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-edge-2 bg-panel-2 px-1.5 py-0.5 font-mono text-[11px] text-faint sm:inline-block"
                >
                  /
                </kbd>
              )}
            </div>
            {selectedTag ? (
              <input type="hidden" name="tag" value={selectedTag} />
            ) : null}
          </div>
        </form>

        {allTags.length > 0 ? (
          <div
            role="group"
            aria-label="Filter notes by tag"
            className="mt-4 flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={selectedTag === null}
              onClick={() => handleTagSelect(null)}
              className={`min-h-8 rounded-md border px-3 py-1 font-mono text-xs transition-colors ${
                selectedTag === null
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-edge bg-panel text-muted hover:border-edge-2 hover:text-ink"
              }`}
            >
              All
            </button>
            {allTags.map((tag) => {
              const isSelected =
                selectedTag !== null &&
                selectedTag.toLowerCase() === tag.toLowerCase();

              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleTagSelect(isSelected ? null : tag)}
                  className={`min-h-8 rounded-md border px-3 py-1 font-mono text-xs transition-colors ${
                    isSelected
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-edge bg-panel text-muted hover:border-edge-2 hover:text-ink"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        ) : null}
      </search>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p
          role="status"
          aria-live="polite"
          className="font-mono text-xs text-muted"
        >
          {announcedStatus}
        </p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-8 rounded-md border border-edge px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:border-edge-2 hover:text-ink"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      <div className="mt-4">
        {results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-edge-2 bg-panel/40 p-8 text-center">
            <p className="font-mono text-sm text-muted">{statusMessage}.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex min-h-9 items-center justify-center rounded-lg border border-edge-2 bg-panel-2 px-4 py-1.5 font-mono text-xs text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <NoteList notes={results} animate={false} headingLevel="h2" />
        )}
      </div>
    </div>
  );
}
