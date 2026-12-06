import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move between boxes" },
		{ keys: ["home", "end"], does: "Go to the row’s first or last box" },
		{ keys: ["space"], does: "Tick or untick the box", native: true },
	],
	accessibility: [
		"A table named by `label`, with channels as column headers, events as row headers and groups as `colgroup` headers. Each box is a checkbox named “{event} by {channel}”, and the whole grid is one Tab stop the arrows move through.",
		"A channel’s header box ticks the whole column and shows mixed when some are on. A locked box stays reachable but is `aria-disabled` and described by the note under the table; a channel that isn’t set up says why in its header, in text.",
		"Each channel with cadences has a “How often by {channel}” select.",
	],
	worstCase: "worst-case.ts",
}
