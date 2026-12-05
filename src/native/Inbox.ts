import { Pressable } from "@effect/ui-native/kit/Pressable"
import * as Native from "@effect/ui-native/Native"
import { relativeTime } from "../domain/Time.ts"
import {
	canDone,
	canRead,
	InboxCoreMessage,
	type InboxItem,
	InboxLogic,
	type InboxView,
	inboxRows,
} from "../kit/Inbox.core.ts"

// The inbox on a phone: the same rows, views and rules as the browser's, as pressable rows. A tap
// opens a row; Done and Read sit at its end. The views are a segmented row of buttons.

const VIEWS: ReadonlyArray<readonly [InboxView, string]> = [
	["all", "All"],
	["unread", "Unread"],
	["snoozed", "Snoozed"],
]

const ink = "#18181b"
const muted = "#71717a"
const line = "#e4e4e7"
const accent = "#2563eb"
const warning = "#b45309"

const styles = {
	root: { flex: 1, backgroundColor: "white" },
	tabs: { flexDirection: "row", gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
	tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, minHeight: 44, justifyContent: "center" },
	tabOn: { backgroundColor: "#f4f4f5" },
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		minHeight: 56,
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderColor: line,
	},
	dot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
	body: { flex: 1, minWidth: 0 },
	tool: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
	empty: { padding: 32, alignItems: "center" },
	undo: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: 1, borderColor: line },
} as const

export const Inbox = Native.component(InboxLogic).make({
	view: (h, model) => {
		const props = h.props
		const rows = inboxRows(props.items, model.view, props.now)
		const unread = inboxRows(props.items, "all", props.now).filter((i) => !i.read).length

		const row = (item: InboxItem) => {
			const closed = item.closed !== undefined
			return Pressable(h, {
				onPress: InboxCoreMessage.ClickedOpen({ item: item.id }),
				props: { pressedStyle: { backgroundColor: "#f4f4f5" } },
			})
				.key(item.id)
				.style(styles.row)
				.prop("accessibilityLabel", `${item.prefix === undefined ? "" : `${item.prefix} `}${item.title}. ${item.closed ?? item.summary}${item.read ? "" : ". Unread"}`)
				.children(
					h.view.style({ ...styles.dot, backgroundColor: item.read ? "transparent" : accent }),
					h.view.style(styles.body).children(
						h.text
							.style({ fontSize: 16, fontWeight: item.read ? "normal" : "600", color: closed ? muted : ink })
							.prop("numberOfLines", 1)
							.children(item.prefix === undefined ? item.title : `${item.prefix}  ${item.title}`),
						h.text
							.style({ fontSize: 14, color: item.needsYou === true && !closed ? warning : muted })
							.prop("numberOfLines", 1)
							.children(item.needsYou === true && !closed ? `Needs you · ${item.summary}` : (item.closed ?? item.summary)),
					),
					h.text.style({ fontSize: 13, color: muted, fontVariant: ["tabular-nums"] }).children(relativeTime(item.at, props.now, props)),
					canRead(props) &&
						Pressable(h, { onPress: InboxCoreMessage.ClickedRead({ item: item.id, read: !item.read }) })
							.style(styles.tool)
							.prop("accessibilityLabel", item.read ? `Mark unread: ${item.title}` : `Mark read: ${item.title}`)
							.children(h.text.style({ color: muted }).children(item.read ? "○" : "●")),
					canDone(props) &&
						Pressable(h, { onPress: InboxCoreMessage.ClickedDone({ item: item.id }) })
							.style(styles.tool)
							.prop("accessibilityLabel", `Done: ${item.title}`)
							.children(h.text.style({ color: accent, fontWeight: "600" }).children("Done")),
				)
		}

		return h.view.style(styles.root).children(
			h.view.style(styles.tabs).children(
				...VIEWS.map(([view, label]) =>
					Pressable(h, { onPress: InboxCoreMessage.ChoseView({ view }) })
						.key(view)
						.style({ ...styles.tab, ...(model.view === view ? styles.tabOn : {}) })
						.prop("accessibilityState", { selected: model.view === view })
						.children(
							h.text
								.style({ fontSize: 14, fontWeight: model.view === view ? "600" : "normal", color: ink })
								.children(view === "unread" && unread > 0 ? `${label} ${unread}` : label),
						),
				),
			),
			rows.length === 0
				? h.view.style(styles.empty).children(
						h.text
							.style({ color: muted, fontSize: 15 })
							.children(
								model.view === "snoozed"
									? "Nothing snoozed."
									: model.view === "unread"
										? "Nothing unread."
										: (props.empty ?? "You're all caught up."),
							),
					)
				: h.scroll.style({ flex: 1 }).children(h.view.children(...rows.map(row))),
			props.undo != null &&
				h.view.style(styles.undo).children(
					h.text.style({ flex: 1, color: ink }).prop("numberOfLines", 1).children(props.undo.text),
					Pressable(h, { onPress: InboxCoreMessage.ClickedUndo() })
						.style(styles.tool)
						.children(h.text.style({ color: accent, fontWeight: "600" }).children("Undo")),
				),
		)
	},
})
