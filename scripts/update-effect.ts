import { readFileSync, writeFileSync } from "node:fs"

// Moves every effect pin in the repo to the latest effect release, which includes Effect UI.
// Safe to run again: it rewrites to the same values.

/** Files that pin effect. registry.json is generated from package.json, so CI keeps it. */
export const pinFiles = [
	"package.json",
	"README.md",
	"www/src/guides.ts",
	"verification/registry-consumer/common/package.json",
	"verification/registry-consumer/cases/app-bootstrap/package.json",
	"verification/registry-consumer/cases/tailwind/package.json",
] as const

const versionPin = /("effect":\s*")(\d+\.\d+\.\d+[^"]*)(")/gu

/** The effect versions a file pins. */
export const readPins = (text: string): ReadonlyArray<string> => [...text.matchAll(versionPin)].map((match) => match[2] ?? "")

/** The file with every pin moved to `version`. */
export const rewritePins = (text: string, version: string): string => text.replace(versionPin, `$1${version}$3`)

const latestEffect = async (): Promise<string> => {
	const response = await fetch("https://registry.npmjs.org/effect/latest")
	if (!response.ok) throw new Error(`npm answered ${response.status} for effect.`)
	const { version } = (await response.json()) as { version: string }
	return version
}

if (import.meta.main) {
	const version = await latestEffect()
	for (const file of pinFiles) {
		const before = readFileSync(file, "utf8")
		const after = rewritePins(before, version)
		if (after !== before) writeFileSync(file, after)
	}
	console.log(`effect ${version}`)
}
