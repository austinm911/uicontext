import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each section is a `section` named by its title. The align bar is a `toolbar` of named icon buttons, off with nothing selected, and distribute stays off below three layers.",
		"The alignment grid is a radio group, one Tab stop, each point named (“top left”). Padding is a group of four Number Scrubbers named “Padding top” and so on, and a value that differs across the selection reads “Mixed”.",
		"A paint’s swatch opens its color picker in a popover and reads its token or hex; show, hide and remove are named for their list (“Hide fill”).",
	],
	worstCase: "worst-case.ts",
}
