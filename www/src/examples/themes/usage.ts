import * as stylex from "@stylexjs/stylex"
import { createAppTheme } from "../../../../src/AppTheme.ts"
import { choice, priority, status } from "../../../../src/tokens.stylex.ts"

// An app theme from its accent; text on the accent is picked for contrast.
export const theme = createAppTheme({
	accent: { light: "#0b6bcb", dark: "#5aa9ff" },
	scheme: "system",
})
export const contrastIssues = theme.issues // [] when the accent passes WCAG AA

// Status, priority and choice colors read at 4.5:1 on every surface.
export const styles = stylex.create({
	done: { color: status.done },
	urgent: { color: priority.urgent },
	pill: { backgroundColor: `color-mix(in srgb, ${choice.green} 14%, transparent)`, color: choice.green },
})
