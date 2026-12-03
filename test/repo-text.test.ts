import { execFileSync } from "node:child_process"
import { describe, expect, it } from "vitest"

// The repository ships product only. Rules for contributors live in the typecheck, lint and tests,
// where they are enforced, not in prose an agent or person may skip. README.md is the one page of
// prose: how to install, develop and deploy.
const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean)

describe("repository text", () => {
	it("keeps README.md as the only markdown page", () => {
		expect(tracked.filter((file) => /\.(md|mdx|mdc)$/i.test(file))).toEqual(["README.md"])
	})

	it("ships no agent instruction files", () => {
		const instructions = /(^|\/)(AGENTS|CLAUDE|GEMINI)(\.\w+)?$|(^|\/)\.(cursor|claude|windsurf)\/|(^|\/)\.cursorrules$|copilot-instructions/
		expect(tracked.filter((file) => instructions.test(file))).toEqual([])
	})
})
