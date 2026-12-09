const AI_AGENT_USER_AGENT_PATTERN =
  /\b(?:ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|ClaudeCode|Claude-Code|anthropic-ai|ChatGPT-User|OAI-SearchBot|OpenAI-SearchBot|GPTBot|codex_cli_rs|PerplexityBot|Perplexity-User|MistralAI-User|Meta-ExternalAgent|Meta-ExternalFetcher|Google-Extended|Gemini-Deep-Research|GoogleAgent-Mariner|Google-CloudVertexBot|Applebot-Extended|DuckAssistBot|cohere-ai|cohere-training-data-crawler|YouBot|PhindBot|ExaBot|TavilyBot|FirecrawlAgent|JinaAI|Jina-Reader|Diffbot|Crawl4AI|AI2Bot|OpenCode|Antigravity)\b/i;

function parseQuality(params: string[]): number {
  for (const param of params) {
    const [rawKey, rawValue] = param.split("=");
    if (rawKey?.trim().toLowerCase() === "q") {
      const q = Number(rawValue?.trim());
      if (!Number.isFinite(q) || q < 0 || q > 1) {
        return 0;
      }

      return q;
    }
  }

  return 1;
}

/**
 * Returns true when the HTTP `Accept` header explicitly asks for Markdown
 * (`text/markdown` or `text/x-markdown`) with a quality factor >= HTML.
 */
export function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) {
    return false;
  }

  let markdownQ = -1;
  let htmlQ = -1;

  for (const rawRange of acceptHeader.split(",")) {
    const [rawType, ...params] = rawRange.trim().split(";");
    const mediaType = rawType?.trim().toLowerCase();
    if (!mediaType) {
      continue;
    }

    const q = parseQuality(params);
    if (mediaType === "text/markdown" || mediaType === "text/x-markdown") {
      markdownQ = Math.max(markdownQ, q);
    } else if (
      mediaType === "text/html" ||
      mediaType === "application/xhtml+xml"
    ) {
      htmlQ = Math.max(htmlQ, q);
    }
  }

  return markdownQ > 0 && markdownQ >= htmlQ;
}

/**
 * Matches known AI agent and LLM fetcher User-Agents while leaving standard
 * browsers, SEO crawlers, and social preview bots on the HTML response.
 */
export function isAiAgentUserAgent(userAgent: string | null): boolean {
  if (!userAgent) {
    return false;
  }

  return AI_AGENT_USER_AGENT_PATTERN.test(userAgent);
}

/** Determines whether an incoming request should receive the Markdown resume. */
export function isAgentRequest(headers: Pick<Headers, "get">): boolean {
  return (
    prefersMarkdown(headers.get("accept")) ||
    isAiAgentUserAgent(headers.get("user-agent"))
  );
}
