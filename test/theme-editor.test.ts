import { transformSync } from "@babel/core"
import stylexPlugin from "@stylexjs/babel-plugin"
import { Option } from "effect"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { color } from "../src/tokens.stylex.ts"
import { contrast, toOklch } from "../www/src/theme-editor/color.ts"
import { chartDefaults, contrastReport, customProperties, deriveTokens } from "../www/src/theme-editor/derive.ts"
import { changedGroups, registryItem, sourceEntry, styleXFile } from "../www/src/theme-editor/exports.ts"
import { decodeSpec, defaultSpec, encodeSpec, presets, type ThemeSpec, withOverride } from "../www/src/theme-editor/spec.ts"

const property = (variable: string) => /var\((--[^,)\s]+)/u.exec(variable)?.[1] ?? variable

/** Compiles a theme file as an app's build would, beside the installed tokens. */
const compile = (source: string) =>
	transformSync(source, {
		filename: join(import.meta.dirname, "../src/theme.stylex.ts"),
		babelrc: false,
		configFile: false,
		parserOpts: { plugins: ["typescript"] },
		plugins: [[stylexPlugin, { dev: false, unstable_moduleResolution: { type: "commonJS", rootDir: join(import.meta.dirname, "..") } }]],
	})

describe("theme editor", () => {
	it("derives the token set itself from the default choices", () => {
		const tokens = deriveTokens(defaultSpec)
		expect(changedGroups(tokens)).toEqual([])
		expect(customProperties(tokens)[property(color.accent)]).toBe("light-dark(#18181b, #fafafa)")
	})

	it("round-trips every preset through its share code", () => {
		for (const { spec } of presets) expect(Option.getOrThrow(decodeSpec(encodeSpec(spec)))).toEqual(spec)
	})

	it("refuses broken and unknown share codes", () => {
		const code = encodeSpec(defaultSpec)
		expect(Option.isNone(decodeSpec(""))).toBe(true)
		expect(Option.isNone(decodeSpec(code.replace(/^1-/u, "9-")))).toBe(true)
		expect(Option.isNone(decodeSpec(code.replace("-14-", "-99-")))).toBe(true)
		expect(Option.isNone(decodeSpec(code.replace("18181b", "zz")))).toBe(true)
		expect(Option.isNone(decodeSpec(`${code}-extra`))).toBe(true)
	})

	it("ships presets that pass every contrast check in both modes", () => {
		for (const { id, spec } of presets) {
			const failing = contrastReport(deriveTokens(spec)).filter((r) => !r.pass).map((r) => `${id}: ${r.check.label} (${r.mode}) ${r.ratio.toFixed(2)}`)
			expect(failing).toEqual([])
		}
	})

	it("flags a pale accent and fixes it with the nearest color that passes", () => {
		const spec: ThemeSpec = { ...defaultSpec, accent: "#facc15", accentDark: null }
		const report = contrastReport(deriveTokens(spec))
		const link = report.find((r) => r.check.id === "accent-panel" && r.mode === "light")!
		expect(link.pass).toBe(false)
		expect(link.fix).not.toBeNull()
		const fixed = withOverride(spec, link.fix!.token, link.fix!.mode, link.fix!.value)
		const after = contrastReport(deriveTokens(fixed)).find((r) => r.check.id === "accent-panel" && r.mode === "light")!
		expect(after.pass).toBe(true)
		expect(after.ratio).toBeLessThan(5.5)
	})

	it("keeps the brand's hue when it lightens the accent for dark mode", () => {
		const tokens = deriveTokens({ ...defaultSpec, accent: "#2557d6", accentDark: null })
		expect(tokens.color.accent.light).toBe("#2557d6")
		expect(contrast(tokens.color.accent.dark, tokens.color.panel.dark)).toBeGreaterThanOrEqual(4.5)
	})

	it("writes theme files the StyleX compiler accepts, with only the groups that change", () => {
		for (const { spec } of presets) {
			const file = styleXFile(spec, deriveTokens(spec), "https://uicontext.com/themes")
			expect(() => compile(file)).not.toThrow()
		}
		// the compiler does check: a value it can't read statically fails
		expect(() => compile(`import * as stylex from "@stylexjs/stylex"\nimport { color } from "./tokens.stylex.ts"\nconst x = globalThis.v\nexport const t = stylex.createTheme(color, { accent: x })\n`)).toThrow()
		const sharp = styleXFile(presets.find((p) => p.id === "sharp")!.spec, deriveTokens(presets.find((p) => p.id === "sharp")!.spec), "")
		expect(sharp).toContain("export const themeRadius = stylex.createTheme(radius, {")
		expect(sharp).toContain('\tmd: "0px",')
		expect(sharp).toContain("export const theme = [themeColor, ")
		const neutral = styleXFile(defaultSpec, deriveTokens(defaultSpec), "")
		expect(neutral).toContain("export const theme = [] as const")
	})

	it("mirrors the chart palette chart.stylex.ts ships", () => {
		const source = readFileSync(join(import.meta.dirname, "../src/charts/chart.stylex.ts"), "utf8")
		for (const [key, { light, dark }] of Object.entries(chartDefaults)) expect(source).toContain(`${key}: "light-dark(${light}, ${dark})"`)
	})

	it("leads the charts with the accent, and keeps the other series apart and visible in both modes", () => {
		expect(deriveTokens(defaultSpec).chart).toEqual(chartDefaults)
		for (const id of ["warm", "violet", "cool", "forest", "rounded", "sharp"]) {
			const tokens = deriveTokens(presets.find((p) => p.id === id)!.spec)
			const slots = (["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const).map((k) => tokens.chart[k])
			expect(slots[0]).toEqual(tokens.color.accent)
			expect(tokens.series.color).toEqual(tokens.color.accent)
			for (const mode of ["light", "dark"] as const) {
				for (const slot of slots) {
					for (const surface of [tokens.color.app[mode], tokens.color.panel[mode]]) expect(contrast(slot[mode], surface)).toBeGreaterThanOrEqual(3)
				}
			}
			// no later series shares the accent's hue
			const hue = toOklch(tokens.color.accent.light).h
			for (const slot of slots.slice(1)) {
				const gap = Math.abs(toOklch(slot.light).h - hue)
				expect(Math.min(gap, 360 - gap)).toBeGreaterThanOrEqual(20)
			}
		}
	})

	it("writes a token source entry and a registry item that carries the file", () => {
		const spec = presets.find((p) => p.id === "warm")!.spec
		const tokens = deriveTokens(spec)
		expect(sourceEntry(tokens)).toMatch(/accent: pair\("#b4492a", "#[0-9a-f]{6}"\)/u)
		const item = JSON.parse(registryItem("// file")) as { files: ReadonlyArray<{ target: string; content: string }> }
		expect(item.files[0]).toMatchObject({ target: "~/src/ui/uicontext/components/theme.stylex.ts", content: "// file" })
	})
})
