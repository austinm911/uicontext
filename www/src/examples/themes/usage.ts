import { Command, UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ChangeScheme, createAppTheme, SchemeChoice } from "../../../../src/AppTheme.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { choice, priority, status } from "../../../../src/tokens.stylex.ts"

// An app theme from its accent; text on the accent is picked for contrast.
export const theme = createAppTheme({ accent: { light: "#0b6bcb", dark: "#5aa9ff" } })
export const contrastIssues = theme.issues // [] when the accent passes WCAG AA

// Status, priority and choice colors read at 4.5:1 on every surface.
export const styles = stylex.create({
	done: { color: status.done },
	urgent: { color: priority.urgent },
	pill: { backgroundColor: `color-mix(in srgb, ${choice.green} 14%, transparent)`, color: choice.green },
})

// Light, dark or the device's: index.html's head runs `schemeScript` before anything paints, so a
// reload shows the saved pick at once; `ChangeScheme` switches and saves it.
const Message = UiSchema.TaggedEnum({ PickedScheme: { scheme: SchemeChoice } })

// in update: PickedScheme: ($, { scheme }) => $.evolve({ scheme }).run(changeScheme(scheme))
export const changeScheme = (scheme: SchemeChoice) => ChangeScheme.make({ scheme }).pipe(Command.asNoop)

export const AppearancePicker = (h: Html.H<typeof Message.Type>, scheme: SchemeChoice) =>
	SegmentedControl(h, {
		label: "Appearance",
		value: scheme,
		options: [
			{ value: "light", label: "Light" },
			{ value: "dark", label: "Dark" },
			{ value: "system", label: "System" },
		],
		onPick: (value) => Message.PickedScheme({ scheme: value === "light" || value === "dark" ? value : "system" }),
	})
