import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "../../../../src/Pagination.ts"

const Message = UiSchema.TaggedEnum({ RequestedPage: { page: Schema.Number } })

// an audit log the server pages by cursor: no total, only whether there's more
export const AuditLogPages = Html.component({
	name: "AuditLogPages",
	model: Schema.Struct({ page: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ page: 2 }),
	update: { RequestedPage: ($, { page }) => $.evolve({ page }) },
	view: (h, { page }) =>
		Pagination(h, {
			page,
			pageSize: 50,
			total: null,
			hasMore: page < 4,
			noun: ["event", "events"],
			label: "Audit log pages",
			onPage: (next) => Message.RequestedPage({ page: next }),
		}),
})

export const example = {
	title: "No total",
	description: "With `total: null` the range has no \"of\", and Next stays on while the server says there's more.",
	order: 1,
	stage: "fill",
}
