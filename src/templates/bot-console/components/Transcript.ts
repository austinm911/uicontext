import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentAvatar } from "../../../kit/AgentEditor.ts"
import { Prose } from "../../../kit/Prose.ts"
import { Steps } from "../../../kit/Steps.ts"
import { Stream } from "../../../kit/Stream.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, space } from "../../../tokens.stylex.ts"
import type { Bot, ChatEntry } from "../domain/Bot.ts"

// The conversation with one bot: the person's messages on the end side, and each reply with the
// steps and tool calls behind it (collapsed cards, open to read the input and result), then the
// reply as it streams in. Times are relative to `now`, the root's clock.

const styles = stylex.create({
	list: { display: "flex", flexDirection: "column", gap: space.xl, margin: 0, padding: 0, listStyle: "none",
		paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg }, maxWidth: 760, marginInline: "auto", width: "100%", boxSizing: "border-box" },
	person: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: space.xs },
	bubble: { maxWidth: "min(85%, 34rem)", paddingBlock: space.md, paddingInline: space.lg, borderRadius: radius.lg, borderEndEndRadius: radius.sm,
		backgroundColor: color.selected, color: color.fg, fontSize: font.base, lineHeight: 1.55, overflowWrap: "anywhere", whiteSpace: "pre-wrap" },
	reply: { display: "grid", gridTemplateColumns: "32px minmax(0, 1fr)", gap: space.md, alignItems: "start" },
	replyBody: { display: "flex", flexDirection: "column", gap: space.md, minWidth: 0 },
	who: { display: "flex", alignItems: "baseline", gap: space.sm, fontSize: font.sm, minHeight: 32, paddingTop: 6, boxSizing: "border-box" },
	name: { fontWeight: 600, color: color.fg },
	time: { color: color.faint, fontSize: font.xs },
})

const minutes = (from: string, now: string) => Math.round((Date.parse(now) - Date.parse(from)) / 60000)

/** "Just now", "12 min ago", "3 h ago", or the date. */
export const ago = (at: string, now: string) => {
	const m = minutes(at, now)
	if (m < 1) return "Just now"
	if (m < 60) return `${m} min ago`
	if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`
	return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(Date.parse(at))
}

export const Transcript = <M>(h: Html.H<M>, options: {
	readonly bot: Bot
	readonly entries: ReadonlyArray<ChatEntry>
	readonly now: string
	/** sent while a reply runs */
	readonly stop: M
}) => {
	const { bot, entries, now } = options
	return h.ol.attrs({ "aria-label": `Conversation with ${bot.name}`, ...sx(styles.list) }).children(entries.map((entry) => entry._tag === "Person"
		? h.li.key(entry.id).attrs(sx(styles.person)).children(
			h.div.attrs(sx(styles.bubble)).children(entry.text),
			h.span.attrs(sx(styles.time)).children(ago(entry.at, now)),
		)
		: h.li.key(entry.id).attrs(sx(styles.reply)).children(
			AgentAvatar(h, { id: bot.id, name: bot.name }),
			h.div.attrs(sx(styles.replyBody)).children(
				h.div.attrs(sx(styles.who)).children(h.span.attrs(sx(styles.name)).children(bot.name), h.span.attrs(sx(styles.time)).children(ago(entry.at, now))),
				entry.steps.length > 0 && Steps(h, { steps: entry.steps, label: `What ${bot.name} did` }),
				entry.status === "succeeded" && entry.text !== ""
					? h.div.children(Prose(h, entry.text))
					: Stream(h, {
						status: entry.status, text: entry.text,
						waitingLabel: entry.steps.length > 0 ? "Working…" : "Thinking…",
						...(entry.thought === undefined ? {} : { reasoning: { seconds: entry.thought } }),
						...(entry.status === "waiting" || entry.status === "streaming" ? { onStop: options.stop } : {}),
					}),
			),
		)))
}
