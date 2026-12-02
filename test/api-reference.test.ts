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
})
