import { NextResponse, type NextRequest } from "next/server";
import { isAgentRequest } from "@/lib/agent";
import { site } from "@/lib/site";

const HTML_DISCOVERY_LINK = `<${site.resume.markdown}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`;

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  if (isAgentRequest(request.headers)) {
    const response = NextResponse.rewrite(
      new URL(site.resume.markdown, request.url),
    );
    response.headers.set("Vary", "Accept");

    return response;
  }

  if (request.nextUrl.pathname === "/resume") {
    const response = NextResponse.redirect(
      new URL(site.resume.pdf, request.url),
      307,
    );
    response.headers.set("Vary", "Accept");

    return response;
  }

  const response = NextResponse.next();
  response.headers.append("Vary", "Accept");
  response.headers.set("Link", HTML_DISCOVERY_LINK);

  return response;
}

export const config = {
  matcher: ["/", "/resume"],
};
