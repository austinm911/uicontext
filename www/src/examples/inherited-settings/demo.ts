import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ScopeSetting } from "../../../../src/Scope.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)", display: "flex", flexDirection: "column", gap: space.xl } })

const Message = UiSchema.TaggedEnum({
	PickedRetention: { value: Schema.NullOr(Schema.String) },
	PickedReview: { value: Schema.NullOr(Schema.String) },
})

const org = { id: "org", label: "Northwind", href: "#org" }
const team = { id: "ops", label: "Operations team", href: "#ops" }

export const TeamOverrides = Html.component({
	name: "TeamOverrides",
	model: Schema.Struct({ retention: Schema.NullOr(Schema.String), review: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ retention: "90", review: null }),
	update: {
		PickedRetention: ($, { value }) => $.evolve({ retention: value }),
		PickedReview: ($, { value }) => $.evolve({ review: value }),
	},
	view: (h, model) => {
		const here = (value: string | null) => ({ id: "billing", label: "#billing-automations", ...(value === null ? {} : { value }) })
		return h.div.attrs(sx(styles.frame)).children(
			ScopeSetting(h, {
				key: "retention",
				props: {
					agentId: "scope-retention",
					label: "Keep run history for",
					description: "Older runs and their data are deleted.",
					options: [
						{ value: "30", label: "30 days" },
						{ value: "90", label: "90 days" },
						{ value: "365", label: "1 year", lockedReason: "Needs the Business plan" },
					],
					levels: [{ ...org, value: "30" }, team, here(model.retention)],
					control: "select",
					can: ["edit"],
				},
				onEmit: {
					RequestedInherit: () => Message.PickedRetention({ value: null }),
					RequestedChange: ({ value }) => Message.PickedRetention({ value }),
				},
			}),
			ScopeSetting(h, {
				key: "review",
				props: {
					agentId: "scope-review",
					label: "Review before publishing",
					description: "A second person approves a workflow before it goes live.",
					options: [
						{ value: "required", label: "Required", description: "Publishing waits for an approver." },
						{ value: "off", label: "Not required" },
					],
					levels: [{ ...org, value: "required", enforced: true }, team, here(model.review)],
					can: ["edit"],
				},
				onEmit: {
					RequestedInherit: () => Message.PickedReview({ value: null }),
					RequestedChange: ({ value }) => Message.PickedReview({ value }),
				},
			}),
		)
	},
})

export const example = {
	title: "Override, inherit, or enforced from above",
	description: "Each setting says where its value comes from; set it here, or go back to what the level above sets. An enforced one says who set it.",
}
