import * as stylex from "@stylexjs/stylex"
import { color } from "./tokens.stylex.ts"

/**
 * The Inbox's row colors. Set them with `stylex.createTheme(inboxVars, { … })` on an element around the inbox.
 * @styling
 */
export const inboxVars = stylex.defineVars({
	/** the open row's background */
	current: color.selected,
	/** the dot on an unread row */
	unread: color.accent,
})
