import * as stylex from "@stylexjs/stylex"

/** The columns a row's fields take when the rows are wide: the heading row and every row line up on them. @internal */
export const rowsVars = stylex.defineVars({ columns: "minmax(0, 1fr)" })
