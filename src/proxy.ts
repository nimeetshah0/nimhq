import { NextResponse, type NextRequest } from "next/server";
import { isAgentRequest } from "@/lib/agent";
import { site } from "@/lib/site";

const HTML_DISCOVERY_LINK = `<${site.resume.markdown}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`;
const NOTES_DISCOVERY_LINK = `</notes.md>; rel="alternate"; type="text/markdown", </notes/index.json>; rel="alternate"; type="application/json", </notes/rss.xml>; rel="alternate"; type="application/rss+xml"`;

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const isNotesIndex = pathname === "/notes";
  const isNotesChild = pathname.startsWith("/notes/");
  const noteSlug = isNotesChild ? pathname.slice("/notes/".length) : "";
  const isNoteSlug =
    isNotesChild &&
    noteSlug.length > 0 &&
    !noteSlug.includes("/") &&
    !noteSlug.includes(".");

  // Pass through /notes/index.json, /notes/rss.xml, /notes/<slug>.md untouched.
  if (isNotesChild && !isNoteSlug) {
    return NextResponse.next();
  }

  if (isAgentRequest(request.headers)) {
    if (isNotesIndex) {
      const response = NextResponse.rewrite(new URL("/notes.md", request.url));
      response.headers.set("Vary", "Accept");

      return response;
    }

    if (isNoteSlug) {
      const response = NextResponse.rewrite(
        new URL(`/api/notes/${noteSlug}`, request.url),
      );
      response.headers.set("Vary", "Accept");

      return response;
    }

    const response = NextResponse.rewrite(
      new URL(site.resume.markdown, request.url),
    );
    response.headers.set("Vary", "Accept");

    return response;
  }

  if (pathname === "/resume") {
    const response = NextResponse.redirect(
      new URL(site.resume.pdf, request.url),
      307,
    );
    response.headers.set("Vary", "Accept");

    return response;
  }

  const response = NextResponse.next();
  response.headers.append("Vary", "Accept");
  response.headers.set(
    "Link",
    isNotesIndex || isNoteSlug ? NOTES_DISCOVERY_LINK : HTML_DISCOVERY_LINK,
  );

  return response;
}

export const config = {
  matcher: ["/", "/resume", "/notes", "/notes/:slug"],
};
