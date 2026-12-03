import { chart, series } from "../../../src/charts/chart.stylex.ts"
import { choice, color, font, priority, radius, shadow, space, status } from "../../../src/tokens.stylex.ts"
import { type Pair, semantic } from "../../../tokens/source.ts"
import { contrast, fromOklch, reachContrast, textOn, toOklch } from "./color.ts"
import { type ColorToken, fonts, grays, type Mode, type StatusKey, StatusKey as StatusKeys, type ThemeSpec } from "./spec.ts"

// Every token value from a ThemeSpec: the neutrals bent toward a gray family, lines pushed from or
// pulled toward their surface, the accent and status colors made to read in both modes, then the
// type, spacing, radius and shadow scales. Pure, and cheap enough to run on every slider step.

type Mutable<T> = { -readonly [K in keyof T]: T[K] }
type Colors<G> = { [K in keyof G]: Pair }
type Values<G> = { [K in keyof G]: string }

export interface Tokens {
	readonly color: Colors<typeof semantic.color>
	readonly status: Colors<typeof semantic.status>
	readonly priority: Colors<typeof semantic.priority>
	readonly choice: Colors<typeof semantic.choice>
	readonly font: Values<typeof semantic.font>
	readonly space: Values<typeof semantic.space>
	readonly radius: Values<typeof semantic.radius>
	/** each layer as `x y blur [spread] rgb(r g b / a)`, the format tokens/source.ts takes */
	readonly shadow: Colors<typeof semantic.shadow>
	readonly chart: Colors<typeof chartDefaults>
	readonly series: { readonly color: Pair }
}

const p = (light: string, dark: string): Pair => ({ light, dark })

/** The chart palette as src/charts/chart.stylex.ts ships it: eight series slots and a five-step ramp. */
export const chartDefaults = {
	s1: p("#257de0", "#338ced"),
	s2: p("#f47230", "#e76624"),
	s3: p("#00b894", "#00a888"),
	s4: p("#f2a600", "#d28e05"),
	s5: p("#ee7fac", "#e24d8b"),
	s6: p("#008a17", "#0aac23"),
	s7: p("#6a4ce2", "#9887ef"),
	s8: p("#ec4647", "#eb6263"),
	q1: p("#b6d5f8", "#0f4a96"),
	q2: p("#84b9f3", "#1b64be"),
	q3: p("#519ced", "#257de0"),
	q4: p("#2370cd", "#519ced"),
	q5: p("#0e3d7e", "#9dc8f7"),
} as const

/** Hues to fall back on when the accent crowds out default slots: cyan, slate and brown. */
const spareSlots = [p("#0796b4", "#22b6d4"), p("#64748b", "#94a3b8"), p("#9c6b3c", "#b8865a")]

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

/**
 * The chart palette for a colored accent: the accent leads, the default slots follow minus any whose
 * hue sits too near it, each moved only as far as it takes to reach 3:1 on the page and on panels in
 * both modes, and the magnitude ramp takes the accent's hue. A gray accent keeps the default palette.
 */
const chartPalette = (accent: Pair, surfaces: (mode: Mode) => ReadonlyArray<string>): Colors<typeof chartDefaults> => {
	const brand = toOklch(accent.light)
	if (brand.c < 0.03) return chartDefaults
	const others = [chartDefaults.s2, chartDefaults.s3, chartDefaults.s4, chartDefaults.s5, chartDefaults.s6, chartDefaults.s7, chartDefaults.s8, chartDefaults.s1, ...spareSlots]
		.filter((slot) => hueGap(toOklch(slot.light).h, brand.h) >= 28)
		.slice(0, 7)
		.map((slot) => mapPair(slot, (hex, mode) => reachContrast(hex, surfaces(mode), 3) ?? hex))
	const ramp = (l: number) => fromOklch({ l, c: Math.min(brand.c, 0.16) * (1 - Math.abs(l - 0.6) * 0.8), h: brand.h })
	const light = [0.88, 0.78, 0.66, 0.54, 0.38] as const
	const dark = [0.36, 0.46, 0.58, 0.7, 0.84] as const
	const [s2, s3, s4, s5, s6, s7, s8] = others as unknown as [Pair, Pair, Pair, Pair, Pair, Pair, Pair]
	return {
		s1: accent, s2, s3, s4, s5, s6, s7, s8,
		q1: p(ramp(light[0]), ramp(dark[0])),
		q2: p(ramp(light[1]), ramp(dark[1])),
		q3: p(ramp(light[2]), ramp(dark[2])),
		q4: p(ramp(light[3]), ramp(dark[3])),
		q5: p(ramp(light[4]), ramp(dark[4])),
	}
}

