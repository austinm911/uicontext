import { overlayClose } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "space"], does: "On its button, open or close it", native: true },
		{ keys: ["tab"], does: "Move through what it holds", native: true },
		overlayClose,
	],
	accessibility: [
		"The trigger is a real button, and the popover is a `dialog`; give it a `label` when its content has no heading.",
		"Escape, a click outside or another popover opening closes it, and focus goes back to the trigger.",
	],
	worstCase: "worst-case.ts",
}
