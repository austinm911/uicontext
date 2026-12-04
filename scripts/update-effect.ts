import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"

// Moves every Effect UI and effect pin in the repo to the latest Effect UI main commit with a
// published build and the latest effect release. Safe to run again: it rewrites to the same values.

/** Files that pin Effect UI or effect. registry.json is generated from package.json, so CI keeps it. */
export const pinFiles = [
	"package.json",
	"README.md",
	"www/src/Installation.ts",
	"verification/registry-consumer/common/package.json",
	"verification/registry-consumer/cases/app-bootstrap/package.json",
] as const

const build = "https://pkg.pr.new/Effect-TS/ui/@effect"
const commitPin = /(pkg\.pr\.new\/Effect-TS\/ui\/@effect\/ui(?:-kit)?@)([0-9a-f]{7,40})/gu
const versionPin = /("effect":\s*")(\d+\.\d+\.\d+[^"]*)(")/gu

export interface Pins {
	readonly commits: ReadonlyArray<string>
	readonly versions: ReadonlyArray<string>
}

/** The Effect UI commits and effect versions a file pins. */
export const readPins = (text: string): Pins => ({
	commits: [...text.matchAll(commitPin)].map((match) => match[2] ?? ""),
	versions: [...text.matchAll(versionPin)].map((match) => match[2] ?? ""),
})

/** The file with every pin moved to `commit` and `version`. */
export const rewritePins = (text: string, commit: string, version: string): string =>
	text.replace(commitPin, `$1${commit}`).replace(versionPin, `$1${version}$3`)

const published = async (commit: string): Promise<boolean> => {
	const responses = await Promise.all(
		["ui", "ui-kit"].map((name) => fetch(`${build}/${name}@${commit}`, { method: "HEAD" })),
	)
	return responses.every((response) => response.ok)
}

/** The newest Effect UI main commit whose packages are on pkg.pr.new. */
const latestCommit = async (): Promise<string> => {
	const output = execFileSync("gh", ["api", "repos/Effect-TS/ui/commits?sha=main&per_page=30", "-q", ".[].sha"], {
		encoding: "utf8",
	})
	for (const sha of output.split("\n").filter(Boolean)) {
		const commit = sha.slice(0, 7)
		if (await published(commit)) return commit
	}
	throw new Error("None of the last 30 Effect UI commits has a published build. Try again later.")
}

const latestEffect = async (): Promise<string> => {
	const response = await fetch("https://registry.npmjs.org/effect/latest")
	if (!response.ok) throw new Error(`npm answered ${response.status} for effect.`)
	const { version } = (await response.json()) as { version: string }
	return version
}

if (import.meta.main) {
	const [commit, version] = await Promise.all([latestCommit(), latestEffect()])
	for (const file of pinFiles) {
		const before = readFileSync(file, "utf8")
		const after = rewritePins(before, commit, version)
		if (after !== before) writeFileSync(file, after)
	}
	console.log(`Effect UI ${commit}, effect ${version}`)
}
