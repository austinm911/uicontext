import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { agentsHref, Code, CommandBlock, DocHeader, docNeighbors, Section } from "./Docs.ts"
import { siteUrl } from "./pages.ts"

// Use with coding agents: one line adds the MCP server, then the agent searches the pieces, reads
// each one's API and example, and installs it.

const remote = `${siteUrl}/mcp`

const clients: ReadonlyArray<readonly [name: string, file: string, config: string, lang: string]> = [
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
	["remote", "Remote server"],
	["tools", "What it answers"],
	["llms-txt", "llms.txt"],
] as const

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
			h.p.children("Claude Code:"),
			CommandBlock(h, "claude mcp add uicontext -- npx -y uicontext-mcp", "Copy the Claude Code command"),
			...clients.flatMap(([name, file, config, lang]) => [
				h.p.children(name, ", in ", h.code.children(file), ":"),
				Code(h, config, `the ${name} config`, lang),
			]),
			h.p.children("Any other client runs ", h.code.children("npx -y uicontext-mcp"), ". It answers from an index in the package, without the network."),
		]),
		Section(h, "remote", "Remote server", [
			h.p.children("Nothing to install: point the client at the URL."),
			CommandBlock(h, `claude mcp add --transport http uicontext ${remote}`, "Copy the remote server command"),
			Code(h, `{
  "mcpServers": {
    "uicontext": { "url": "${remote}" }
  }
}`, "the remote server config", "json"),
		]),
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
