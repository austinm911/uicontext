import { readdirSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { catalog, renamed } from "../scripts/catalog.ts"
import { buildItems } from "../scripts/registry-items.ts"

const kebab = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "")

// names that differ from their title, and why
const allowed: Readonly<Record<string, string>> = {
	"date-time-picker": "the title reads better with “and”; the name follows date-picker",
}

describe("registry names", () => {
	// an old name installs its new item, under the new item's title
	const items = buildItems().filter((item) => !Object.hasOwn(renamed, item.name))

	it("installs each piece by its title", () => {
		const off = Object.values(catalog)
			.flatMap((entries) => Object.entries(entries))
			.filter(([slug, [title]]) => kebab(title) !== slug && !Object.hasOwn(allowed, slug))
			.map(([slug, [title]]) => `${slug} (${title})`)
		expect(off).toEqual([])
	})

	it("gives no two items one title", () => {
		const seen = new Map<string, string>()
		const twice = items.flatMap((item) => {
			const other = seen.get(item.title)
			seen.set(item.title, item.name)
			return other === undefined ? [] : [`${other} and ${item.name}: ${item.title}`]
		})
		expect(twice).toEqual([])
	})

	it("points every old name at an item", () => {
		const names = new Set(items.map((item) => item.name))
		expect(Object.entries(renamed).filter(([, to]) => !names.has(to))).toEqual([])
	})

	// people and agents copy these, so they show the name a piece has now
	it("uses current names in the README and examples", () => {
		const readme = [...readFileSync("README.md", "utf8").matchAll(/uicontext\.com\/r\/([a-z][a-z\d-]*)\.json/gu)].map((m) => `README.md: ${m[1]}`)
		const examples = readdirSync("www/src/examples", { recursive: true, encoding: "utf8" })
			.filter((file) => file.endsWith(".ts"))
			.flatMap((file) => [...readFileSync(`www/src/examples/${file}`, "utf8").matchAll(/uses: "([^"]*)"/gu)].flatMap((m) => (m[1] ?? "").split(" ").map((name) => `${file}: ${name}`)))
		expect([...readme, ...examples].filter((entry) => Object.hasOwn(renamed, entry.slice(entry.lastIndexOf(" ") + 1)))).toEqual([])
	})
})
