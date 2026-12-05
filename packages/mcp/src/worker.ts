// The site's remote endpoint, https://uicontext.com/mcp: a Pages worker that answers MCP requests
// statelessly and hands every other path to the static site.
import { createMcpHandler } from "@modelcontextprotocol/server"
import { createServer } from "./server.ts"
import type { McpIndex } from "./types.ts"

export const mcpPath = "/mcp"

interface Env {
	readonly ASSETS: { readonly fetch: (request: Request) => Promise<Response> }
}

const cors = {
	"access-control-allow-origin": "*",
	"access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
	"access-control-allow-headers": "*",
	"access-control-expose-headers": "*",
}

const withCors = (response: Response) => {
	const headers = new Headers(response.headers)
	for (const [name, value] of Object.entries(cors)) headers.set(name, value)
	return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

export const makeWorker = (index: McpIndex) => {
	const handler = createMcpHandler(() => createServer(index))
	return {
		fetch: async (request: Request, env: Env): Promise<Response> => {
			const { pathname } = new URL(request.url)
			if (pathname !== mcpPath && pathname !== `${mcpPath}/`) return env.ASSETS.fetch(request)
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors })
			return withCors(await handler.fetch(request))
		},
	}
}
