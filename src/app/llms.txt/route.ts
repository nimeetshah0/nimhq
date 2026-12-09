import { createResumeTextResponse } from "@/lib/resume";
import { site } from "@/lib/site";

export async function GET() {
  return createResumeTextResponse({
    contentType: "text/plain; charset=utf-8",
    link: `<${site.resume.markdown}>; rel="alternate"; type="text/markdown", <${site.resume.pdf}>; rel="alternate"; type="application/pdf"`,
  });
}
