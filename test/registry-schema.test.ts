import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { registryItemSchema, registrySchema } from "shadcn/schema"
import { describe, expect, it } from "vitest"
import packageJson from "../package.json" with { type: "json" }

// The registry is read by the shadcn CLI pinned in package.json, so it's checked against that CLI's own
// schema: a malformed item fails here, not in someone's install.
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

describe("install commands", () => {
	// A new CLI release could change how it writes files, so the docs name the version the install
	// tests run. Upgrading it is a change to package.json, which this follows.
	const version = packageJson.devDependencies.shadcn
	const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter((file) => /\.(ts|md)$/u.test(file))

	it("pin the shadcn CLI the install tests use", () => {
		expect(version).toMatch(/^\d+\.\d+\.\d+$/u)
		const unpinned = tracked.filter((file) => file !== "test/registry-schema.test.ts" && /shadcn@(latest|canary|\^|~)/u.test(readFileSync(file, "utf8")))
		expect(unpinned).toEqual([])
	})

	it("name the same version everywhere", () => {
		const stale = tracked.flatMap((file) =>
			[...readFileSync(file, "utf8").matchAll(/shadcn@(\d+\.\d+\.\d+)/gu)].filter(([, v]) => v !== version).map(([match]) => `${file}: ${match}`))
		expect(stale).toEqual([])
	})
})
