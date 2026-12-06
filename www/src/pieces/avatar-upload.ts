import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The picture’s alt text gives the label and the name, and initials are an `img` named for the person. Upload or Change is a file input named for what it changes, with the accepted types as its description.",
		"While it saves or removes, a `role=\"status\"` says so. A refused save or file gives its reason in a `role=\"alert\"`; with `disabledReason` the buttons go and the reason shows.",
		"Cropping opens in a dialog that keeps focus inside, with Image Crop’s keys.",
	],
	worstCase: "worst-case.ts",
}
