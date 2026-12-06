import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+s"], does: "Save the routine" },
	],
	accessibility: [
		"Each routine is a labelled card; its schedule, time zone and next run are a description list, and every time is a `<time>`.",
		"Editing a schedule is a form: the app's reading of it and its next runs are announced as you type.",
		"Deleting asks first, and agents must name the routine they end.",
	],
	worstCase: "worst-case.ts",
}
