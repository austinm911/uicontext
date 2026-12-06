import { chartKeys } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: chartKeys,
	accessibility: [
		"Tab to the plot, then Left and Right step through the points, Home and End jump to the ends, and Page Up and Page Down move a tenth. Each step is announced with every series' value.",
		"Enter selects the point being read; Escape stops reading. Hover and tap show the same values in a tooltip, which never holds anything the table doesn't.",
	],
	worstCase: "worst-case.ts",
}
