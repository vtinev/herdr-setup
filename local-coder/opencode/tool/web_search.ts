// web_search: search the web through the local SearXNG (`web-search up`).
// Queries go to SearXNG on this machine, which asks public search engines;
// no API key, nothing sent to a paid search service. Returns a short list
// (title, URL, snippet) so a small context isn't filled by one search; read a
// page with webfetch afterwards. Asks before each search unless the
// permission `web_search` is set to allow. llm-exec turns it off.
import { tool } from "@opencode-ai/plugin"

const BASE = (process.env.LOCAL_SEARCH_URL || "http://127.0.0.1:8888").replace(/\/$/, "")

type Result = { title?: string; url?: string; content?: string; publishedDate?: string }

export default tool({
  description:
    "Search the web (private, through the local SearXNG). Returns titles, URLs and short snippets. " +
    "Use it for documentation, error messages, library versions or recent facts; then read a page with webfetch.",
  args: {
    query: tool.schema.string().describe("What to search for"),
    count: tool.schema.number().int().min(1).max(10).optional().describe("How many results (default 5)"),
  },
  async execute(args, context) {
    await context.ask({ permission: "web_search", patterns: [args.query], always: ["*"], metadata: { query: args.query } })
    const url = `${BASE}/search?format=json&q=${encodeURIComponent(args.query)}`
    let data: { results?: Result[] }
    try {
      const res = await fetch(url, { signal: AbortSignal.any([context.abort, AbortSignal.timeout(20000)]) })
      if (!res.ok) return `web search failed: SearXNG answered HTTP ${res.status}`
      data = await res.json()
    } catch (err) {
      return `web search is not reachable at ${BASE} (${(err as Error).message}). Start it with: web-search up`
    }
    const results = (data.results || []).slice(0, args.count ?? 5)
    if (!results.length) return `No results for "${args.query}". Try other words.`
    context.metadata({ title: `web_search: ${args.query}` })
    return results
      .map((r, i) => {
        const snippet = (r.content || "").replace(/\s+/g, " ").trim().slice(0, 300)
        const date = r.publishedDate ? ` (${r.publishedDate.slice(0, 10)})` : ""
        return `${i + 1}. ${r.title || "(no title)"}${date}\n   ${r.url}\n   ${snippet}`
      })
      .join("\n")
  },
})
