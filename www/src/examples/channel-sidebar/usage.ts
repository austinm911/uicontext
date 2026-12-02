import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ChannelSidebar, type SidebarSection } from "../../../../src/kit/ChannelSidebar.ts"

const Message = UiSchema.TaggedEnum({
	ToggledSection: { section: Schema.String, collapsed: Schema.Boolean },
	ToggledUnreads: { on: Schema.Boolean },
	MovedRow: { row: Schema.String, section: Schema.String, index: Schema.Number },
	OpenedRow: { href: Schema.String },
})

// the app keeps the sections and their order; each row is a link to its conversation
export const Sidebar = (h: Html.H<typeof Message.Type>, sections: ReadonlyArray<SidebarSection>, current: string, unreadsOnly: boolean) =>
	ChannelSidebar(h, {
		props: { label: "Conversations", sections, current, unreadsOnly, movable: true },
		onEmit: {
			RequestedToggleSection: ({ section, collapsed }) => Message.ToggledSection({ section, collapsed }),
			RequestedUnreadsOnly: ({ on }) => Message.ToggledUnreads({ on }),
			RequestedMove: (move) => Message.MovedRow(move),
			RequestedOpen: ({ href }) => Message.OpenedRow({ href }),
		},
	})
