import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The steps are a `nav` list with `aria-current=\"step\"` on the current one. Each is read as “Step 2 of 4: About you, completed”, and steps already done are buttons that go back to them.",
		"Each step is a form, so Enter in a field moves on. Run `focusId(stepHeadingId(id))` when the step changes and focus lands on the new step’s heading, so a screen reader says where it is.",
		"The review has a section per step with an Edit button named for it (“Edit About you”); a skipped step and an empty answer say so in words.",
	],
	worstCase: "worst-case.ts",
}
