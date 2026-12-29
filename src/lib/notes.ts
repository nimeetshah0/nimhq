import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type NoteMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  wordCount: number;
  readingTime: number;
  originalUrl?: string;
  draft?: boolean;
};

export type Note = NoteMeta & {
  content: string;
};

export type SearchableNote = NoteMeta & {
  plainText: string;
};

export type NoteSearchResult = NoteMeta & {
  score: number;
  snippet: string;
  url: string;
  markdownUrl: string;
};

type LoadedNote = Note & {
  plainText: string;
};

const NOTES_DIR = join(process.cwd(), "content/notes");

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function parseFrontmatter(raw: string): {
  data: Record<string, string | string[] | boolean>;
  content: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: raw };
  }

  const lines = match[1].split(/\r?\n/);
  const data: Record<string, string | string[] | boolean> = {};
  let currentListKey: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    if (currentListKey && trimmed.startsWith("- ")) {
      const existing = data[currentListKey];
      const item = unquote(trimmed.slice(2));
      if (Array.isArray(existing) && item) {
        existing.push(item);
      }
      continue;
    }

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) {
      currentListKey = null;
      continue;
    }

    const key = line.slice(0, colonIndex).trim();
    const rawValue = line.slice(colonIndex + 1).trim();

    if (!key) {
      currentListKey = null;
      continue;
    }

    if (rawValue === "") {
      data[key] = [];
      currentListKey = key;
      continue;
    }

    currentListKey = null;

    if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
      const inner = rawValue.slice(1, -1).trim();
      data[key] = inner
        ? inner
            .split(",")
            .map((part) => unquote(part))
            .filter(Boolean)
        : [];
      continue;
    }

    if (rawValue === "true") {
      data[key] = true;
      continue;
    }

    if (rawValue === "false") {
      data[key] = false;
      continue;
    }

    data[key] = unquote(rawValue);
  }

  return { data, content: match[2].trim() };
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s+/gm, "")
    .replace(/[*_~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }

  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");

  return `${cut.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd()}…`;
}

function readString(
  data: Record<string, string | string[] | boolean>,
  key: string,
): string {
  const value = data[key];

  return typeof value === "string" ? value : "";
}

function readStringArray(
  data: Record<string, string | string[] | boolean>,
  key: string,
): string[] {
  const value = data[key];

  return Array.isArray(value) ? value : [];
}

function loadAllNotes(): LoadedNote[] {
  if (!existsSync(NOTES_DIR)) {
    return [];
  }

  const files = readdirSync(NOTES_DIR).filter((file) => file.endsWith(".md"));
  const notes: LoadedNote[] = [];

  for (const file of files) {
    const slug = file.slice(0, -3);
    const raw = readFileSync(join(NOTES_DIR, file), "utf-8");
    const { data, content } = parseFrontmatter(raw);
    const draft = data.draft === true;

    if (draft) {
      continue;
    }

    const plainText = stripMarkdown(content);
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;
    const title = readString(data, "title") || slug;
    const date = readString(data, "date");
    const summary = readString(data, "summary") || truncate(plainText, 180);
    const tags = readStringArray(data, "tags");
    const originalUrl = readString(data, "originalUrl") || undefined;

    notes.push({
      slug,
      title,
      date,
      summary,
      tags,
      wordCount,
      readingTime: Math.max(1, Math.round(wordCount / 200)),
      originalUrl,
      draft,
      content,
      plainText,
    });
  }

  return notes.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
}

function toNoteMeta(note: LoadedNote): NoteMeta {
  const { content: _content, plainText: _plainText, ...meta } = note;

  return meta;
}

function toNote(note: LoadedNote): Note {
  const { plainText: _plainText, ...rest } = note;

  return rest;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) {
    return 0;
  }

  let count = 0;
  let index = haystack.indexOf(needle);

  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }

  return count;
}

function buildSnippet(
  plainText: string,
  summary: string,
  terms: string[],
  maxLength = 180,
): string {
  if (!plainText || terms.length === 0) {
    return summary;
  }

  const lowerBody = plainText.toLowerCase();
  let firstMatch = -1;

  for (const term of terms) {
    const index = lowerBody.indexOf(term);
    if (index !== -1 && (firstMatch === -1 || index < firstMatch)) {
      firstMatch = index;
    }
  }

  if (firstMatch === -1) {
    return summary;
  }

  if (plainText.length <= maxLength) {
    return plainText;
  }

  const halfWindow = Math.floor(maxLength / 2);
  let start = Math.max(0, firstMatch - halfWindow);
  let end = Math.min(plainText.length, start + maxLength);

  if (end - start < maxLength) {
    start = Math.max(0, end - maxLength);
  }

  if (start > 0) {
    const nextSpace = plainText.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < firstMatch) {
      start = nextSpace + 1;
    }
  }

  if (end < plainText.length) {
    const prevSpace = plainText.lastIndexOf(" ", end);
    if (prevSpace > firstMatch) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? "…" : "";
  const suffix = end < plainText.length ? "…" : "";

  return `${prefix}${plainText.slice(start, end).trim()}${suffix}`;
}

