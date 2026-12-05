import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Channel } from "../../../../src/kit/Channel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: {
		inlineSize: "min(100%, 44rem)",
		overflow: "hidden",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
})

const lena: Actor = { id: "lena", name: "Lena Fischer", kind: "person" }
const omar: Actor = { id: "omar", name: "Omar Haddad", kind: "person" }
const relay: Actor = { id: "relay", name: "Release Bot", kind: "agent" }

// A guest's view of #releases: no reactions or replies (`can: []`), and the bot's run as a status line
export const ReleaseChannel = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Channel(h, {
			key: "releases",
			props: {
				label: "#releases",
				me: "guest",
				can: [],
				now: "2026-12-01T12:00:00Z",
				timeZone: "UTC",
				maxHeight: 360,
				messages: [
					{ id: "r1", actor: lena, at: "2026-12-01T10:02:00Z", body: "Cutting **2.14** from main after the standup." },
					{
						id: "r2",
						actor: relay,
						onBehalfOf: lena,
						at: "2026-12-01T10:31:00Z",
						status: { status: "running", label: "Deploying 2.14", detail: "Step 3 of 5: database migrations" },
						body: "Release notes are drafted from the 23 merged changes. Production follows staging once checks pass.",
						reactions: [{ emoji: "🚀", count: 4, mine: false, names: ["Lena Fischer", "Omar Haddad", "Ben Okafor", "Mira Patel"] }],
					},
					{ id: "r3", actor: omar, at: "2026-12-01T10:40:00Z", body: "Support is ready for the new export format." },
				],
			},
			onEmit: {
				RequestedReaction: () => undefined,
				RequestedOpenThread: () => undefined,
				RequestedDismiss: () => undefined,
				RequestedEdit: () => undefined,
				RequestedAction: () => undefined,
				RequestedSave: () => undefined,
				RequestedDelete: () => undefined,
				RequestedRetry: () => undefined,
				RequestedMarkUnread: () => undefined,
			},
		}),
	)

export const example = {
	title: "Read-only, with a running agent",
	description: "Without `react` and `reply` in `can`, reactions show but can't be changed. An agent's run sits above its message.",
	order: 1,
}