const modes: ReadonlyArray<Mode> = ["light", "dark"]
const mapPair = (pair: Pair, f: (hex: string, mode: Mode) => string): Pair => ({ light: f(pair.light, "light"), dark: f(pair.dark, "dark") })

/** The default neutral, leaned toward a gray family; zinc is the token set's own, unchanged. */
const tint = (hex: string, family: ThemeSpec["gray"]) => {
	if (family === "zinc") return hex
	const { l } = toOklch(hex)
	const { hue, chroma } = grays[family]
	// white stays white and black stays black: the lean fades out at both ends
	const taper = Math.min(1, (1 - l) / 0.06, l / 0.06)
	// dark surfaces carry less of it, or a warm gray reads as brown
	return fromOklch({ l, c: chroma * Math.max(0, taper) * (0.45 + 0.55 * l), h: hue })
}

/** `line`'s lightness, moved from or toward `surface` by `k` (1 keeps it). */
const strengthen = (line: string, surface: string, k: number) => {
	const a = toOklch(line)
	const s = toOklch(surface)
	return fromOklch({ ...a, l: s.l + (a.l - s.l) * k })
}

const grayTokens = ["app", "panel", "raised", "overlay", "hover", "selected", "line", "lineStrong", "controlLine", "fg", "muted", "faint", "neutral", "focusRing"] as const

/** Dark mode's accent from light mode's: a gray inverts, a color lightens until it reads on dark surfaces. */
export const autoDarkAccent = (accent: string, surfaces: ReadonlyArray<string>) => {
	const o = toOklch(accent)
	if (o.c < 0.03) return fromOklch({ ...o, l: Math.min(0.985, Math.max(0.6, 1.2 - o.l)) })
	const start = fromOklch({ ...o, l: Math.max(o.l, 0.62) })
	return reachContrast(start, surfaces, 4.8) ?? start
}

/** Eleven steps of the accent's hue, from a tint to a shade. */
export const accentScale = (accent: string): ReadonlyArray<{ readonly step: number; readonly hex: string }> => {
	const o = toOklch(accent)
	const lightness = [0.97, 0.93, 0.87, 0.79, 0.7, 0.61, 0.52, 0.44, 0.37, 0.3, 0.22]
	return [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step, i) => {
		const l = lightness[i]!
		// the ends hold less color: a pastel and a near-black, not a neon and a mud
		const c = o.c * (1 - Math.abs(l - 0.6) * 0.7)
		return { step, hex: fromOklch({ l, c, h: o.h }) }
	})
}

const mirrors: Readonly<Record<StatusKey, ReadonlyArray<readonly ["status" | "priority" | "choice", string]>>> = {
	danger: [["status", "blocked"], ["priority", "urgent"], ["choice", "red"]],
	warning: [["status", "triage"], ["priority", "high"], ["choice", "orange"]],
	caution: [["status", "progress"], ["priority", "medium"], ["choice", "yellow"]],
	info: [["status", "review"], ["priority", "low"], ["choice", "blue"]],
	success: [["choice", "green"]],
}

const fontSizes = ["xs", "sm", "base", "lg", "xl", "xxl"] as const
const px = (n: number) => `${Math.round(n)}px`

const scaleShadow = (value: string, k: number) =>
	value.replace(/\/ ([\d.]+)\)/gu, (_, a: string) => `/ ${Math.round(Math.min(1, Number(a) * k) * 1000) / 1000})`)

