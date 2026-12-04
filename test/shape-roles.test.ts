import { ESLint } from "eslint"
import { describe, expect, it } from "vitest"

// The lint rule that keeps components on the theme's shape, density and depth roles.

const eslint = new ESLint()
const errors = async (body: string) => {
	const code = `import * as stylex from "@stylexjs/stylex"\nimport { corner, density, elevation, radius, shadow } from "./tokens.stylex.ts"\nexport const styles = stylex.create({\n${body}\n})\n`
	const [result] = await eslint.lintText(code, { filePath: "src/ShapeProbe.ts" })
	return result!.messages.filter((m) => m.ruleId === "roles/shape").map((m) => m.message)
}

describe("roles/shape", () => {
	it("names the role in place of the generic scale", async () => {
		expect(await errors("\tcard: { borderRadius: radius.lg, boxShadow: shadow.sm },")).toEqual([
			expect.stringContaining("corner.card"),
			expect.stringContaining("elevation.card"),
		])
	})

	it("catches literal radii, control heights and drop shadows", async () => {
		const found = await errors([
			"\tbutton: { height: 28, borderRadius: 6 },",
			"\trow: { minHeight: { default: 40, \"@media (pointer: coarse)\": 44 } },",
			"\tpanel: { boxShadow: \"0 4px 12px rgb(0 0 0 / 0.1)\" },",
		].join("\n"))
		expect(found).toEqual([
			expect.stringContaining("calc(${density.control} - 4px)"),
			expect.stringContaining("corner role"),
			expect.stringContaining("calc(${density.row} + 4px)"),
			expect.stringContaining("elevation role"),
		])
	})

	it("passes the roles, rings, touch targets and a stated reason", async () => {
		expect(await errors([
			"\tbutton: { height: { default: density.control, \"@media (pointer: coarse)\": 40 }, borderRadius: corner.control, boxShadow: elevation.control },",
			"\tring: { boxShadow: \"0 0 0 2px red\", borderRadius: \"50%\" },",
			"\t// fixed shape: a chart's bar",
			"\tbar: { borderRadius: 2 },",
		].join("\n"))).toEqual([])
	})
})
