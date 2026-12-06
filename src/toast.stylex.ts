import * as stylex from "@stylexjs/stylex"

/** What the Toast mounts measure and follow: how far the viewport rises, and a toast's swipe. @internal */
export const toastVars = stylex.defineVars({
	/** how much of the bottom a sheet or a footer marked `data-toast-avoid` takes */
	lift: "0px",
	/** how far a toast has been swiped sideways */
	swipe: "0px",
})
