import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildApi, renderApi, renderDocumented } from "../scripts/api-reference.ts"

describe("API reference", () => {
	it("is generated from the current source", () => {
		expect(readFileSync("www/src/generated/api.ts", "utf8"), "Run bun run api:generate").toBe(renderApi(buildApi()))
		expect(readFileSync("www/src/generated/documented.ts", "utf8"), "Run bun run api:generate").toBe(renderDocumented(buildApi()))
	})

	it("documents the props and events of the record views", () => {
		const api = buildApi()
		const board = api["board"]?.entries.find((entry) => entry.name === "Board")
		expect(board?.props.map((row) => row.name)).toContain("records")
		expect(board?.props.map((row) => row.name)).toContain("view")
		expect(board?.events.map((row) => row.name)).toContain("RequestedEdit")
		expect(board?.events.map((row) => row.name)).toContain("RequestedView")
		expect(api["board"]?.files).toContain("src/ui/uicontext/components/kit/Board.ts")
	})

	it("shows the values a type stands for, not how it's written", () => {
		const api = buildApi()
		const rows = (slug: string, name: string) => api[slug]?.entries.find((entry) => entry.name === name)?.props ?? []
		const type = (slug: string, name: string, prop: string) => rows(slug, name).find((row) => row.name === prop)?.type
		// `keyof typeof variants` and `Exclude<keyof typeof styles, "base">`
		expect(type("button", "Button", "variant")).toBe(`"default" | "outline" | "ghost" | "destructive"`)
		expect(type("button", "Button", "size")).not.toContain("base")
		// a Schema of literals imported from another file
		expect(type("button-family", "Button", "size")).toBe(`"sm" | "md" | "lg"`)
		// type parameters read as their constraint, and the message type as Message
		expect(type("layout", "AppFrame", "sidebar")).toBe("View.Children")
		expect(type("dialog", "Dialog", "onClose")).toBe("Message")
		expect(type("tabs", "Tabs", "onSelect")).toBe("(value: string) => Message")
		// an `…Options` interface a function takes isn't listed again on its own
		expect(api["form-controls"]?.entries.map((entry) => entry.name)).toEqual(["Input", "Select", "Textarea", "FormField"])
	}, 30_000)
})
