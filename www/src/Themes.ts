import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Schema } from "effect"
import { builderColor, trackerColor, workspaceColor, workspaceFont } from "../../src/themes.stylex.ts"

/** The registry's themes a preview can be shown in; the default follows the page's appearance. */
export const PreviewTheme = Schema.Literals(["default", "workspace", "tracker", "builder"])
export type PreviewTheme = typeof PreviewTheme.Type

export const previewThemes = {
	default: [],
	workspace: [workspaceColor, workspaceFont],
	tracker: [trackerColor],
	builder: [builderColor],
} as const

export const themeLabels: Readonly<Record<PreviewTheme, string>> = {
	default: "Default theme",
	workspace: "Workspace theme",
	tracker: "Tracker theme",
	builder: "Builder theme",
}

/** The reading direction a preview is shown in. */
export const PreviewDirection = Schema.Literals(["ltr", "rtl"])
export type PreviewDirection = typeof PreviewDirection.Type

/** LTR and RTL buttons, beside the theme dots. */
export const DirectionToggle = <M>(h: Html.H<M>, current: PreviewDirection, choose: (direction: PreviewDirection) => M, hidden?: boolean) =>
	h.div.attrs({ class: "direction-toggle", role: "group", "aria-label": "Direction", "data-copy-skip": "", hidden: hidden === true ? "" : undefined }).children(
		PreviewDirection.literals.map((option) =>
			h.button.key(option).attrs({
				type: "button",
				"aria-pressed": String(option === current),
				title: option === "ltr" ? "Left to right" : "Right to left",
			}).on("click", choose(option)).children(option.toUpperCase()),
		),
	)

/**
 * A preview's content in a reading direction: the kit's provider, so components that handle the arrow
 * keys follow it, and `dir` on the element the caller passes, so the layout does.
 */
export const Directed = <M>(h: Html.H<M>, direction: PreviewDirection, content: () => View.Content<M>) =>
	DirectionProvider(h, { props: { direction }, view: () => content() })
