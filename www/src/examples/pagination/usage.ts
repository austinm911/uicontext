import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "../../../../src/Pagination.ts"

const Message = UiSchema.TaggedEnum({ RequestedPage: { page: Schema.Number } })

export const IssuePagination = (h: Html.H<typeof Message.Type>, page: number) =>
	Pagination(h, {
		page,
		pageSize: 20,
		total: 1284,
		onPage: (next) => Message.RequestedPage({ page: next }),
	})
