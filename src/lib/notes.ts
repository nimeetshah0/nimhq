import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type NoteMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  readingTime: number;
  originalUrl?: string;
  draft?: boolean;
};

export type Note = NoteMeta & {
  content: string;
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

function loadAllNotes(): Note[] {
  if (!existsSync(NOTES_DIR)) {
    return [];
  }

  const files = readdirSync(NOTES_DIR).filter((file) => file.endsWith(".md"));
  const notes: Note[] = [];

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
      readingTime: Math.max(1, Math.round(wordCount / 200)),
      originalUrl,
      draft,
      content,
    });
  }

  return notes.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
}

/** Returns published notes metadata sorted newest-first. */
export function getAllNotes(): NoteMeta[] {
  return loadAllNotes().map(({ content: _content, ...meta }) => meta);
}

/** Returns a single published note by slug, matching against known files only. */
export function getNoteBySlug(slug: string): Note | null {
  const match = loadAllNotes().find((note) => note.slug === slug);

  return match ?? null;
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
