import { Option, Schema } from "effect"
import { colorValues } from "../../../src/tokenValues.ts"
import { normalizeHex } from "./color.ts"

// What a person chooses in the theme editor: a few decisions, from which derive.ts writes every token.
// Numbers are whole percents or pixels, so a share code stays short and a slider never drifts.

export const Hex = Schema.String.check(Schema.isPattern(/^#[0-9a-f]{6}$/u))

export const GrayFamily = Schema.Literals(["neutral", "zinc", "slate", "stone", "sand", "olive", "mauve"])
export type GrayFamily = typeof GrayFamily.Type

/** A gray family: the hue its neutrals lean to, and how far. Zinc is the token set's own. */
export const grays: Readonly<Record<GrayFamily, { readonly label: string; readonly hue: number; readonly chroma: number }>> = {
	neutral: { label: "Neutral", hue: 0, chroma: 0 },
	zinc: { label: "Zinc", hue: 286, chroma: 0.006 },
	slate: { label: "Slate", hue: 257, chroma: 0.024 },
	stone: { label: "Stone", hue: 60, chroma: 0.01 },
	sand: { label: "Sand", hue: 78, chroma: 0.022 },
	olive: { label: "Olive", hue: 132, chroma: 0.016 },
	mauve: { label: "Mauve", hue: 312, chroma: 0.02 },
}

export const FontChoice = Schema.Literals(["inter", "system", "humanist", "geometric", "plex", "geist", "dmsans", "manrope", "serif"])
export type FontChoice = typeof FontChoice.Type

const mono = '"JetBrains Mono Variable", "JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, SFMono-Regular, Menlo, monospace'
const google = (family: string) =>
	`https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}:wght@400;500;600&display=swap`

/** Each font: its stack, the mono stack it pairs with, and the stylesheet an open font loads from. */
export const fonts: Readonly<Record<FontChoice, { readonly label: string; readonly group: "System" | "Open fonts"; readonly sans: string; readonly mono: string; readonly href: string | null }>> = {
	inter: { label: "Inter", group: "Open fonts", sans: '"Inter Variable", "Inter", "Inter Fallback", ui-sans-serif, system-ui, -apple-system, sans-serif', mono, href: null },
	system: { label: "System UI", group: "System", sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif', mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", href: null },
	humanist: { label: "Humanist", group: "System", sans: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif', mono, href: null },
	geometric: { label: "Geometric", group: "System", sans: 'Avenir, "Avenir Next LT Pro", Montserrat, Corbel, "URW Gothic", sans-serif', mono, href: null },
	serif: { label: "Serif", group: "System", sans: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, ui-serif, serif', mono, href: null },
	plex: { label: "IBM Plex Sans", group: "Open fonts", sans: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif', mono: '"IBM Plex Mono", ui-monospace, Menlo, monospace', href: `${google("IBM Plex Sans")}&family=IBM+Plex+Mono:wght@400;500` },
	geist: { label: "Geist", group: "Open fonts", sans: '"Geist", ui-sans-serif, system-ui, sans-serif', mono: '"Geist Mono", ui-monospace, Menlo, monospace', href: `${google("Geist")}&family=Geist+Mono:wght@400;500` },
	"dmsans": { label: "DM Sans", group: "Open fonts", sans: '"DM Sans", ui-sans-serif, system-ui, sans-serif', mono, href: google("DM Sans") },
	manrope: { label: "Manrope", group: "Open fonts", sans: '"Manrope", ui-sans-serif, system-ui, sans-serif', mono, href: google("Manrope") },
}

export const StatusKey = Schema.Literals(["danger", "warning", "caution", "info", "success"])
export type StatusKey = typeof StatusKey.Type
export const statusLabels: Readonly<Record<StatusKey, string>> = {
	danger: "Danger",
	warning: "Warning",
	caution: "Caution",
	info: "Info",
	success: "Success",
}

export const Mode = Schema.Literals(["light", "dark"])
export type Mode = typeof Mode.Type

export const ColorToken = Schema.Literals(Object.keys(colorValues) as unknown as readonly [keyof typeof colorValues, ...Array<keyof typeof colorValues>])
export type ColorToken = typeof ColorToken.Type

/** A color set by hand for one mode, over what the editor derives. */
export const Override = Schema.Struct({ token: ColorToken, mode: Mode, value: Hex })
export type Override = typeof Override.Type

export const ThemeSpec = Schema.Struct({
	gray: GrayFamily,
	/** the brand color, as light mode shows it */
	accent: Hex,
	/** dark mode's accent; derived from `accent` when null */
	accentDark: Schema.NullOr(Hex),
	/** each status color, from which a light and a dark value that read on their surfaces derive; null keeps the default */
	status: Schema.Struct({
		danger: Schema.NullOr(Hex),
		warning: Schema.NullOr(Hex),
		caution: Schema.NullOr(Hex),
		info: Schema.NullOr(Hex),
		success: Schema.NullOr(Hex),
	}),
	overrides: Schema.Array(Override),
	font: FontChoice,
	/** body text, in px */
	baseSize: Schema.Int.check(Schema.isBetween({ minimum: 12, maximum: 18 })),
	/** how far headings and small print sit from the body size; 100 is the token set's own */
	scale: Schema.Int.check(Schema.isBetween({ minimum: 70, maximum: 150 })),
	/** spacing, in percent of the default */
	density: Schema.Int.check(Schema.isBetween({ minimum: 70, maximum: 130 })),
	/** the medium radius, in px; the others follow */
	radius: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 24 })),
	/** shadow opacity, in percent of the default */
	shadow: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 200 })),
	/** how far lines sit from the surface, in percent of the default */
	border: Schema.Int.check(Schema.isBetween({ minimum: 40, maximum: 250 })),
})
export type ThemeSpec = typeof ThemeSpec.Type

