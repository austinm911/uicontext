import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ChannelHeader } from "../../../../src/ChannelHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { christopher, j, longTitle, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.lg },
	wide: { inlineSize: "min(100%, 52rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
	phone: { inlineSize: "min(100%, 20rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

// a 60-character name with nowhere to break, a topic of 120, 1,284 members, a call of 99, 10,000
// files, every tab, muted; then a phone-wide DM with a long name, an Arabic channel with nothing
// loaded yet, and a one-letter name
export const ChannelHeaderWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("long").attrs(sx(styles.wide)).children(ChannelHeader(h, {
			key: "long",
			props: {
				name: "customer-escalations-northwind-industries-holdings-emea-2026",
				kind: "private",
				topic: longTitle,
				members: { total: 1_284, faces: worstActors },
				call: { people: 99, joined: false },
				notify: "nothing",
				muted: true,
				tab: "pins",
				tabs: ["messages", "canvas", "list", "files", "pins"],
				callLabel: "Besprechung",
				summarize: true,
				files: 10_000,
				pins: 0,
				agentId: "channel-header:worst-long",
			},
		})),
		h.div.key("dm").attrs(sx(styles.phone)).children(ChannelHeader(h, {
			key: "dm",
			props: {
				name: christopher.name,
				kind: "dm",
				id: christopher.id,
				presence: "dnd",
				status: "🏖️",
				members: { total: 2, faces: [christopher, j] },
				call: { people: 1, joined: true },
				notify: "mentions",
				muted: false,
				tab: "messages",
				back: "#dms",
				agentId: "channel-header:worst-dm",
			},
		})),
		h.div.key("ar").attrs({ dir: "rtl", ...sx(styles.wide) }).children(ChannelHeader(h, {
			key: "ar",
			props: { name: "فريق-التسويق", kind: "public", call: null, notify: "all", muted: false, tab: "messages", agentId: "channel-header:worst-ar" },
		})),
		h.div.key("j").attrs(sx(styles.wide)).children(ChannelHeader(h, {
			key: "j",
			props: { name: "j", kind: "public", topic: "", members: { total: 1, faces: [j] }, call: null, notify: "all", muted: false, tab: "files", files: 0, pins: 1, agentId: "channel-header:worst-j" },
		})),
	)

export const example = { title: "Worst case" }
