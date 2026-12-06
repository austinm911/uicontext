import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["k", "space"], does: "Play or pause" },
		{ keys: ["j", "l"], does: "Go back or ahead 10 seconds" },
		{ keys: ["arrowleft", "arrowright"], does: "Go back or ahead 5 seconds" },
		{ keys: ["digits"], does: "Jump to that tenth of the video" },
		{ keys: ["m"], does: "Mute or unmute" },
		{ keys: ["c"], does: "Turn captions on or off" },
		{ keys: ["f"], does: "Full screen" },
	],
	accessibility: [
		"A figure captioned with its `label`; the player is a group named for the video, announced as a “video player”. Its keys work wherever focus is inside it, and the controls come back into view when one of them has focus.",
		"Every control is a named button or slider: the position is read in words with its chapter (“1 minute 7 seconds of 4 minutes, Team chat”), volume as a percentage, Captions with `aria-pressed`. A status says when it’s loading.",
		"Chapters are a named list of buttons, each with its start time; the one playing has `aria-current`.",
	],
	worstCase: "worst-case.ts",
}
