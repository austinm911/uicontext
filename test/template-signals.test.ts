import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// Quiet apps: what each template must not do, read from its source.
//
// - A phone gets no bar holding only the sidebar's button. A template with a sidebar names it
//   (SIDEBAR in routes.ts), passes it to the frame, and every page header draws the button.
// - Labels are text with a quiet fill, not outlined buttons.
// - A row keeps delete behind its "…" menu, not as a red button on every row.

const root = "src/templates"
const files = (dir: string): ReadonlyArray<string> =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith(".ts") ? [join(dir, entry.name)] : [])
const templates = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "shared").map((e) => e.name)

describe("template signals", () => {
	const framed = templates.filter((t) => /TemplateFrame\(h, \{/u.test(readFileSync(`${root}/${t}/App.ts`, "utf8")))

	it.each(framed)("%s draws the phone's sidebar button in its page headers", (t) => {
		const app = readFileSync(`${root}/${t}/App.ts`, "utf8")
		// a tab strip holds the button instead
		if (/^\s*tabs: /mu.test(app)) return
		expect(readFileSync(`${root}/${t}/routes.ts`, "utf8")).toMatch(/export const SIDEBAR = /u)
		expect(app).toMatch(/TemplateFrame\(h, \{[^]{0,400}?\bsidebarId: SIDEBAR\b/u)
		for (const file of files(`${root}/${t}`)) {
			const bare = readFileSync(file, "utf8").match(/PageBar\(h, \{(?! sidebarId)/gu) ?? []
			expect(bare, `${file}: a PageBar without sidebarId leaves a phone without the sidebar's button`).toHaveLength(0)
		}
	})

	it("label chips have no outline", () => {
		const chip = readFileSync("src/kit/Property.ts", "utf8").match(/\n\tchip: \{[^}]*\}/u)?.[0] ?? ""
		expect(chip).not.toMatch(/border(Width|Style|Color)/u)
	})

	it("no row carries a red delete button", () => {
		const offenders = templates.flatMap((t) => files(`${root}/${t}`)).filter((file) =>
			/\.map\([^\n]*\n(?:[^\n]*\n){0,8}?[^\n]*Button\(h, \{ size: "sm", emphasis: "ghost", tone: "danger" \}\)/u.test(readFileSync(file, "utf8")))
		expect(offenders).toEqual([])
	})
})