const noStatus = { danger: null, warning: null, caution: null, info: null, success: null } as const

export const defaultSpec: ThemeSpec = {
	gray: "zinc",
	accent: "#18181b",
	accentDark: "#fafafa",
	status: noStatus,
	overrides: [],
	font: "inter",
	baseSize: 14,
	scale: 100,
	density: 100,
	radius: 8,
	shadow: 100,
	border: 100,
}

export const PresetId = Schema.Literals(["neutral", "cool", "warm", "forest", "violet", "contrast", "rounded", "sharp"])
export type PresetId = typeof PresetId.Type

export const presets: ReadonlyArray<{ readonly id: PresetId; readonly label: string; readonly spec: ThemeSpec }> = [
	{ id: "neutral", label: "Neutral", spec: defaultSpec },
	{ id: "cool", label: "Cool", spec: { ...defaultSpec, gray: "slate", accent: "#2557d6", accentDark: null, font: "system" } },
	{ id: "warm", label: "Warm", spec: { ...defaultSpec, gray: "sand", accent: "#b4492a", accentDark: null, font: "dmsans", radius: 10, baseSize: 15 } },
	{ id: "forest", label: "Forest", spec: { ...defaultSpec, gray: "olive", accent: "#2f6b3a", accentDark: null, font: "plex", radius: 6, status: { ...noStatus, success: "#1f7a4d" } } },
	{ id: "violet", label: "Violet", spec: { ...defaultSpec, gray: "mauve", accent: "#6e3ad6", accentDark: null, font: "geist", radius: 10, shadow: 130 } },
	{
		id: "contrast",
		label: "High contrast",
		spec: {
			...defaultSpec,
			gray: "neutral",
			accent: "#000000",
			accentDark: "#ffffff",
			font: "system",
			border: 220,
			shadow: 40,
			overrides: [
				{ token: "fg", mode: "light", value: "#000000" },
				{ token: "fg", mode: "dark", value: "#ffffff" },
				{ token: "muted", mode: "light", value: "#3a3a3a" },
				{ token: "muted", mode: "dark", value: "#d4d4d4" },
				{ token: "faint", mode: "light", value: "#4a4a4a" },
				{ token: "faint", mode: "dark", value: "#c4c4c4" },
			],
		},
	},
	{ id: "rounded", label: "Rounded", spec: { ...defaultSpec, accent: "#c8336f", accentDark: null, font: "manrope", radius: 16, density: 110, shadow: 120 } },
	{ id: "sharp", label: "Sharp", spec: { ...defaultSpec, gray: "neutral", accent: "#0b6e69", accentDark: null, font: "plex", radius: 0, density: 90, shadow: 0, border: 150 } },
]

