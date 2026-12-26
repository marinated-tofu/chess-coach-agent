// WebMCP: tools this page offers to AI agents in the browser (document.modelContext, Chrome 150+ with the WebMCP
// flag or an origin trial token). Browsers without it skip all of this. Every tool here only reads.
// Spec: https://webmachinelearning.github.io/webmcp/

export type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, object>; required?: string[] };
  annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<string>;
};

type ModelContext = { registerTool(tool: WebMcpTool, options: { signal: AbortSignal }): Promise<unknown> };

// Registers the tools and returns the function that takes them away again (for an effect's cleanup).
export function registerTools(tools: WebMcpTool[]): () => void {
  const context = (document as Document & { modelContext?: ModelContext }).modelContext;
  if (!context) return () => {};
  const abort = new AbortController();
  for (const tool of tools) {
    context.registerTool(tool, { signal: abort.signal }).catch((error: unknown) => {
      if (!abort.signal.aborted) console.warn(`WebMCP: ${tool.name} was not registered`, error);
    });
  }
  return () => abort.abort();
}

// The browser doesn't check input against the schema, so tools read their arguments through these.
export const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
export const matches = (query: string, ...fields: string[]) => {
  const all = fields.join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => all.includes(word));
};