export const deriveTokens = (spec: ThemeSpec): Tokens => {
	const c: Mutable<Colors<typeof semantic.color>> = { ...semantic.color }
	for (const key of grayTokens) c[key] = mapPair(semantic.color[key], (hex) => tint(hex, spec.gray))

	const k = spec.border / 100
	c.line = mapPair(c.line, (hex, mode) => strengthen(hex, c.panel[mode], k))
	c.lineStrong = mapPair(c.lineStrong, (hex, mode) => strengthen(hex, c.panel[mode], k))
	c.controlLine = mapPair(c.controlLine, (hex, mode) => strengthen(hex, c.panel[mode], 1 + (k - 1) * 0.6))

	const override = (token: ColorToken, mode: Mode) => spec.overrides.find((o) => o.token === token && o.mode === mode)?.value
	const surfaces = (mode: Mode) => [c.app[mode], c.panel[mode], c.raised[mode]]

	for (const key of StatusKeys.literals) {
		const base = spec.status[key]
		if (base === null) continue
		c[key] = { light: reachContrast(base, surfaces("light"), 4.6) ?? base, dark: reachContrast(base, surfaces("dark"), 4.6) ?? base }
	}

	const accent: Pair = {
		light: override("accent", "light") ?? spec.accent,
		dark: override("accent", "dark") ?? spec.accentDark ?? autoDarkAccent(spec.accent, surfaces("dark")),
	}
	c.accent = accent
	c.accentFg = mapPair(accent, (hex) => textOn(hex))
	// a gray accent rings focus in the neutral ring; a colored one in itself
	if (toOklch(spec.accent).c >= 0.03) c.focusRing = accent

	for (const o of spec.overrides) c[o.token] = { ...c[o.token], [o.mode]: o.value }

	const group = <G extends Record<string, Pair>>(defaults: G, name: "status" | "priority" | "choice") => {
		const out = { ...defaults } as Record<string, Pair>
		for (const [key, value] of Object.entries(defaults)) {
			if (value.light === semantic.color.neutral.light || value.light === semantic.color.faint.light || value.light === "#4b4b55") {
				out[key] = mapPair(value, (hex) => tint(hex, spec.gray))
			}
		}
		for (const key of StatusKeys.literals) {
			if (spec.status[key] === null) continue
			for (const [g, token] of mirrors[key]) if (g === name) out[token] = c[key]
		}
		return out as Colors<G>
	}

	const t = spec.scale / 100
	const sizes = Object.fromEntries(
		fontSizes.map((size) => [size, px(spec.baseSize * (Number.parseFloat(semantic.font[size]) / 14) ** t)]),
	) as Record<(typeof fontSizes)[number], string>

	const d = spec.density / 100
	const spaces = Object.fromEntries(
		Object.entries(semantic.space).map(([key, value]) => [key, key === "px" ? value : px(Math.max(1, Number.parseFloat(value) * d))]),
	) as Values<typeof semantic.space>

	const r = spec.radius
	const palette = chartPalette(c.accent, (mode) => [c.app[mode], c.panel[mode]])
	return {
		chart: palette,
		series: { color: palette.s1 },
		color: c,
		status: group(semantic.status, "status"),
		priority: group(semantic.priority, "priority"),
		choice: group(semantic.choice, "choice"),
		font: { sans: fonts[spec.font].sans, mono: fonts[spec.font].mono, ...sizes },
		space: spaces,
		radius: { sm: px(r * 0.75), md: px(r), lg: px(r * 1.5), xl: px(r * 2), full: semantic.radius.full },
		shadow: {
			sm: mapPair(semantic.shadow.sm, (v) => scaleShadow(v, spec.shadow / 100)),
			md: mapPair(semantic.shadow.md, (v) => scaleShadow(v, spec.shadow / 100)),
			lg: mapPair(semantic.shadow.lg, (v) => scaleShadow(v, spec.shadow / 100)),
		},
	}
}

// ---- CSS ---------------------------------------------------------------------------------------------

const lightDark = (pair: Pair) => `light-dark(${pair.light}, ${pair.dark})`

/** A paired shadow as one value: each layer's geometry, its color switching with the scheme. */
export const shadowCss = (pair: Pair) => {
	const split = (v: string) => v.split(/,\s*(?![^()]*\))/u).map((layer) => {
		const at = layer.indexOf("rgb(")
		return { geometry: layer.slice(0, at).trim(), rgb: layer.slice(at).trim() }
	})
	const dark = split(pair.dark)
	return split(pair.light).map((l, i) => `${l.geometry} light-dark(${l.rgb}, ${dark[i]?.rgb ?? l.rgb})`).join(", ")
}

/** Each group's values as CSS, in the form the StyleX variables take. */
export const cssValues = (tokens: Tokens): Readonly<Record<keyof Tokens, Readonly<Record<string, string>>>> => {
	const colors = (g: Record<string, Pair>) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, lightDark(v)]))
	return {
		color: colors(tokens.color),
		status: colors(tokens.status),
		priority: colors(tokens.priority),
		choice: colors(tokens.choice),
		font: tokens.font,
		space: tokens.space,
		radius: tokens.radius,
		shadow: Object.fromEntries(Object.entries(tokens.shadow).map(([k, v]) => [k, shadowCss(v)])),
		chart: colors(tokens.chart),
		series: colors(tokens.series),
	}
}

const variables = { color, status, priority, choice, font, space, radius, shadow, chart, series } as const

/** The custom property behind a StyleX variable: `var(--x1a2b)` is `--x1a2b`. */
const propertyOf = (variable: unknown) => (typeof variable === "string" ? /var\((--[^,)\s]+)/u.exec(variable)?.[1] : undefined)