const sameOverrides = (a: ReadonlyArray<Override>, b: ReadonlyArray<Override>) =>
	a.length === b.length && a.every((o) => b.some((p) => p.token === o.token && p.mode === o.mode && p.value === o.value))

export const sameSpec = (a: ThemeSpec, b: ThemeSpec) =>
	a.gray === b.gray && a.accent === b.accent && a.accentDark === b.accentDark && a.font === b.font &&
	a.baseSize === b.baseSize && a.scale === b.scale && a.density === b.density && a.radius === b.radius &&
	a.shadow === b.shadow && a.border === b.border &&
	StatusKey.literals.every((k) => a.status[k] === b.status[k]) && sameOverrides(a.overrides, b.overrides)

export const presetOf = (spec: ThemeSpec): PresetId | undefined => presets.find((p) => sameSpec(p.spec, spec))?.id

/** The spec with one mode's color for `token` set by hand, or cleared when `value` is null. */
export const withOverride = (spec: ThemeSpec, token: ColorToken, mode: Mode, value: string | null): ThemeSpec => ({
	...spec,
	overrides: [
		...spec.overrides.filter((o) => !(o.token === token && o.mode === mode)),
		...(value === null ? [] : [{ token, mode, value }]),
	],
})

// ---- the share code --------------------------------------------------------------------------------
//
// One line, safe in a URL: a version, then each field, dash-separated. Colors drop their "#". Status
// colors and hand-set colors are lists joined by "_", empty when there are none:
//
//   1-zinc-18181b-fafafa-inter-14-100-100-8-100-100--
//
// Overrides are `token.l|d.hex`. Unknown versions and broken codes decode to nothing.

const VERSION = "1"
const bare = (hex: string) => hex.slice(1)

export const encodeSpec = (spec: ThemeSpec): string =>
	[
		VERSION,
		spec.gray,
		bare(spec.accent),
		spec.accentDark === null ? "" : bare(spec.accentDark),
		spec.font,
		spec.baseSize,
		spec.scale,
		spec.density,
		spec.radius,
		spec.shadow,
		spec.border,
		StatusKey.literals.every((k) => spec.status[k] === null) ? "" : StatusKey.literals.map((k) => (spec.status[k] === null ? "" : bare(spec.status[k]!))).join("_"),
		spec.overrides.map((o) => `${o.token}.${o.mode === "light" ? "l" : "d"}.${bare(o.value)}`).join("_"),
	].join("-")

const decodeSpecUnknown = Schema.decodeUnknownOption(ThemeSpec)

export const decodeSpec = (code: string): Option.Option<ThemeSpec> => {
	const parts = code.trim().split("-")
	if (parts.length !== 13 || parts[0] !== VERSION) return Option.none()
	const [, gray, accent, accentDark, font, baseSize, scale, density, radius, shadow, border, status, overrides] = parts as unknown as ReadonlyArray<string>
	const hex = (s: string | undefined) => (s === undefined || s === "" ? null : normalizeHex(s))
	const statuses = status === "" ? [] : (status ?? "").split("_")
	if (statuses.length !== 0 && statuses.length !== StatusKey.literals.length) return Option.none()
	return decodeSpecUnknown({
		gray,
		accent: hex(accent),
		accentDark: hex(accentDark),
		status: Object.fromEntries(StatusKey.literals.map((k, i) => [k, hex(statuses[i])])),
		overrides: overrides === "" ? [] : (overrides ?? "").split("_").map((entry) => {
			const [token, mode, value] = entry.split(".")
			return { token, mode: mode === "l" ? "light" : mode === "d" ? "dark" : mode, value: hex(value) }
		}),
		font,
		baseSize: Number(baseSize),
		scale: Number(scale),
		density: Number(density),
		radius: Number(radius),
		shadow: Number(shadow),
		border: Number(border),
	})
}
