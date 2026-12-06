import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Channel, type ChannelMessage } from "../../../../src/Channel.ts"
import { Composer } from "../../../../src/Composer.ts"
import { ThreadPane } from "../../../../src/ThreadPane.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, christopher, fox, j, longEmail, longUrl, worstActors, worstNow, xiuying } from "../_shared/worst-data.ts"

const styles = stylex.create({
	frame: {
		display: "flex",
		blockSize: 560,
		inlineSize: "100%",
		overflow: "hidden",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	main: { flexGrow: 1, minInlineSize: 0, padding: space.lg, color: color.muted, fontSize: font.sm },
})

// a parent with a link and an email with nowhere to break, then 1,284 replies from every hard name
const parent: ChannelMessage = {
	id: "parent",
	actor: christopher,
	at: "2026-11-30T17:52:00Z",
	body: `Who can check ${longUrl}? Forward anything odd to ${longEmail}.`,
	replies: { count: 1284, participants: worstActors, lastAt: "2026-12-01T11:59:00Z" },
}

const replies: ReadonlyArray<ChannelMessage> = Array.from({ length: 1284 }, (_, i) => {
	const minute = Math.floor((i * 18 * 60) / 1284)
	return {
		id: `reply${i}`,
		actor: worstActors[i % worstActors.length] ?? j,
		at: `2026-12-01T${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00Z`,
		body: i % 4 === 0 ? "ok" : i % 4 === 1 ? "我来看看。" : i % 4 === 2 ? "تم التحقق من الفاتورة." : `Checked invoice ${10_000 + i} 🦊`,
	}
})

export const ThreadPaneWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		h.div.attrs(sx(styles.main)).children("#customer-escalations-emea-enterprise-and-strategic-accounts"),
		ThreadPane(h, {
			key: "worst",
			props: {
				open: true,
				title: "Thread",
				subtitle: "#customer-escalations-emea-enterprise-and-strategic-accounts",
				compactAs: "screen",
			},
			slots: {
				content: Channel(h, {
					key: "worst-thread",
					props: {
						label: "Thread replies",
						agentId: "thread-pane-worst:thread",
						messages: [parent, ...replies],
						me: aleksandra.id,
						now: worstNow,
						timeZone: "UTC",
						thread: true,
						typing: [fox, xiuying],
					},
				}),
				composer: Composer(h, {
					key: "worst-reply",
					props: {
						label: "Reply in thread",
						agentId: "thread-pane-worst:reply",
						placeholder: "Reply…",
						mentionables: worstActors,
						broadcast: "Also send to #customer-escalations-emea-enterprise-and-strategic-accounts",
						hints: false,
					},
				}),
			},
		}),
	)

export const example = { title: "Worst case", uses: "channel composer" }