/** Every token as a custom property and its value, to set on the element the theme applies to. */
export const customProperties = (tokens: Tokens): Readonly<Record<string, string>> => {
	const out: Record<string, string> = {}
	for (const [name, values] of Object.entries(cssValues(tokens))) {
		const group = variables[name as keyof typeof variables] as unknown as Readonly<Record<string, unknown>>
		for (const [key, value] of Object.entries(values)) {
			const property = propertyOf(group[key])
			if (property !== undefined) out[property] = value
		}
	}
	return out
}

// ---- contrast ----------------------------------------------------------------------------------------

export interface Check {
	readonly id: string
	readonly label: string
	readonly fg: ColorToken
	readonly bg: ColorToken
	/** 4.5 for text, 3 for a control's edge or the focus ring */
	readonly need: number
}

export const checks: ReadonlyArray<Check> = [
	{ id: "fg-app", label: "Text on the page", fg: "fg", bg: "app", need: 4.5 },
	{ id: "fg-raised", label: "Text on raised surfaces", fg: "fg", bg: "raised", need: 4.5 },
	{ id: "muted-panel", label: "Secondary text", fg: "muted", bg: "panel", need: 4.5 },
	{ id: "muted-raised", label: "Secondary text on raised surfaces", fg: "muted", bg: "raised", need: 4.5 },
	{ id: "faint-panel", label: "Hints and placeholders", fg: "faint", bg: "panel", need: 4.5 },
	{ id: "accentFg-accent", label: "Text on accent buttons", fg: "accentFg", bg: "accent", need: 4.5 },
	{ id: "accent-panel", label: "Links and accent text", fg: "accent", bg: "panel", need: 4.5 },
	{ id: "focusRing-panel", label: "Focus ring", fg: "focusRing", bg: "panel", need: 3 },
	{ id: "controlLine-panel", label: "Input borders", fg: "controlLine", bg: "panel", need: 3 },
	{ id: "danger-panel", label: "Danger text", fg: "danger", bg: "panel", need: 4.5 },
	{ id: "warning-panel", label: "Warning text", fg: "warning", bg: "panel", need: 4.5 },
	{ id: "caution-panel", label: "Caution text", fg: "caution", bg: "panel", need: 4.5 },
	{ id: "info-panel", label: "Info text", fg: "info", bg: "panel", need: 4.5 },
	{ id: "success-panel", label: "Success text", fg: "success", bg: "panel", need: 4.5 },
]

export interface Fix {
	readonly token: ColorToken
	readonly mode: Mode
	readonly value: string
	/** the ratio the pair reaches with the fix */
	readonly ratio: number
}

export interface CheckResult {
	readonly check: Check
	readonly mode: Mode
	readonly fg: string
	readonly bg: string
	readonly ratio: number
	readonly pass: boolean
	/** the smallest change that passes, or null when none does */
	readonly fix: Fix | null
}

/** The nearest color for `token` in `mode` that passes every check it's the foreground of. */
const fixFor = (tokens: Tokens, check: Check, mode: Mode): Fix | null => {
	const c = tokens.color
	if (check.fg === "accentFg") {
		// first try the other text color; failing that, move the accent away from its text
		const flipped = textOn(c.accent[mode]) === c.accentFg[mode] ? null : textOn(c.accent[mode])
		if (flipped !== null && contrast(flipped, c.accent[mode]) >= check.need) {
			return { token: "accentFg", mode, value: flipped, ratio: contrast(flipped, c.accent[mode]) }
		}
		const value = reachContrast(c.accent[mode], [c.accentFg[mode]], check.need + 0.1)
		return value === null ? null : { token: "accent", mode, value, ratio: contrast(value, c.accentFg[mode]) }
	}
	const related = checks.filter((other) => other.fg === check.fg)
	const backgrounds = related.map((other) => c[other.bg][mode])
	const need = Math.max(...related.map((other) => other.need)) + 0.1
	const value = reachContrast(c[check.fg][mode], backgrounds, need)
	return value === null ? null : { token: check.fg, mode, value, ratio: contrast(value, c[check.bg][mode]) }
}

export const contrastReport = (tokens: Tokens): ReadonlyArray<CheckResult> =>
	modes.flatMap((mode) =>
		checks.map((check) => {
			const fg = tokens.color[check.fg][mode]
			const bg = tokens.color[check.bg][mode]
			const ratio = contrast(fg, bg)
			const pass = ratio >= check.need
			return { check, mode, fg, bg, ratio, pass, fix: pass ? null : fixFor(tokens, check, mode) }
		}),
	)
