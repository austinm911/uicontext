import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Stepper } from "../../../../src/Stepper.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" },
	card: { padding: space.xl, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

// nine steps in a row: a long title, a German compound with nowhere to break, "X", Arabic and
// Japanese, a file name as a description, an error with a long reason, and optional steps done
// out of order; then the same steps as a checklist
const steps = [
	{ id: "upload", title: "Upload", description: longFile },
	{ id: "x", title: "X" },
	{ id: "map", title: "Match every column in the spreadsheet to a field in the workspace" },
	{ id: "de", title: germanLabel, optional: true },
	{ id: "review", title: "Review", description: `1,284 rows need an email: ${longTitle}` },
	{ id: "ar", title: "مراجعة الأذونات" },
	{ id: "ja", title: "招待メールを送信", optional: true },
	{ id: "billing", title: "Billing" },
	{ id: "done", title: "Done" },
]

const Message = UiSchema.TaggedEnum({ PickedStep: { id: Schema.String } })

export const StepperWorstCase = Html.component({
	name: "StepperWorstCase",
	model: Schema.Struct({ step: Schema.String }),
	message: Message,
}).make({
	init: () => ({ step: "ar" }),
	update: { PickedStep: ($, { id }) => $.evolve({ step: id }) },
	view: (h, model) => {
		const options = {
			steps,
			current: model.step,
			errors: ["review"],
			completed: ["ja"],
			onCurrentChange: (id: string) => Message.PickedStep({ id }),
		}
		return h.div.attrs(sx(styles.rows)).children(
			h.div.attrs(sx(styles.card)).children(Stepper(h, options)),
			h.div.attrs(sx(styles.card)).children(Stepper(h, { ...options, orientation: "vertical", label: "Checklist" })),
		)
	},
})

export const example = { title: "Worst case", stage: "fill" }
