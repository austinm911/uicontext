import * as stylex from "@stylexjs/stylex"

/** How far a row checkbox's invisible hit area reaches past it: about 40px across on a touch screen. */
export const collectionTouch = stylex.defineVars({
	// a list's bare 13px box
	checkInset: { default: "-4px", "@media (pointer: coarse)": "-14px" },
	// a table's 22px slot that holds it
	slotInset: { default: "-4px", "@media (pointer: coarse)": "-9px" },
})
