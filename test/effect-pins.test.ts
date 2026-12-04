import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { pinFiles, readPins, rewritePins } from "../scripts/update-effect.ts"

// A partial bump leaves installs, docs and the consumer checks on different builds. Every pin agrees.

const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
	.split("\n")
	.filter((file) => file && file !== "bun.lock" && file !== "registry.json" && file !== "test/effect-pins.test.ts" && !file.startsWith("www/src/generated/"))
	.filter((file) => /\.(json|md|ts|ya?ml)$/u.test(file))

describe("Effect pins", () => {
	const pins = tracked.map((file) => ({ file, ...readPins(readFileSync(file, "utf8")) }))
	const pinned = pins.filter((entry) => entry.commits.length + entry.versions.length > 0)

	it("are all listed for the update script", () => {
		expect(pinned.map((entry) => entry.file).toSorted()).toEqual([...pinFiles].toSorted())
	})

	it("name one Effect UI commit and one effect version", () => {
		expect(new Set(pinned.flatMap((entry) => entry.commits)).size).toBe(1)
		expect(new Set(pinned.flatMap((entry) => entry.versions)).size).toBe(1)
		for (const entry of pinned) expect(entry.commits.length, entry.file).toBeGreaterThan(0)
	})

	it("rewrite in place and stay put when run again", () => {
		const text = `"@effect/ui": "https://pkg.pr.new/Effect-TS/ui/@effect/ui@1234567",\n"effect": "4.1.0"`
		const once = rewritePins(text, "abcdef0", "4.2.0")
		expect(readPins(once)).toEqual({ commits: ["abcdef0"], versions: ["4.2.0"] })
		expect(rewritePins(once, "abcdef0", "4.2.0")).toBe(once)
	})
})
