import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Nav } from "../../../../src/Nav.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ RequestedOpenPage: { id: Schema.String } })

export const Sidebar = (h: Html.H<typeof Message.Type>, current: string) =>
	Nav(h, {
		props: {
			label: "Workspace",
			current,
			sections: [
				{
					id: "teams",
					title: "Your teams",
					items: [
						{ id: "engineering", label: "Engineering", href: "/engineering" },
						{ id: "issues", label: "Issues", href: "/engineering/issues", parent: "engineering", count: 12 },
					],
				},
			],
		},
		onEmit: only({
			RequestedOpen: ({ id }) => Message.RequestedOpenPage({ id }),
		}),
	})
