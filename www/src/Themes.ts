import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Schema } from "effect"
import type { Style } from "../../src/Sx.ts"
import * as themeStyles from "../../src/themes.stylex.ts"
import { defaultTheme, type ThemeName, themeNames, themeValues } from "../../src/themeValues.ts"

/** The registry's themes a preview can be shown in; the default follows the page's appearance. */
export const PreviewTheme = Schema.Literals(["default", ...themeNames])
export type PreviewTheme = typeof PreviewTheme.Type

export const previewThemes: Readonly<Record<PreviewTheme, ReadonlyArray<Style>>> = {
	default: [],
	midnight: themeStyles.midnight,
	ink: themeStyles.ink,
	slate: themeStyles.slate,
	paper: themeStyles.paper,
	parchment: themeStyles.parchment,
	carbon: themeStyles.carbon,
	glass: themeStyles.glass,
	sunburst: themeStyles.sunburst,
}

/** A theme's values: the default's, or one language's. */
export const valuesOf = (theme: PreviewTheme) => (theme === "default" ? defaultTheme : themeValues[theme as ThemeName])

export const themeLabels: Readonly<Record<PreviewTheme, string>> = Object.fromEntries(
	PreviewTheme.literals.map((theme) => [theme, `${valuesOf(theme).label} theme`]),
) as Record<PreviewTheme, string>

/** A round button per theme: its canvas and its accent, split on the diagonal. */
export const ThemeDots = <M>(h: Html.H<M>, current: PreviewTheme, choose: (theme: PreviewTheme) => M, hidden?: boolean) =>
	h.div.attrs({ class: "theme-dots", role: "group", "aria-label": "Preview theme", "data-copy-skip": "", hidden: hidden === true ? "" : undefined }).children(
		PreviewTheme.literals.map((option) => {
			const { surface } = valuesOf(option)
			return h.button.key(option).attrs({
				type: "button",
				class: "theme-dot",
				style: `--dot-canvas: light-dark(${surface.canvas.light}, ${surface.canvas.dark}); --dot-accent: light-dark(${surface.accent.light}, ${surface.accent.dark})`,
				"aria-pressed": `${option === current}`,
				"aria-label": themeLabels[option],
				title: themeLabels[option],
			}).on("click", choose(option))
		}),
	)

/** The reading direction a preview is shown in. */
export const PreviewDirection = Schema.Literals(["ltr", "rtl"])
export type PreviewDirection = typeof PreviewDirection.Type

/** LTR and RTL buttons, beside the theme dots. */
export const DirectionToggle = <M>(h: Html.H<M>, current: PreviewDirection, choose: (direction: PreviewDirection) => M, hidden?: boolean) =>
	h.div.attrs({ class: "direction-toggle", role: "group", "aria-label": "Direction", "data-copy-skip": "", hidden: hidden === true ? "" : undefined }).children(
		PreviewDirection.literals.map((option) =>
			h.button.key(option).attrs({
				type: "button",
				"aria-pressed": `${option === current}`,
				title: option === "ltr" ? "Left to right" : "Right to left",
			}).on("click", choose(option)).children(option.toUpperCase()),
		),
	)

const dataLabels = { sample: "Sample", worst: "Worst case", empty: "Empty", "no-repos": "No repository" } as const

/**
 * Which data a preview shows: its sample, the worst realistic case (long, short, missing, huge,
 * non-Latin, right-to-left), or nothing at all. Flip it to see a layout hold before real data arrives.
 */
export const DataToggle = <M, D extends keyof typeof dataLabels>(
	h: Html.H<M>,
	options: { readonly current: D; readonly options: ReadonlyArray<D>; readonly choose: (data: D) => M; readonly hidden?: boolean },
) =>
	h.div.attrs({ class: "direction-toggle data-toggle", role: "group", "aria-label": "Preview data", "data-copy-skip": "", hidden: options.hidden === true ? "" : undefined }).children(
		options.options.map((option) =>
			h.button.key(option).attrs({ type: "button", "aria-pressed": `${option === options.current}` })
				.on("click", options.choose(option)).children(dataLabels[option]),
		),
	)

/**
 * A preview's content in a reading direction: the kit's provider, so components that handle the arrow
 * keys follow it, and `dir` on the element the caller passes, so the layout does.
 */
export const Directed = <M>(h: Html.H<M>, direction: PreviewDirection, content: () => View.Content<M>) =>
	DirectionProvider(h, { props: { direction }, view: () => content() })
