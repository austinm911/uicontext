import { it } from "vitest"
import { diffLines, hunks } from "../src/kit/Diff.ts"

// temporary QA measurement; deleted before finishing
it("perf", () => {
	for (const n of [2000, 5000]) {
		const before = Array.from({ length: n }, (_, i) => `  const value${i} = compute(${i}, options)`).join("\n")
		const after = before.split("\n").map((l, i) => (i % 7 === 0 ? l.replace("options", "opts") : l)).join("\n")
		let t = performance.now()
		hunks(diffLines(before, after), 3)
		process.stderr.write("\n" + [n, "every 7th changed:", Math.round(performance.now() - t), "ms", Math.round(process.memoryUsage().rss / 1e6), "MB"].join(" "))
		t = performance.now()
		diffLines(before, before.split("\n").map((l) => l + " // x").join("\n"))
		process.stderr.write("\n" + [n, "every line changed:", Math.round(performance.now() - t), "ms", Math.round(process.memoryUsage().rss / 1e6), "MB"].join(" "))
		t = performance.now()
		diffLines(before, before.replace("value10 ", "value10b "))
		process.stderr.write("\n" + [n, "one line changed:", Math.round(performance.now() - t), "ms"].join(" "))
	}
}, 120000)
