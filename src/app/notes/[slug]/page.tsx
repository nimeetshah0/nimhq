import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowIcon, ArrowUpRightIcon } from "@/components/icons";
import { NoteBody } from "@/components/note-body";
import {
  formatNoteDate,
  getAdjacentNotes,
  getAllNotes,
  getNoteBySlug,
} from "@/lib/notes";
import { site, socials } from "@/lib/site";

export function generateStaticParams() {
  return getAllNotes().map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/notes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const note = getNoteBySlug(slug);

  if (!note) {
    return { title: "Note not found" };
  }

  return {
    title: note.title,
    description: note.summary,
    keywords: note.tags,
    alternates: {
      canonical: `/notes/${note.slug}`,
      types: {
        "text/markdown": [
          {
            url: `/notes/${note.slug}.md`,
            title: `${note.title} (Markdown)`,
          },
        ],
      },
    },
    openGraph: {
      type: "article",
      url: `/notes/${note.slug}`,
      title: note.title,
      description: note.summary,
      publishedTime: note.date,
      modifiedTime: note.date,
      authors: [site.name],
      tags: note.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: note.title,
      description: note.summary,
    },
  };
}

export default async function NotePage({ params }: PageProps<"/notes/[slug]">) {
  const { slug } = await params;
  const note = getNoteBySlug(slug);

  if (!note) {
    notFound();
  }

  const { newer, older } = getAdjacentNotes(note.slug);
  const articleUrl = `${site.url}/notes/${note.slug}`;
  const markdownUrl = `${site.url}/notes/${note.slug}.md`;
  const sameAs = socials
    .filter((social) => social.id !== "mail")
    .map((social) => social.href);
  const author = {
    "@type": "Person",
    name: site.name,
    url: site.url,
    jobTitle: site.work.title,
    worksFor: {
      "@type": "Organization",
      name: site.work.company,
      url: site.work.url,
    },
    sameAs,
  };
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${articleUrl}#article`,
        headline: note.title,
        description: note.summary,
        url: articleUrl,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": articleUrl,
        },
        datePublished: note.date,
        dateModified: note.date,
        inLanguage: "en-US",
        wordCount: note.wordCount,
        timeRequired: `PT${note.readingTime}M`,
        keywords: note.tags,
        articleSection: "Notes",
        isAccessibleForFree: true,
        author,
        publisher: author,
        encoding: {
          "@type": "MediaObject",
          encodingFormat: "text/markdown",
          contentUrl: markdownUrl,
        },
        ...(note.originalUrl ? { isBasedOn: note.originalUrl } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: site.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Notes",
            item: `${site.url}/notes`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: note.title,
            item: articleUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-14 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <nav aria-label="Breadcrumb">
        <Link
          href="/notes"
          className="inline-flex min-h-6 items-center gap-2 font-mono text-xs text-muted transition-colors hover:text-accent"
        >
          <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
          All notes
        </Link>
      </nav>

      <article className="mt-8">
        <header className="border-b border-edge pb-8">
          <div className="flex items-center gap-3 font-mono text-xs tracking-wide text-accent">
            <span className="text-faint">$</span>
            <span className="truncate">cat ~/notes/{note.slug}.md</span>
          </div>

          <h1 className="mt-4 text-balance text-3xl font-semibold leading-[1.15] tracking-tight text-ink sm:text-4xl">
            {note.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs text-faint">
            <time dateTime={note.date}>{formatNoteDate(note.date)}</time>
            <span>·</span>
            <span>{note.readingTime} min read</span>
            {note.originalUrl ? (
              <>
                <span>·</span>
                <a
                  href={note.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-muted transition-colors hover:text-accent"
                >
                  Originally published on Medium
                  <ArrowUpRightIcon className="h-3.5 w-3.5" />
                </a>
              </>
            ) : null}
          </div>

          {note.tags.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {note.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-edge bg-panel/60 px-2 py-0.5 font-mono text-[11px] text-faint"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </header>

        <div className="note-prose mt-10">
          <NoteBody content={note.content} />
        </div>

        <footer className="mt-14 border-t border-edge pt-8">
          {newer || older ? (
            <nav
              aria-label="Adjacent notes"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                {newer ? (
                  <Link
                    href={`/notes/${newer.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-edge bg-panel/50 p-4 transition-colors hover:border-edge-2 hover:bg-panel"
                  >
                    <span className="font-mono text-[11px] uppercase tracking-wider text-faint">
                      ← Newer
                    </span>
                    <span className="mt-1.5 text-sm font-medium text-ink transition-colors group-hover:text-accent">
                      {newer.title}
                    </span>
                  </Link>
                ) : null}
              </div>
              <div>
                {older ? (
                  <Link
                    href={`/notes/${older.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-edge bg-panel/50 p-4 text-left transition-colors hover:border-edge-2 hover:bg-panel sm:text-right"
                  >
                    <span className="font-mono text-[11px] uppercase tracking-wider text-faint">
                      Older →
                    </span>
                    <span className="mt-1.5 text-sm font-medium text-ink transition-colors group-hover:text-accent">
                      {older.title}
                    </span>
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : null}

          <div className="mt-8">
            <Link
              href="/notes"
              className="inline-flex min-h-6 items-center gap-2 font-mono text-xs text-accent transition-opacity hover:opacity-80"
            >
              <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
              Back to all notes
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
