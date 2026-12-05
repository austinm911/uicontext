import { describe, expect, it } from "vitest"
import { type Pair, semantic, themes } from "../tokens/source.ts"

// WCAG 2.2 AA for the token set: every text color reaches 4.5:1 on every surface it can sit on, in
// light and dark, in every theme; text on the accent too; the focus ring reaches 3:1.

const channel = (v: number) => {
	const s = v / 255
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => {
	const n = Number.parseInt(hex.slice(1), 16)
	return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
const ratio = (a: string, b: string) => {
	const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number]
	return (hi + 0.05) / (lo + 0.05)
}

const texts = [
	"fg",
	"muted",
	"faint",
	"accent",
	"danger",
	"warning",
	"caution",
	"info",
	"success",
	"done",
	"agent",
	"brand",
] as const
const surfaces = ["app", "panel", "raised", "overlay", "hover", "selected"] as const
const all = [["neutral", {}], ...Object.entries(themes).map(([name, t]) => [name, t.color] as const)] as const

describe("token contrast (WCAG AA)", () => {
	for (const [name, overrides] of all) {
		const color: ReadonlyMap<string, Pair> = new Map(Object.entries({ ...semantic.color, ...overrides }))
		for (const mode of ["light", "dark"] as const) {
			it(`${name}, ${mode}`, () => {
				const failures: Array<string> = []
				for (const t of texts) {
					for (const s of surfaces) {
						const r = ratio(color.get(t)![mode], color.get(s)![mode])
						if (r < 4.5) failures.push(`${t} on ${s}: ${r.toFixed(2)}`)
					}
				}
				const onAccent = ratio(color.get("accentFg")![mode], color.get("accent")![mode])
				if (onAccent < 4.5) failures.push(`accentFg on accent: ${onAccent.toFixed(2)}`)
				const onBrand = ratio(color.get("brandFg")![mode], color.get("brand")![mode])
				if (onBrand < 4.5) failures.push(`brandFg on brand: ${onBrand.toFixed(2)}`)
				for (const s of surfaces) {
					const r = ratio(color.get("focusRing")![mode], color.get(s)![mode])
					if (r < 3) failures.push(`focusRing on ${s}: ${r.toFixed(2)}`)
					const line = ratio(color.get("controlLine")![mode], color.get(s)![mode])
					if (line < 3) failures.push(`controlLine on ${s}: ${line.toFixed(2)}`)
				}
				expect(failures).toEqual([])
			})
		}
	}
})

// The status, priority and choice palettes color labels as well as glyphs, so each one reaches 4.5:1
// on every surface of every theme, in light and dark.
describe("status, priority and choice contrast (WCAG AA)", () => {
	const palettes = { status: semantic.status, priority: semantic.priority, choice: semantic.choice } as const
	for (const [name, overrides] of all) {
		const color: ReadonlyMap<string, Pair> = new Map(Object.entries({ ...semantic.color, ...overrides }))
		for (const mode of ["light", "dark"] as const) {
			it(`${name}, ${mode}`, () => {
				const failures: Array<string> = []
				for (const [group, palette] of Object.entries(palettes)) {
					for (const [key, value] of Object.entries(palette as Record<string, Pair>)) {
						for (const s of surfaces) {
							const r = ratio(value[mode], color.get(s)![mode])
							if (r < 4.5) failures.push(`${group}.${key} on ${s}: ${r.toFixed(2)}`)
						}
					}
				}
				expect(failures).toEqual([])
			})
		}
	}

	it("names a color for every select choice", async () => {
		const { OptionTone } = await import("../src/domain/Record.ts")
		expect(Object.keys(semantic.choice).toSorted()).toEqual([...OptionTone.literals].toSorted())
	})
})
