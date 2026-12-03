import { existsSync, readFileSync, readdirSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { blocks } from "../scripts/blocks.ts"
import { manifests, starters } from "../scripts/starters.ts"

// Every folder under src/templates but the shared one is a template, and registers itself with a
// template.ts. Nothing else lists the templates, so a missing or wrong manifest hides one.
const root = "src/templates"
const folders = readdirSync(root, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && entry.name !== "shared")
	.map((entry) => entry.name)

describe("template manifests", () => {
	it.each(folders)("%s has a template.ts that names its own folder", async (dir) => {
		expect(existsSync(`${root}/${dir}/template.ts`), `${root}/${dir}/template.ts is missing`).toBe(true)
		const { template } = await import(`../src/templates/${dir}/template.ts`)
		expect(template?.dir, `template.ts in ${dir} names another folder`).toBe(dir)
		expect(template.slug).toMatch(/^[a-z][a-z0-9-]*$/u)
		expect(Number.isFinite(template.order)).toBe(true)
		expect(template.title.length).toBeGreaterThan(0)
		expect(template.description.length).toBeGreaterThan(0)
		expect(template.screens.length).toBeGreaterThan(0)
		expect(readFileSync(`${root}/${dir}/App.ts`, "utf8"), `App.ts in ${dir} exports no ${template.entry}`)
			.toMatch(new RegExp(`export const ${template.entry}\\b`, "u"))
		for (const file of [template.backend.file, template.backend.sample, "agent.ts", "main.ts", "routes.ts"]) {
			expect(existsSync(`${root}/${dir}/${file}`), `${dir}/${file} is missing`).toBe(true)
		}
	})

	it("finds every template, once, under a slug no block takes", () => {
		expect(manifests.map(({ dir }) => dir).sort()).toEqual([...folders].sort())
		for (const { dir, template } of manifests) expect(template.dir, `the manifest in ${dir} names another folder`).toBe(dir)
		const slugs = manifests.map(({ template }) => template.slug)
		expect(new Set(slugs).size, "two templates share a slug").toBe(slugs.length)
		expect(Object.keys(starters)).toEqual(slugs)
		for (const slug of slugs) expect(Object.hasOwn(blocks, slug), `${slug} is also a block`).toBe(false)
	})

	it("orders the templates by their order field", () => {
		const orders = manifests.map(({ template }) => template.order)
		expect(orders).toEqual([...orders].sort((a, b) => a - b))
	})
})
