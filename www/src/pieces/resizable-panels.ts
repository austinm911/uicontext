import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move the handle by a small step" },
		{ keys: ["shift+arrowleft", "shift+arrowright"], does: "Move the handle by a large step" },
		{ keys: ["home", "end"], does: "Shrink or grow the panel to its limit" },
		{ keys: ["enter"], does: "Fold the panel, or unfold it" },
	],
	accessibility: [
		"The panels sit in a `group` named by `label`. Each handle is a focusable `separator` named for the panel before it (“Resize Messages”), with its size in percent as `aria-valuenow` between `aria-valuemin` and `aria-valuemax`.",
		"A folded panel is `inert`, so it leaves the Tab order and the accessibility tree until it comes back. The arrow keys never fold a panel; only Enter or a double-click does.",
	],
	worstCase: "worst-case.ts",
}
