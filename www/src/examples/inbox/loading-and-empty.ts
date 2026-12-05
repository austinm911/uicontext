import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Inbox } from "../../../../src/kit/Inbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	grid: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))",
		gap: space.lg,
		inlineSize: "min(100%, 40rem)",
	},
	frame: {
		display: "flex",
		flexDirection: "column",
		blockSize: 220,
		overflow: "hidden",
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

const silent = {
	RequestedOpen: () => undefined,
	RequestedDone: () => undefined,
	RequestedRead: () => undefined,
	RequestedSnooze: () => undefined,
	RequestedAction: () => undefined,
	RequestedUndo: () => undefined,
}

export const InboxStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		h.div.attrs(sx(styles.frame)).children(
			Inbox(h, { key: "loading", props: { label: "Inbox", agentId: "inbox-loading", items: [], loading: true }, onEmit: silent }),
		),
		h.div.attrs(sx(styles.frame)).children(
			Inbox(h, {
				key: "empty",
				props: {
					label: "Approvals",
					agentId: "inbox-empty",
					items: [],
					empty: "Nothing waits on you. Agents will ask here when they need a decision.",
				},
				onEmit: silent,
			}),
		),
	)

export const example = {
	title: "Loading and empty",
	description: "Placeholder rows while the first page loads, and an empty inbox that says what will arrive.",
	order: 3,
}
