import { createResumeTextResponse } from "@/lib/resume";
import { site } from "@/lib/site";

export async function GET() {
  return createResumeTextResponse({
    contentType: "text/markdown; charset=utf-8",
    link: `<${site.resume.pdf}>; rel="alternate"; type="application/pdf"`,
    vary: "Accept",
  });
}
