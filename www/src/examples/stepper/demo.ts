import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Stepper } from "../../../../src/Stepper.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: {
		display: "grid",
		gap: space.xl,
		inlineSize: "min(100%, 40rem)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	body: { margin: 0, minBlockSize: "3em", fontSize: font.base, color: color.muted },
	actions: { display: "flex", justifyContent: "space-between", gap: space.md },
})

const steps = [
	{ id: "upload", title: "Upload", description: "contacts.csv" },
	{ id: "map", title: "Match columns" },
	{ id: "review", title: "Review" },
	{ id: "invite", title: "Invite", optional: true },
]

const bodies: Record<string, string> = {
	upload: "Drop a CSV with a header row. We read up to 50,000 rows.",
	map: "Match each column to a field: Name, Email, Company.",
	review: "3 rows have no email. Fix them in the file, or skip them.",
	invite: "Send an invite to the people you imported, or do it later.",
}

const Message = UiSchema.TaggedEnum({ ClickedBack: {}, ClickedContinue: {}, PickedStep: { id: Schema.String }, ClickedSkipRows: {} })

const order = steps.map((s) => s.id)

const at = (step: string) => order.indexOf(step)

export const ImportWizard = Html.component({
	name: "ImportWizard",
	// `reached`: the furthest step so far, so going back keeps later steps marked
	model: Schema.Struct({ step: Schema.String, reached: Schema.Number, skipped: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ step: "review", reached: 2, skipped: false }),
	update: {
		ClickedBack: ($) => $.evolve({ step: order[Math.max(0, at($.model.step) - 1)]! }),
		ClickedContinue: ($) => {
			const next = Math.min(order.length - 1, at($.model.step) + 1)
			return $.evolve({ step: order[next]!, reached: (r) => Math.max(r, next) })
		},
		PickedStep: ($, { id }) => $.evolve({ step: id }),
		ClickedSkipRows: ($) => $.evolve({ skipped: true, step: "invite", reached: 3 }),
	},
	view: (h, { step, reached, skipped }) => {
		const index = at(step)
		const blocked = step === "review" && !skipped
		// Review keeps its error once you leave it unfixed
		const errors = !skipped && step !== "review" && reached >= at("review") ? ["review"] : []
		return h.div.attrs(sx(styles.card)).children(
			Stepper(h, {
				steps: steps.map((s) => (s.id === "review" && !skipped ? { ...s, description: "3 rows need an email" } : s)),
				current: step,
				errors,
				completed: order.slice(0, reached),
				onCurrentChange: (id) => Message.PickedStep({ id }),
			}),
			h.p.attrs(sx(styles.body)).children(step === "review" && skipped ? "3 rows skipped. 1,281 contacts ready." : bodies[step]),
			h.div.attrs(sx(styles.actions)).children(
				Button(h).attrs({ disabled: index === 0 ? "" : undefined }).on("click", Message.ClickedBack()).children("Back"),
				blocked
					? Button(h, { tone: "primary" }).on("click", Message.ClickedSkipRows()).children("Skip 3 rows")
					: Button(h, { tone: "primary" }).attrs({ disabled: index === order.length - 1 ? "" : undefined }).on("click", Message.ClickedContinue()).children("Continue"),
			),
		)
	},
})

export const example = {
	title: "Import wizard",
	description: "Steps already reached are buttons back to them. Leave Review with rows unfixed and it shows the error; Invite is optional.",
	stage: "fill",
	uses: "button-family",
}
