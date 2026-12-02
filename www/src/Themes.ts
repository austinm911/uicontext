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
