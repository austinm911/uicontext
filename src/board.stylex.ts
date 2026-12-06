import * as stylex from "@stylexjs/stylex"

/**
 * Board's sizes. Set them with `stylex.createTheme(boardVars, { … })` on an element around the board.
 * @styling
 */
export const boardVars = stylex.defineVars({
	/** a column's width; on a narrow screen a column fills the board and this is ignored */
	columnWidth: "300px",
})
