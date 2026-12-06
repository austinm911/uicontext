import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"An ordered list named by `label`. Each step’s state is read before its title (“Done”, “Now”, “Next”, “Failed”), so the dots, hidden from screen readers, aren’t the only way to tell; the current step is `aria-current=\"step\"`.",
		"A time is a `<time>` element, machine-readable when `datetime` is given.",
	],
	worstCase: "worst-case.ts",
}
