import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// StyleX types grid placement as strings: `gridColumn: 2` compiles but fails the typecheck where the
// style is used. Catch it at the source, with the file and line.
const files = (dir: string): Array<string> =>
	readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		if (name === "node_modules" || name === "generated") return []
		return statSync(path).isDirectory() ? files(path) : path.endsWith(".ts") ? [path] : []
	})

describe("StyleX grid values", () => {
	it("are strings", () => {
		const numeric = /\bgrid(?:Column|Row|Area)(?:Start|End)?:\s*-?\d/u
		const found = [...files("src"), ...files("www/src")].flatMap((file) =>
			readFileSync(file, "utf8").split("\n").flatMap((line, index) => (numeric.test(line) ? [`${file}:${index + 1}`] : [])),
		)
		expect(found).toEqual([])
	})
})
