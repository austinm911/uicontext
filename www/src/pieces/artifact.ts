import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"Each card is an article named by its title; its status is announced, and a failure is read as an alert.",
		"Its actions sit behind a button named for the artifact, in a popover that closes with Escape.",
		"The viewer's version picker is a labelled select, and unsaved edits are announced. Agents can open, switch versions and run actions, and a destructive action waits for a person to confirm.",
		"The panel's Preview and Code are a radio group; its versions are buttons in a group that says which version shows. A page previews in a sandboxed frame that can't reach the app.",
	],
	worstCase: "worst-case.ts",
}
