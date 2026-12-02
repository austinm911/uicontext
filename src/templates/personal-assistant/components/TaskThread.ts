import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Outcome } from "../../../domain/Outcome.ts"
import { formatTime } from "../../../domain/Time.ts"
import { Approval } from "../../../kit/Approval.ts"
import { Bubble, TimeDivider } from "../../../kit/Messaging.ts"
import { PersonaAvatar } from "../../../kit/Persona.ts"
import { Checklist } from "../../../kit/Steps.ts"
import { Thinking } from "../../../kit/Stream.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, space } from "../../../tokens.stylex.ts"
import type { Assistant, Entry, Task, Thread } from "../domain/Assistant.ts"
import { timeZone } from "../domain/Assistant.ts"

// One task's thread: who owns it, your request, then the assistant's plan (the job in one sentence
// and a checklist that ticks as it works, with one shimmering line for what it's on), what came of
// it, and anything waiting on your OK.

const styles = stylex.create({
	list: { display: "flex", flexDirection: "column", gap: space.xl, margin: 0, padding: 0, listStyle: "none", width: "100%", maxWidth: 680, marginInline: "auto",
		boxSizing: "border-box", paddingTop: space.xxl, paddingBottom: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	intro: { display: "flex", flexDirection: "column", alignItems: "center", gap: space.xs, paddingBottom: space.sm, textAlign: "center" },
	introName: { margin: 0, marginTop: space.sm, fontSize: font.lg, fontWeight: 600, letterSpacing: "-0.01em" },
	introMeta: { margin: 0, color: color.faint, fontSize: font.sm },
	mine: { display: "flex", justifyContent: "flex-end" },
	theirs: { display: "flex", flexDirection: "column", gap: space.md, minWidth: 0 },
	who: { display: "flex", alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm },
	when: { marginInlineStart: "auto", color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	text: { margin: 0, fontSize: 15, lineHeight: 1.55, overflowWrap: "break-word", maxWidth: "65ch" },
	plan: { paddingBlock: space.sm, paddingInline: space.lg, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, backgroundColor: color.panel },
	working: { display: "flex", alignItems: "center", gap: space.sm, minHeight: 24 },
	outcome: { display: "flex", gap: space.lg, padding: space.lg, borderRadius: radius.lg, backgroundColor: `color-mix(in srgb, ${color.success} 8%, ${color.panel})`,
		boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color.success} 22%, transparent)` },
	check: { display: "grid", placeItems: "center", flexShrink: 0, width: 24, height: 24, borderRadius: radius.full, backgroundColor: color.success, color: color.panel },
	outcomeText: { display: "flex", flexDirection: "column", gap: space.xs, minWidth: 0 },
	outcomeTitle: { margin: 0, fontSize: font.base, fontWeight: 600, lineHeight: 1.4 },
	lines: { margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 2, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
})

const hour = 60 * 60 * 1000
const dayLabel = (at: string, now: string) => {
	const format = { timeZone, locale: "en-US" }
	const day = (iso: string) => formatTime(iso, format, { year: "numeric", month: "2-digit", day: "2-digit" })
	const time = formatTime(at, format, { timeStyle: "short" })
	if (day(at) === day(now)) return `Today, ${time}`
	if (day(at) === day(new Date(Date.parse(now) - 24 * hour).toISOString())) return `Yesterday, ${time}`
	return `${formatTime(at, format, { month: "short", day: "numeric" })}, ${time}`
}
const timeOf = (at: string) => formatTime(at, { timeZone, locale: "en-US" }, { timeStyle: "short" })

const Check = <M>(h: Html.H<M>) =>
	h.span.attrs({ "aria-hidden": "true", ...sx(styles.check) }).children(h.svg.attrs({ width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
		"stroke-width": "3", "stroke-linecap": "round", "stroke-linejoin": "round" }).children(h.path.attr("d", "m5 12 5 5L20 7")))

export const TaskThread = <M>(h: Html.H<M>, options: {
	readonly assistant: Assistant
	readonly task: Task
	readonly thread: Thread
	readonly now: string
	readonly answer: (entry: string, choice: string) => M
	readonly outcomes: Readonly<Record<string, Outcome>>
}) => {
	const { assistant, thread, now } = options
	const actor = { id: assistant.id, name: assistant.name, kind: "agent" as const }
	const waitingForPlan = thread.entries.at(-1)?._tag === "Person" && options.task.state === "thinking"
	const theirs = <C extends View.Children<M>>(entry: Entry, children: C) =>
		h.div.attrs(sx(styles.theirs)).children(
			h.div.attrs(sx(styles.who)).children(assistant.name, h.time.attrs({ datetime: entry.at, ...sx(styles.when) }).children(timeOf(entry.at))),
			children,
		)
	const row = (entry: Entry) => {
		switch (entry._tag) {
			case "Person":
				return h.li.key(entry.id).attrs(sx(styles.mine)).children(Bubble(h, { mine: true, tone: "tint", text: entry.text }))
			case "Plan":
				return h.li.key(entry.id).children(theirs(entry, [
					h.p.attrs(sx(styles.text)).children(entry.text),
					h.div.attrs(sx(styles.plan)).children(Checklist(h, { items: entry.items, look: "plan", label: "Plan" })),
					entry.working !== undefined && h.div.attrs({ "aria-live": "polite", ...sx(styles.working) }).children(
						PersonaAvatar(h, { persona: assistant.persona, size: "xs", state: "working" }),
						Thinking(h, `${entry.working}…`),
					),
				]))
			case "Reply":
				return h.li.key(entry.id).children(theirs(entry, [h.p.attrs(sx(styles.text)).children(entry.text)]))
			case "Outcome":
				return h.li.key(entry.id).attrs({ role: "status" }).children(h.div.attrs(sx(styles.outcome)).children(
					Check(h),
					h.div.attrs(sx(styles.outcomeText)).children(
						h.p.attrs(sx(styles.outcomeTitle)).children(entry.title),
						entry.lines.length > 0 && h.ul.attrs(sx(styles.lines)).children(entry.lines.map((line, i) => h.li.key(`l${i}`).children(line))),
					),
				))
			case "Ask":
				return h.li.key(entry.id).children(Approval(h, {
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
	// a divider before the first entry, and wherever an hour passed
	const rows = thread.entries.flatMap((entry, i) => {
		const before = thread.entries[i - 1]
		const gap = before === undefined || Date.parse(entry.at) - Date.parse(before.at) > hour
		return gap ? [h.li.key(`d-${entry.id}`).children(TimeDivider(h, dayLabel(entry.at, now), entry.at)), row(entry)] : [row(entry)]
	})
	return h.ol.attrs({ "aria-label": options.task.title, ...sx(styles.list) }).children(
		h.li.key("intro").attrs(sx(styles.intro)).children(
			PersonaAvatar(h, { persona: assistant.persona, size: "lg", state: thread.running || waitingForPlan ? "working" : "idle" }),
			h.p.attrs(sx(styles.introName)).children(assistant.name),
			h.p.attrs(sx(styles.introMeta)).children("You created this conversation"),
		),
		rows,
		waitingForPlan && h.li.key("reading").attrs({ "aria-live": "polite", ...sx(styles.working) }).children(
			PersonaAvatar(h, { persona: assistant.persona, size: "xs", state: "thinking" }),
			Thinking(h, "Reading your request…"),
		),
	)
}
