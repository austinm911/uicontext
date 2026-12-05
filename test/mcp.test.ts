import { readFileSync } from "node:fs"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { describe, expect, it } from "vitest"
import { formatSetup, makeSearcher } from "../packages/mcp/src/query.ts"
import { makeWorker } from "../packages/mcp/src/worker.ts"
import { buildIndex } from "../scripts/mcp-index.ts"
import { catalog } from "../scripts/catalog.ts"
import { buildItems } from "../scripts/registry-items.ts"
import { displaySource } from "../www/src/exampleText.ts"
import { searchCases } from "./mcp-search-cases.ts"

const index = buildIndex()
const registry = { items: buildItems() }
const names = new Set(index.pieces.map((piece) => piece.name))

describe("the MCP index", () => {
	it("covers every registry item", () => {
		expect([...names].sort()).toEqual(registry.items.map((item) => item.name).sort())
	})

	it("gives every catalog component its example, taken from a file that exists", () => {
		for (const slug of Object.values(catalog).flatMap((group) => Object.keys(group))) {
			const piece = index.pieces.find((p) => p.name === slug)
			expect(piece?.example, slug).not.toBeNull()
		}
		for (const piece of index.pieces) {
			if (piece.example === null) continue
			expect(piece.example.code, piece.name).toBe(displaySource(readFileSync(piece.example.file, "utf8")))
			// the code names the piece's own files, where the install puts them
			expect(piece.example.code, piece.name).toMatch(/(?:from |import )"\.\/ui\/uicontext\//u)
			expect(piece.example.code, piece.name).not.toContain("../../../")
		}
	})

	it("points only at pieces and apps that exist", () => {
		const apps = new Set(index.apps.map((app) => app.slug))
		for (const piece of index.pieces) {
			for (const name of piece.uses) expect(names.has(name), `${piece.name} uses ${name}`).toBe(true)
			for (const app of piece.apps) expect(apps.has(app), `${piece.name} in ${app}`).toBe(true)
		}
		for (const category of index.categories) for (const name of category.pieces) expect(names.has(name), `${category.name}: ${name}`).toBe(true)
		expect(index.apps.filter((app) => app.flagship).map((app) => app.slug)).toContain("issue-tracker")
	})

	it("finds the right piece for what developers ask", () => {
		const searcher = makeSearcher(index)
		const misses = searchCases.flatMap(([query, expected]) => {
			const top = searcher.search(query, 3).map(({ piece }) => piece.name)
			return top.some((name) => expected.includes(name)) ? [] : [`${query} → ${top.join(", ")}`]
		})
		expect(misses).toEqual([])
		expect(searchCases.length).toBeGreaterThanOrEqual(20)
	})

	it("picks the setup guide's section from the framework", () => {
		expect(formatSetup(index, "monorepo")).toContain("Install into a monorepo")
		expect(formatSetup(index, "monorepo")).not.toContain("Start a new app")
		expect(formatSetup(index, "vite")).toContain("npm create vite@latest")
		expect(formatSetup(index)).toContain("Add to an existing app")
	})
})

describe("the MCP server", () => {
	// the site's endpoint, called the way a remote client calls it
	const connect = async () => {
		const worker = makeWorker(index)
		const assets = { fetch: () => Promise.resolve(new Response("site")) }
		const client = new Client({ name: "test", version: "1.0.0" })
		await client.connect(new StreamableHTTPClientTransport(new URL("https://uicontext.com/mcp"), {
			fetch: (input, init) => worker.fetch(new Request(input, init), { ASSETS: assets }),
		}))
		return client
	}
	const textOf = (result: { readonly content?: ReadonlyArray<{ readonly type: string; readonly text?: string }> }) =>
		(result.content ?? []).map((block) => block.text ?? "").join("\n")

	it("offers the five tools and answers each", async () => {
		const client = await connect()
		const { tools } = await client.listTools()
		expect(tools.map((tool) => tool.name).sort()).toEqual(["get_app", "get_piece", "get_setup", "list_categories", "search_pieces"])

		expect(textOf(await client.callTool({ name: "search_pieces", arguments: { query: "a list of chats grouped by date" } }))).toMatch(/1\. `conversation-list`/u)
		const piece = textOf(await client.callTool({ name: "get_piece", arguments: { name: "conversation-list" } }))
		expect(piece).toContain("npx shadcn@latest add https://uicontext.com/r/conversation-list.json")
		expect(piece).toContain("ConversationList(h, {")
		expect(piece).toContain("`ai-chat` (Chat)")
		expect(piece).toContain("RequestedRename")
		expect(piece).toContain("Use `agent-list` instead when the list is of agents, not chats.")
		const app = textOf(await client.callTool({ name: "get_app", arguments: { slug: "issue-tracker" } }))
		expect(app).toContain("npx shadcn@latest add https://uicontext.com/r/issue-tracker.json")
		expect(app).toContain("services/Issues.ts")
		expect(textOf(await client.callTool({ name: "list_categories", arguments: {} }))).toContain("## Chat")
		expect(textOf(await client.callTool({ name: "get_setup", arguments: { framework: "new" } }))).toContain("https://uicontext.com/r/app-setup.json")

		const missing = await client.callTool({ name: "get_piece", arguments: { name: "no-such-thing" } })
		expect(missing.isError).toBe(true)
		await client.close()
	})

	it("leaves every other path to the static site", async () => {
		const worker = makeWorker(index)
		const response = await worker.fetch(new Request("https://uicontext.com/docs"), { ASSETS: { fetch: () => Promise.resolve(new Response("site")) } })
		expect(await response.text()).toBe("site")
	})
})
