import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { allowList, currentAction, unknownEntries } from "../src/agent/AgentPage.ts"
import { naming } from "./naming.ts"

// Rejects a name the table in test/naming.ts replaced, anywhere in the kit, its templates, examples,
// docs and tests. Agent actions are checked in test/agent-names.test.ts, which loads every contract.

const root = join(import.meta.dirname, "..")
const dirs = ["src", "www/src", "examples", "test", "verification", "packages", "scripts"]
// the old names, kept as deprecated aliases, and the table itself
const exempt = new Set(["src/agent/AgentPage.ts", "test/naming.ts", "test/naming.test.ts"])

const files = (dir: string): ReadonlyArray<string> =>
	readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
		const path = `${dir}/${entry.name}`
		if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === "generated" ? [] : files(path)
		return /\.(ts|mjs)$/u.test(entry.name) && !exempt.has(path) ? [path] : []
	})

/** A line marked `@deprecated`, and the declaration under it, is an alias kept for one release. */
const deprecated = (lines: ReadonlyArray<string>, i: number) =>
	lines[i]!.includes("@deprecated") || (i > 0 && lines[i - 1]!.includes("@deprecated") && lines[i - 1]!.trimEnd().endsWith("*/"))

describe("naming", () => {
	it("uses one name for each concept", () => {
		const rows = naming.filter((row) => row.in === "source")
		const found: Array<string> = []
		for (const path of dirs.flatMap(files)) {
			const lines = readFileSync(join(root, path), "utf8").split("\n")
			lines.forEach((line, i) => {
				if (deprecated(lines, i)) return
				for (const row of rows) {
					const hit = row.not.find((re) => re.test(line))
					if (hit !== undefined) found.push(`${path}:${i + 1}: ${line.trim().slice(0, 80)} (write ${row.name})`)
				}
			})
		}
		expect(found).toEqual([])
	}, 60_000)

	it("still takes an agent action's old name, for one release", () => {
		expect(currentAction("ChoseModel")).toBe("PickedModel")
		expect(currentAction("ChangedQuery")).toBe("UpdatedQuery")
		expect(currentAction("SetFilter")).toBe("UpdatedFilter")
		expect(currentAction("Clicked")).toBe("Clicked")
		const contracts = new Map([["AgentEditor", ["PickedModel"]]])
		expect(unknownEntries({ actions: ["AgentEditor.ChoseModel"] }, contracts)).toEqual([{ entry: "AgentEditor.ChoseModel", suggestion: "AgentEditor.PickedModel" }])
		const old = allowList({ actions: ["AgentEditor.ChoseModel", "FilterBar.SetFilter"] })
		expect(old.actions.length).toBe(2)
	})
})
