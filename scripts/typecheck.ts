import { execFileSync, spawnSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

// tsc keeps its incremental cache here (tsconfig.json `tsBuildInfoFile`): an unchanged
// re-run takes about 2s and a one-file edit about 15s, against 45s from scratch.
const cache = "node_modules/.cache/tsc/tsconfig.tsbuildinfo"

// A fresh git worktree starts with no cache, so it borrows the main checkout's: tsc then
// re-checks only the files that differ instead of starting cold.
const seed = () => {
	if (existsSync(cache)) return
	try {
		const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim()
		const main = join(dirname(common), cache)
		if (main === resolve(cache) || !existsSync(main)) return
		mkdirSync(dirname(cache), { recursive: true })
		copyFileSync(main, cache)
	} catch {
		// no git or no main cache: a cold run is still correct
	}
}

seed()
// One thread keeps the peak near 6 GB, within CI runners (#158).
const { status } = spawnSync("node_modules/.bin/tsc", ["--noEmit", "--singleThreaded", ...process.argv.slice(2)], { stdio: "inherit" })
process.exit(status ?? 1)
