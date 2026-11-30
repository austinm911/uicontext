import * as stylex from "@stylexjs/stylex"
import { color } from "./tokens.stylex.ts"

// Component tokens for buttons: the tone's color, the text on it, and its text color on a light fill.
// Each tone is a theme of this group (see Button.ts).
export const buttonTone = stylex.defineVars({
	tone: color.fg,
	onTone: color.panel,
	toneText: color.fg,
})

// The primary action's colors: the main button of a form or a page (tone "primary"). The accent by
// default; an app whose color means status or identity sets ink instead (`inkPrimary` in Button.ts),
// on its root, and every kit component's main button follows.
export const buttonPrimary = stylex.defineVars({
	tone: color.accent,
	onTone: color.accentFg,
	toneText: color.accent,
})
