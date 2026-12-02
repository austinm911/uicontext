import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Outcome } from "../../../domain/Outcome.ts"
import { formatTime } from "../../../domain/Time.ts"
import { Approval } from "../../../kit/Approval.ts"
import { FileCard } from "../../../kit/FileList.ts"
import { Bubble, BubbleGroup, ThreadEvent, TimeDivider } from "../../../kit/Messaging.ts"
import { PersonaAvatar } from "../../../kit/Persona.ts"
import { Prose } from "../../../kit/Prose.ts"
import { Thinking } from "../../../kit/Stream.ts"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { type Agent, type Entry, timeZone } from "../domain/Agent.ts"
import { agentHref, routineHref } from "../routes.ts"

// One agent's conversation, as a messaging app draws it: your messages in ink on the end side, the
// agent's in gray on the start side, files as cards, what happened as quiet lines, and cards that
// wait on you. A divider marks each time the conversation picks up after an hour. While the agent
// works, its face moves and one shimmering line says what it's on; the steps themselves stay off
// the page.

const styles = stylex.create({
	list: { display: "flex", flexDirection: "column", gap: space.lg, margin: 0, padding: 0, listStyle: "none",
		width: "100%", maxWidth: 720, marginInline: "auto", boxSizing: "border-box",
		paddingTop: space.xl, paddingBottom: space.lg, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	item: { display: "flex", flexDirection: "column", minWidth: 0 },
	// stretched, so a bubble's 75% is of the thread, not of a box that shrank to the bubble
	files: { display: "flex", flexDirection: "column", alignItems: "flex-start", alignSelf: "stretch", gap: 3 },
	working: { display: "flex", alignItems: "center", gap: space.md, minHeight: 32 },
	stopped: { margin: 0, color: color.faint, fontSize: font.sm },
	card: { width: "min(100%, 30rem)" },
	prose: { fontSize: 15, lineHeight: 1.45, overflowWrap: "break-word" },
})

const hour = 60 * 60 * 1000

/** "Today, 8:41 AM", "Yesterday, 6:02 PM", "Tuesday, 9:00 AM", "Nov 12, 9:00 AM". */
export const dividerLabel = (at: string, now: string) => {
	const format = { timeZone, locale: "en-US" }
	const day = (iso: string) => formatTime(iso, format, { year: "numeric", month: "numeric", day: "numeric" })
	const time = formatTime(at, format, { timeStyle: "short" })
	const days = Math.round((Date.parse(day(now)) - Date.parse(day(at))) / (24 * hour))
	const when = days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? formatTime(at, format, { weekday: "long" }) : formatTime(at, format, { month: "short", day: "numeric" })
	return `${when}, ${time}`
}

type Block =
	| { readonly _tag: "Divider"; readonly key: string; readonly at: string }
	| { readonly _tag: "Mine"; readonly key: string; readonly entries: ReadonlyArray<Extract<Entry, { _tag: "Person" }>> }
	| { readonly _tag: "Theirs"; readonly key: string; readonly entries: ReadonlyArray<Extract<Entry, { _tag: "Reply" }>> }
	| { readonly _tag: "Event"; readonly key: string; readonly entry: Extract<Entry, { _tag: "Event" }> }
	| { readonly _tag: "Action"; readonly key: string; readonly entry: Extract<Entry, { _tag: "Action" }> }

/** Entries as blocks: runs from one side become one group, with a divider after an hour's quiet. */
export const blocksOf = (entries: ReadonlyArray<Entry>): ReadonlyArray<Block> => {
	const blocks: Array<Block> = []
	let last: number | undefined
	for (const entry of entries) {
		const at = Date.parse(entry.at)
		if (last === undefined || at - last > hour) blocks.push({ _tag: "Divider", key: `d-${entry.id}`, at: entry.at })
		last = at
		const prev = blocks.at(-1)
		if (entry._tag === "Person") {
			if (prev?._tag === "Mine") blocks[blocks.length - 1] = { ...prev, entries: [...prev.entries, entry] }
			else blocks.push({ _tag: "Mine", key: entry.id, entries: [entry] })
		} else if (entry._tag === "Reply") {
			if (prev?._tag === "Theirs") blocks[blocks.length - 1] = { ...prev, entries: [...prev.entries, entry] }
			else blocks.push({ _tag: "Theirs", key: entry.id, entries: [entry] })
		} else if (entry._tag === "Event") blocks.push({ _tag: "Event", key: entry.id, entry })
		else blocks.push({ _tag: "Action", key: entry.id, entry })
	}
	return blocks
}

export const Conversation = <M>(h: Html.H<M>, options: {
	readonly agent: Agent
	readonly entries: ReadonlyArray<Entry>
	readonly now: string
	/** every agent's name, to pick out @mentions */
	readonly names: ReadonlyArray<string>
	readonly answer: (entry: string, choice: string) => M
	/** the answer in flight or refused, by card */
	readonly outcomes: Readonly<Record<string, Outcome>>
}) => {
	const { agent } = options
	const actor = { id: agent.id, name: agent.name, kind: "agent" as const }
	return h.ol.attrs({ "aria-label": `Conversation with ${agent.name}`, ...sx(styles.list) }).children(blocksOf(options.entries).map((block) => {
		switch (block._tag) {
			case "Divider":
				return h.li.key(block.key).attrs(sx(styles.item)).children(TimeDivider(h, dividerLabel(block.at, options.now), block.at))
			case "Mine":
				return h.li.key(block.key).attrs(sx(styles.item)).children(BubbleGroup(h, {
					mine: true,
					children: block.entries.map((entry) => Bubble(h, { mine: true, text: entry.text, mentions: options.names }).key(entry.id)),
				}))
			case "Theirs":
				return h.li.key(block.key).attrs(sx(styles.item)).children(BubbleGroup(h, {
					children: block.entries.map((entry) => h.div.key(entry.id).attrs(sx(styles.files)).children(
						entry.text !== ""
							? Bubble(h, { children: [Prose(h, entry.text, { style: styles.prose })] })
							: entry.status === "working"
								? h.div.attrs({ "aria-live": "polite", ...sx(styles.working) }).children(
									PersonaAvatar(h, { persona: agent.persona, size: "sm", state: "working" }),
									Thinking(h, `${entry.doing ?? "Thinking"}…`),
								)
								: entry.status === "stopped" && h.p.attrs(sx(styles.stopped)).children("Stopped."),
						entry.text !== "" && entry.status === "stopped" && h.p.attrs(sx(styles.stopped)).children("Stopped."),
						entry.files.map((file) => FileCard(h, {
							file: { id: file.id, name: file.name, size: file.size, ...(file.detail === undefined ? {} : { detail: file.detail }), href: `data:text/plain,${encodeURIComponent(file.name)}` },
							locale: "en-US",
						})
							.key(file.id)),
					)),
				}))
			case "Event": {
				const { entry } = block
				const href = entry.routine !== undefined ? routineHref(agent.id, entry.routine) : entry.agent !== undefined ? agentHref(entry.agent) : undefined
				return h.li.key(block.key).attrs(sx(styles.item)).children(ThreadEvent(h, {
					text: entry.text, icon: entry.icon,
					...(entry.subject === undefined ? {} : { subject: entry.subject }),
					...(href === undefined ? {} : { href }),
				}))
			}
			case "Action": {
				const { entry } = block
				return h.li.key(block.key).attrs(sx(styles.item, styles.card)).children(Approval(h, {
					key: entry.id,
					props: {
						id: entry.id, title: entry.title, fields: entry.fields, digest: entry.id, actor, choices: entry.choices,
						...(entry.tool === undefined ? {} : { tool: entry.tool }),
						can: ["answer"], state: entry.state, timeZone, locale: "en-US", outcome: options.outcomes[entry.id] ?? null,
					},
					onEmit: { Chose: ({ choice }) => options.answer(entry.id, choice) },
				}))
			}
		}
	}))
}
