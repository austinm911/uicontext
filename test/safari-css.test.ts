import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// Safari 26 computes tan(atan2(a, b)) wrong when a and b are lengths: a 1374px container over 1200px
// gives -5.74, not 1.145. Used as a scale, that blew the landing's apps up six times. A ratio of two
// lengths is measured instead (a ResizeObserver). Zoom is the one exception: Safari drops the value,
// so the measured zoom takes over without a wrong first paint.
const files = execFileSync("git", ["ls-files", "src", "www/src", "registry"], { encoding: "utf8" })
	.split("\n")
	.filter((file) => /\.(ts|css)$/u.test(file))

describe("CSS that Safari computes", () => {
	it("never scales or sizes by a ratio of two lengths", () => {
		const found = files.flatMap((file) =>
			readFileSync(file, "utf8")
				.split("\n")
				.map((line, index) => ({ line, at: `${file}:${index + 1}` }))
				.filter(({ line }) => /tan\(\s*atan2\(/u.test(line) && !/\bzoom\b/u.test(line))
				.map(({ at }) => at),
		)
		expect(found).toEqual([])
	})
})
