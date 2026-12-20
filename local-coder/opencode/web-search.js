// web_search for OpenCode 2.x: search the web through the local SearXNG (`web-search up`).
// Queries go to SearXNG on this machine, which asks public search engines; no API key.
// Returns a short list so a small context isn't filled by one search. Asks before each search
// unless the `web_search` permission is allowed. No imports, so a symlink works.
const BASE = (process.env.LOCAL_SEARCH_URL || "http://127.0.0.1:8888").replace(/\/$/, "")

async function search(query, count, signal) {
  const url = `${BASE}/search?format=json&q=${encodeURIComponent(query)}`
  let data
  try {
    const limit = AbortSignal.timeout(20000)
    const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, limit]) : limit })
    if (!res.ok) return `web search failed: SearXNG answered HTTP ${res.status}`
    data = await res.json()
  } catch (err) {
    return `web search is not reachable at ${BASE} (${err.message}). Start it with: web-search up`
  }
  const results = (data.results || []).slice(0, count)
  if (!results.length) return `No results for "${query}". Try other words.`
  return results
    .map((r, i) => {
      const snippet = (r.content || "").replace(/\s+/g, " ").trim().slice(0, 300)
      const date = r.publishedDate ? ` (${r.publishedDate.slice(0, 10)})` : ""
      return `${i + 1}. ${r.title || "(no title)"}${date}\n   ${r.url}\n   ${snippet}`
    })
    .join("\n")
}

export default {
  id: "web-search",
  async setup(ctx) {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "web_search",
        options: { codemode: false },
        description:
          "Search the web (private, through the local SearXNG). Returns titles, URLs and short snippets. " +
          "Use it for documentation, error messages, library versions or recent facts; then read a page with webfetch.",
        input: {
          type: "object",
          properties: {
            query: { type: "string", description: "What to search for" },
            count: { type: "integer", minimum: 1, maximum: 10, description: "How many results (default 5)" },
          },
          required: ["query"],
          additionalProperties: false,
        },
        execute: async (input, context) => {
          await ctx.permission.assert({
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool", messageID: context.messageID, id: context.id },
            action: "web_search",
            resources: [input.query],
            save: ["*"],
          })
          return { content: await search(input.query, input.count ?? 5, context.signal) }
        },
      })
    })
  },
}
