import * as stylex from "@stylexjs/stylex"
import { color } from "./tokens.stylex.ts"

/**
 * Board's sizes and colors. Set them with `stylex.createTheme(boardVars, { … })` on an element around the board.
 * @styling
 */
export const boardVars = stylex.defineVars({
	/** a column's width; on a narrow screen a column fills the board and this is ignored */
	columnWidth: "300px",
	/** a column's background */
	columnBackground: color.raised,
	/** a card's background */
	cardBackground: color.overlay,
})
