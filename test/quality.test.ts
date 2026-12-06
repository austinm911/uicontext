import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { a11yPages } from "../scripts/check-pages.ts"
import { catalog } from "../scripts/catalog.ts"
import { allPaths, itemGuides, pageAt, twinPath } from "../www/src/pages.ts"
import { twinAt } from "../www/src/twins.ts"

// The quality strip and /quality claim what CI measured. These keep the claims tied to CI: the site
// that deploys is built from a full measurement, and the pages the strip says axe loaded are the ones
// the accessibility check loads.

const workflow = readFileSync(new URL("../.github/workflows/verify.yml", import.meta.url), "utf8")
const siteJob = workflow.slice(workflow.indexOf("\n  site:\n"), workflow.indexOf("\n  site-checks:\n"))
const stepIndex = (name: string) => siteJob.indexOf(`- name: ${name}\n`)

describe("Quality measurements", () => {
	it("are taken before the build that deploys, and the build requires them", () => {
		expect(stepIndex("Measure pieces")).toBeGreaterThan(-1)
		expect(stepIndex("Measure pieces")).toBeLessThan(stepIndex("Build"))
		const build = siteJob.slice(stepIndex("Build"), stepIndex("Save the website"))
		expect(build).toContain('QUALITY_REQUIRED: "1"')
		expect(siteJob.slice(stepIndex("Measure pieces"), stepIndex("Build"))).toMatch(/run: bun run quality\n/u)
	})

	it("cover every component page in the accessibility check", () => {
		const checked = new Set(a11yPages(allPaths))
		// an item whose docs are a guide has no page of its own
		for (const slug of Object.values(catalog).flatMap((entries) => Object.keys(entries)).filter((slug) => !Object.hasOwn(itemGuides, slug))) {
			expect(checked.has(`/docs/components/${slug}`), slug).toBe(true)
		}
	})

	it("have a page, and a Markdown twin", async () => {
		expect(allPaths).toContain("/quality")
		expect(pageAt("/quality").kind).toBe("doc")
		expect(twinPath("/quality")).toBe("/quality.md")
		expect(await twinAt("/quality.md")).toMatch(/^# Quality\n/u)
	})
})
