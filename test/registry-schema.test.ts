import { readFileSync } from "node:fs"
import { registryItemSchema, registrySchema } from "shadcn/schema"
import { describe, expect, it } from "vitest"

// The registry is checked against the shadcn CLI's own schema: a malformed item fails here, not in someone's install.
const registry = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8")) as { items: Array<{ name: string }> }

describe("registry.json", () => {
	it("is a valid registry", () => {
		const result = registrySchema.safeParse(registry)
		expect(result.success, result.success ? "" : JSON.stringify(result.error.issues.slice(0, 5), null, 2)).toBe(true)
	})

	it("has only valid items", () => {
		const invalid = registry.items.flatMap((item) => {
			const result = registryItemSchema.safeParse(item)
			return result.success ? [] : [`${item.name}: ${JSON.stringify(result.error.issues.slice(0, 3))}`]
		})
		expect(invalid).toEqual([])
	})
})
