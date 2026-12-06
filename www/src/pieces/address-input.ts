import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `fieldset` whose legend is its `label`; every field has a visible label and the browser’s autofill name, and the state or province is a native `<select>`.",
		"A postcode that doesn’t fit is marked `aria-invalid` once the field is left, and its reason, with an example that fits, describes the field.",
		"The first line is an Autocomplete: suggestions the app finds sit in a list the arrows move through. The printed label under the fields is an `address`.",
	],
	worstCase: "worst-case.ts",
}
