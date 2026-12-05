import type { Guide, GuideBlock, GuideSection } from "./guides.ts"

// Use with coding agents: one line adds the MCP server, then the agent searches the pieces, reads
// each one's API and example, and installs it. The page and its Markdown twin both print this.

/** Whether `uicontext-mcp` is on npm. Until it is, the docs offer only the remote server, so no command they show fails. */
export const mcpPackagePublished = false
export const mcpUrl = "https://uicontext.com/mcp"

const clientConfigs = (clients: ReadonlyArray<readonly [name: string, file: string, config: string, lang: string]>): ReadonlyArray<GuideBlock> =>
	clients.flatMap(([name, file, config, lang]) => [{ words: `${name}, in \`${file}\`:` }, { code: config, label: `the ${name} config`, lang }])

const remote = clientConfigs([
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
])

const local = clientConfigs([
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
])

const localSection: ReadonlyArray<GuideSection> = mcpPackagePublished
	? [{ id: "local", title: "Run it locally", blocks: [
		{ words: "The same server over stdio, answering from an index in the package without the network. Claude Code:" },
		{ command: "claude mcp add uicontext -- npx -y uicontext-mcp", label: "Copy the local Claude Code command" },
		...local,
	] }]
	: []

export const agents: Guide = {
	path: "/docs/agents",
	title: "Use with coding agents",
	description: "Add the MCP server, and your agent finds the right piece, reads its API and installs it.",
	trail: [{ href: "/docs", label: "Docs" }, { label: "Coding agents" }],
	sections: [
		{ id: "add", title: "Add the server", blocks: [
			{ words: "Nothing to install: point your agent at the server. Claude Code:" },
			{ command: `claude mcp add --transport http uicontext ${mcpUrl}`, label: "Copy the Claude Code command" },
			...remote,
			{ words: `Any other client that speaks MCP over HTTP takes the URL \`${mcpUrl}\`.` },
		] },
		...localSection,
		{ id: "tools", title: "What it answers", blocks: [
			{ terms: [
				["search_pieces", "Finds pieces from a plain description, such as “a list of chats grouped by date”."],
				["get_piece", "The install command, API, smallest example, what it builds on and the apps that use it."],
				["get_app", "An app template’s screens, files and pieces, and how to connect your backend."],
				["list_categories", "Every group in the catalog."],
				["get_setup", "The Installation steps for a new app, an existing one or a monorepo."],
			] },
		] },
		{ id: "llms-txt", title: "llms.txt", blocks: [
			{ words: "Agents that read the web can start at `https://uicontext.com/llms.txt`: every page of the docs, each with a line on what it covers. Every page also has a Markdown twin: add `.md` to its address." },
		] },
	],
}
