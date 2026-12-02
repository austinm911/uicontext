import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Breadcrumbs } from "../../../../src/kit/Breadcrumbs.ts"

const Message = UiSchema.TaggedEnum({ OpenedPage: { id: Schema.String } })

export const PageTrail = (h: Html.H<typeof Message.Type>) =>
	Breadcrumbs(h, {
		props: {
			trail: [
				{ id: "handbook", label: "Handbook", icon: "📘" },
				{ id: "onboarding", label: "Onboarding" },
				{ id: "first-week", label: "Your first week" },
			],
		},
		onEmit: { RequestedOpen: ({ id }) => Message.OpenedPage({ id }) },
	})
