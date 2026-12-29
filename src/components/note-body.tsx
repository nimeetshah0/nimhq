import Link from "next/link";
import { isValidElement, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

function extractCodeLanguage(children: ReactNode): string | null {
  if (!isValidElement(children)) {
    return null;
  }

  const props: unknown = children.props;
  if (
    typeof props === "object" &&
    props !== null &&
    "className" in props &&
    typeof props.className === "string"
  ) {
    const match = props.className.match(/language-([a-z0-9_+-]+)/i);

    return match?.[1] ?? null;
  }

  return null;
}

function isReactNode(value: unknown): value is ReactNode {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    Array.isArray(value) ||
    isValidElement(value)
  );
}

function extractPlainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(extractPlainText).join("");
  }

  if (isValidElement(node)) {
    const props: unknown = node.props;
    if (
      typeof props === "object" &&
      props !== null &&
      "children" in props &&
      isReactNode(props.children)
    ) {
      return extractPlainText(props.children);
    }
  }

  return "";
}

function headingId(children: ReactNode): string | undefined {
  const slug = extractPlainText(children)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || undefined;
}

const components: Components = {
  h1: ({ children }) => (
    <h2
      id={headingId(children)}
      className="mb-4 mt-10 scroll-mt-24 text-2xl font-semibold tracking-tight text-ink"
    >
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2
      id={headingId(children)}
      className="mb-4 mt-10 scroll-mt-24 text-2xl font-semibold tracking-tight text-ink"
    >
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3
      id={headingId(children)}
      className="mb-3 mt-8 scroll-mt-24 text-lg font-semibold tracking-tight text-ink"
    >
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mb-2 mt-6 text-base font-semibold text-ink">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="my-5 max-w-[68ch] text-base leading-[1.75] text-ink/85">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="my-5 max-w-[68ch] list-disc space-y-2 pl-6 text-base leading-[1.75] text-ink/85 marker:text-faint">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-5 max-w-[68ch] list-decimal space-y-2 pl-6 text-base leading-[1.75] text-ink/85 marker:text-faint">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-ink/95">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-6 max-w-[68ch] rounded-r-lg border-l-2 border-accent/60 bg-panel/40 py-3 pl-5 pr-4 text-base italic leading-[1.75] text-muted">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-10 border-edge" />,
  a: ({ href, children }) => {
    const className =
      "text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent";

    if (href && (href.startsWith("http://") || href.startsWith("https://"))) {
      return (
        <a href={href} target="_blank" rel="noreferrer" className={className}>
          {children}
        </a>
      );
    }

    return (
      <Link href={href ?? "#"} className={className}>
        {children}
      </Link>
    );
  },
  pre: ({ children }) => {
    const lang = extractCodeLanguage(children);

    return (
      <div className="my-6 overflow-hidden rounded-xl border border-edge bg-panel">
        {lang ? (
          <div className="border-b border-edge px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-faint">
            {lang}
          </div>
        ) : null}
        <pre
          role="region"
          aria-label={lang ? `${lang} code block` : "Code block"}
          tabIndex={0}
          className="overflow-x-auto p-4 font-mono text-[0.84rem] leading-relaxed text-ink/90"
        >
          {children}
        </pre>
      </div>
    );
  },
  table: ({ children }) => (
    <div
      tabIndex={0}
      role="region"
      aria-label="Data table"
      className="note-table-wrapper my-6 overflow-x-auto rounded-xl border border-edge bg-panel/40"
    >
      <table className="w-full min-w-[38rem] border-separate border-spacing-0 text-left text-sm">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th
      scope="col"
      className="whitespace-nowrap border-b border-edge bg-panel px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted"
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-edge/80 px-4 py-3 align-top leading-relaxed text-ink/85">
      {children}
    </td>
  ),
  img: ({ src, alt }) => (
    // Markdown notes may reference arbitrary external or local image URLs.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={typeof src === "string" ? src : undefined}
      alt={alt ?? ""}
      loading="lazy"
      className="my-6 max-w-full rounded-lg border border-edge"
    />
  ),
};

export function NoteBody({ content }: { content: string }) {
  return (
    <Markdown
      remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
      components={components}
    >
      {content}
    </Markdown>
  );
}