/** Returns published notes metadata sorted newest-first. */
export function getAllNotes(): NoteMeta[] {
  return loadAllNotes().map(toNoteMeta);
}

/** Returns published notes with full Markdown content sorted newest-first. */
export function getAllNotesWithContent(): Note[] {
  return loadAllNotes().map(toNote);
}

/** Returns a single published note by slug, matching against known files only. */
export function getNoteBySlug(slug: string): Note | null {
  const match = loadAllNotes().find((note) => note.slug === slug);

  return match ? toNote(match) : null;
}

/** Returns the exact raw Markdown file contents (including frontmatter) for a published note. */
export function getRawNoteMarkdown(slug: string): string | null {
  const match = loadAllNotes().find((note) => note.slug === slug);
  if (!match) {
    return null;
  }

  return readFileSync(join(NOTES_DIR, `${match.slug}.md`), "utf-8");
}

/** Returns all unique tags across published notes, sorted alphabetically. */
export function getAllTags(): string[] {
  const tags = new Set<string>();

  for (const note of loadAllNotes()) {
    for (const tag of note.tags) {
      if (tag) {
        tags.add(tag);
      }
    }
  }

  return Array.from(tags).sort((a, b) => a.localeCompare(b));
}

/**
 * Searches published notes with multi-term case-insensitive ranking:
 * title > tags > summary > plainText body.
 */
export function searchNotes(options: {
  q?: string;
  tag?: string;
  limit?: number;
}): NoteSearchResult[] {
  const normalizedTag = options.tag?.trim().toLowerCase() ?? "";
  const normalizedQuery = options.q?.trim().toLowerCase() ?? "";
  const terms = normalizedQuery
    ? Array.from(new Set(normalizedQuery.split(/\s+/).filter(Boolean)))
    : [];

  let candidates = loadAllNotes();

  if (normalizedTag) {
    candidates = candidates.filter((note) =>
      note.tags.some((tag) => tag.toLowerCase() === normalizedTag),
    );
  }

  let results: NoteSearchResult[];

  if (terms.length === 0) {
    results = candidates.map((note) => ({
      ...toNoteMeta(note),
      score: 0,
      snippet: note.summary,
      url: `/notes/${note.slug}`,
      markdownUrl: `/notes/${note.slug}.md`,
    }));
  } else {
    results = [];

    for (const note of candidates) {
      const lowerTitle = note.title.toLowerCase();
      const lowerTags = note.tags.map((tag) => tag.toLowerCase());
      const lowerSummary = note.summary.toLowerCase();
      const lowerBody = note.plainText.toLowerCase();

      let score = 0;
      let matchedTerms = 0;

      if (terms.length > 1 && lowerTitle.includes(normalizedQuery)) {
        score += 12;
      }

      for (const term of terms) {
        let termMatched = false;

        if (lowerTitle.includes(term)) {
          score += 10;
          termMatched = true;
        }

        if (lowerTags.some((tag) => tag === term)) {
          score += 8;
          termMatched = true;
        } else if (lowerTags.some((tag) => tag.includes(term))) {
          score += 6;
          termMatched = true;
        }

        if (lowerSummary.includes(term)) {
          score += 4;
          termMatched = true;
        }

        const bodyCount = countOccurrences(lowerBody, term);
        if (bodyCount > 0) {
          score += 1 + Math.min(bodyCount - 1, 3);
          termMatched = true;
        }

        if (termMatched) {
          matchedTerms += 1;
        }
      }

      if (score === 0) {
        continue;
      }

      if (matchedTerms === terms.length && terms.length > 1) {
        score += 5;
      }

      results.push({
        ...toNoteMeta(note),
        score,
        snippet: buildSnippet(note.plainText, note.summary, terms, 180),
        url: `/notes/${note.slug}`,
        markdownUrl: `/notes/${note.slug}.md`,
      });
    }

    results.sort(
      (a, b) =>
        b.score - a.score ||
        b.date.localeCompare(a.date) ||
        a.slug.localeCompare(b.slug),
    );
  }

  if (
    typeof options.limit === "number" &&
    Number.isFinite(options.limit) &&
    options.limit > 0
  ) {
    return results.slice(0, Math.floor(options.limit));
  }

  return results;
}

/** Returns the newer and older neighbors relative to the sorted notes list. */
export function getAdjacentNotes(slug: string): {
  newer: NoteMeta | null;
  older: NoteMeta | null;
} {
  const all = getAllNotes();
  const index = all.findIndex((note) => note.slug === slug);

  if (index === -1) {
    return { newer: null, older: null };
  }

  return {
    newer: index > 0 ? all[index - 1] : null,
    older: index < all.length - 1 ? all[index + 1] : null,
  };
}

/** Formats an ISO date string in UTC so YYYY-MM-DD never shifts by timezone. */
export function formatNoteDate(dateStr: string): string {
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
