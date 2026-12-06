import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { NotificationMatrix, type NotifyChannel, type NotifyGroup } from "../../../../src/NotificationMatrix.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 360px)" } })

// seven channels in a narrow column, so the table scrolls; one long German name; a channel that
// isn't set up with a long reason; long cadences
const channels: ReadonlyArray<NotifyChannel> = [
	{ id: "inbox", name: "Inbox" },
	{ id: "email", name: "Email", cadences: ["Right away", "Hourly digest", "Daily digest at 9:00 in my time zone"] },
	{ id: "push", name: germanLabel, cadences: ["Sofort", "Nur wenn abwesend"] },
	{ id: "chat", name: "Team Chat", unavailable: "Connect a chat app in Settings → Integrations → Northwind Team Chat first" },
	{ id: "sms", name: "SMS" },
	{ id: "x", name: "X" },
	{ id: "hook", name: "Webhook" },
]

// a label that wraps, a long hint, emoji, Chinese and Arabic, a one-letter event, a group with one
// event and a locked box with a long reason
const groups: ReadonlyArray<NotifyGroup> = [
	{
		name: "Issues assigned to me or to any team I belong to in Northwind Industries Holdings",
		events: [
			{ id: "long", label: longTitle, hint: "On issues I created, follow, was mentioned in or reviewed in the last 90 days" },
			{ id: "emoji", label: "🎉 Shipped" },
			{ id: "cjk", label: "状态变更" },
			{ id: "rtl", label: "تمت الإشارة إليّ" },
			{ id: "x", label: "X" },
		],
	},
	{
		name: "Account",
		events: [{ id: "sign-in", label: "New sign-in", locked: { email: "Security mail always sends, because an owner turned on sign-in alerts for every member" } }],
	},
]

export const NotificationMatrixWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		NotificationMatrix(h, {
			props: {
				id: "notify-worst",
				label: germanLabel,
				channels,
				groups,
				value: { long: ["inbox", "email", "push", "sms", "x", "hook"], emoji: ["inbox"], cjk: [], rtl: ["push"] },
				cadence: { email: "Daily digest at 9:00 in my time zone" },
			},
		}),
	)

export const example = { title: "Worst case" }
