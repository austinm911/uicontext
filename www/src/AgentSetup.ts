import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { agentsHref, Code, CommandBlock, DocHeader, docNeighbors, Section } from "./Docs.ts"
import { siteUrl } from "./pages.ts"
import { mcpPackagePublished, mcpUrl } from "./setupGuide.ts"

// Use with coding agents: one line adds the MCP server, then the agent searches the pieces, reads
// each one's API and example, and installs it. The remote server comes first; the npm command shows
// only once the package is published.

type Client = readonly [name: string, file: string, config: string, lang: string]

const remoteClients: ReadonlyArray<Client> = [
	["Cursor", ".cursor/mcp.json", `{
  "mcpServers": {
    "uicontext": { "url": "${mcpUrl}" }
  }
}`, "json"],
	["VS Code", ".vscode/mcp.json", `{
  "servers": {
    "uicontext": { "type": "http", "url": "${mcpUrl}" }
  }
}`, "json"],
	["Codex", "~/.codex/config.toml", `[mcp_servers.uicontext]
url = "${mcpUrl}"`, "text"],
]

const localClients: ReadonlyArray<Client> = [
	["Cursor", ".cursor/mcp.json", `{
  "mcpServers": {
    "uicontext": { "command": "npx", "args": ["-y", "uicontext-mcp"] }
  }
}`, "json"],
	["VS Code", ".vscode/mcp.json", `{
  "servers": {
    "uicontext": { "type": "stdio", "command": "npx", "args": ["-y", "uicontext-mcp"] }
  }
}`, "json"],
	["Codex", "~/.codex/config.toml", `[mcp_servers.uicontext]
command = "npx"
args = ["-y", "uicontext-mcp"]`, "text"],
]

const tools: ReadonlyArray<readonly [name: string, does: string]> = [
	["search_pieces", "Finds pieces from a plain description, such as “a list of chats grouped by date”."],
	["get_piece", "The install command, API, smallest example, what it builds on and the apps that use it."],
	["get_app", "An app template’s screens, files and pieces, and how to connect your backend."],
	["list_categories", "Every group in the catalog."],
	["get_setup", "The Installation steps for a new app, an existing one or a monorepo."],
]

export const agentSetupLinks = [
	["add", "Add the server"],
	...(mcpPackagePublished ? [["local", "Run it locally"] as const] : []),
	["tools", "What it answers"],
	["llms-txt", "llms.txt"],
] as const

const ClientConfigs = <M>(h: Html.H<M>, clients: ReadonlyArray<Client>): ReadonlyArray<View.Content<M>> =>
	clients.flatMap(([name, file, config, lang]) => [
		h.p.children(name, ", in ", h.code.children(file), ":"),
		Code(h, config, `the ${name} config`, lang),
	])

export function AgentSetup<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = docNeighbors(agentsHref)
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, {
			trail: [{ href: "/docs", label: "Docs" }, { label: "Coding agents" }],
			title: "Use with coding agents",
			description: "Add the MCP server, and your agent finds the right piece, reads its API and installs it.",
			previous,
			next,
		}),
		Section(h, "add", "Add the server", [
			h.p.children("Nothing to install: point your agent at the server. Claude Code:"),
			CommandBlock(h, `claude mcp add --transport http uicontext ${mcpUrl}`, "Copy the Claude Code command"),
			...ClientConfigs(h, remoteClients),
			h.p.children("Any other client that speaks MCP over HTTP takes the URL ", h.code.children(mcpUrl), "."),
		]),
		mcpPackagePublished ? Section(h, "local", "Run it locally", [
			h.p.children("The same server over stdio, answering from an index in the package without the network. Claude Code:"),
			CommandBlock(h, "claude mcp add uicontext -- npx -y uicontext-mcp", "Copy the local Claude Code command"),
			...ClientConfigs(h, localClients),
		]) : null,
		Section(h, "tools", "What it answers", [
			h.dl.attr("class", "interface-links").children(tools.map(([name, does]) => h.div.key(name).children(
				h.dt.children(h.code.children(name)),
				h.dd.children(does),
			))),
		]),
		Section(h, "llms-txt", "llms.txt", [
			h.p.children(
				"Agents that read the web can start at ",
				h.a.attr("href", "/llms.txt").children(`${siteUrl}/llms.txt`),
				": every page of the docs, each with a line on what it covers.",
			),
		]),
	)
}
