import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ChannelSidebar, SidebarSection } from "../../../../src/kit/ChannelSidebar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { sections } from "../_shared/chat-sidebar.ts"

const styles = stylex.create({
	frame: {
		inlineSize: "min(100%, 17rem)",
		blockSize: 520,
		overflowY: "auto",
		overscrollBehavior: "contain",
		padding: space.sm,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.raised,
	},
})

const Message = UiSchema.TaggedEnum({
	ToggledSection: { section: Schema.String, collapsed: Schema.Boolean },
	ToggledUnreads: { on: Schema.Boolean },
	MovedRow: { row: Schema.String, section: Schema.String, index: Schema.Number },
	OpenedRow: { row: Schema.String },
})

// Fold a section, show only unreads, drag a row to another section, or Alt+Up and Alt+Down to move
export const ConversationList = Html.component({
	name: "ConversationList",
	model: Schema.Struct({ sections: Schema.Array(SidebarSection), unreadsOnly: Schema.Boolean, current: Schema.String }),
	message: Message,
}).make({
	init: () => ({ sections, unreadsOnly: false, current: "general" }),
	update: {
		ToggledSection: ($, { section, collapsed }) => $.evolve({ sections: (all) => all.map((s) => (s.id === section ? { ...s, collapsed } : s)) }),
		ToggledUnreads: ($, { on }) => $.evolve({ unreadsOnly: on }),
		MovedRow: ($, { row, section, index }) => $.evolve({
			sections: (all) => {
				const moved = all.flatMap((s) => s.rows).find((r) => r.id === row)
				if (moved === undefined) return all
				return all.map((s) => ({ ...s, rows: s.rows.filter((r) => r.id !== row) }))
					.map((s) => (s.id === section ? { ...s, rows: [...s.rows.slice(0, index), moved, ...s.rows.slice(index)] } : s))
			},
		}),
		// opening a conversation reads it
		OpenedRow: ($, { row }) => $.evolve({
			current: row,
			sections: (all) => all.map((s) => ({
				...s,
				rows: s.rows.map((r) => {
					if (r.id !== row) return r
					const { unread: _unread, mentions: _mentions, ...read } = r
					return read
				}),
			})),
		}),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(ChannelSidebar(h, {
			props: { label: "Conversations", sections: model.sections, current: model.current, unreadsOnly: model.unreadsOnly, movable: true },
			onEmit: {
				RequestedToggleSection: ({ section, collapsed }) => Message.ToggledSection({ section, collapsed }),
				RequestedUnreadsOnly: ({ on }) => Message.ToggledUnreads({ on }),
				RequestedMove: (move) => Message.MovedRow(move),
				RequestedOpen: ({ row }) => Message.OpenedRow({ row }),
			},
		})),
})

export const example = { title: "Channel sidebar", uses: "domain" }
