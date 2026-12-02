import { Component, Mount, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Actor } from "../domain/Actor.ts"
import { Can } from "../domain/Permission.ts"
import { RunStatus } from "../domain/Run.ts"
import { formatTime, type TimeFormat } from "../domain/Time.ts"
import { Avatar } from "../Glyph.ts"
import { Anchor } from "../Popover.ts"
import { sx } from "../Sx.ts"
import { formatCount } from "../domain/Format.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { ConversationViewport } from "./ConversationViewport.ts"
import { Prose } from "./Prose.ts"
import { AddReactionIcon, addReactionStyle, Reaction, ReactionChips, ReactionGrid, reactionBarStyle, reactionPopoverStyle } from "./Reactions.ts"
import { Reasoning, Thinking } from "./Stream.ts"
import { groupMessages, type Grouped, MessageAction, ThreadMessage } from "./Thread.ts"

// K-CHANNEL: a team's timeline, where people and agents talk. Days are separated ("Today",
// "Yesterday", "Monday, November 30"); consecutive messages from one person or agent within five
// minutes share one header. A message that started a thread shows its reply count, who replied and
// when, and opens the thread (`RequestedOpenThread`) for a Thread Pane beside it. Reactions sit under
// a message as chips, with a picker. A reply only the reader can see ("Only you can see this") is
// tinted and can be dismissed. An agent's message can carry a run status line ("Searching issues…"),
// and the caller can draw any message's body itself, so an Approval or Steps card sits inline.
//
// The timeline follows new messages in a ConversationViewport until the reader scrolls back. The
// component never writes: reacting, opening a thread, dismissing and a message's own actions are
// requests the app answers through props.
//
//   Channel(h, { key: "triage", props: { label: "#triage", messages, me: me.id, typing: [scout] },
//     onEmit: { RequestedReaction: ..., RequestedOpenThread: ..., RequestedDismiss: ..., RequestedAction: ... },
//     renderBody: (message) => message.id === "approve-1" ? Approval(h, { ... }) : undefined })

/** A run's progress on an agent's message: "Searching issues…" with its status. */
export const ChannelStatus = Schema.Struct({
	status: RunStatus,
	label: Schema.String,
	/** a second, quieter line: "3 of 12 issues" */
	detail: Schema.optional(Schema.String),
})
export type ChannelStatus = typeof ChannelStatus.Type

/** A message in a channel: a thread message, plus its replies, reactions and visibility. */
export const ChannelMessage = Schema.Struct({
	...ThreadMessage.fields,
	/** the thread this message started: how many replies, who replied, when the last one came */
	replies: Schema.optional(Schema.Struct({
		count: Schema.Number,
		participants: Schema.Array(Actor),
		/** ISO time of the latest reply */
		lastAt: Schema.String,
	})),
	reactions: Schema.optional(Schema.Array(Reaction)),
	/** only the reader sees it (an agent's private answer); it can be dismissed */
	ephemeral: Schema.optional(Schema.Boolean),
	/** an agent's run, as one line above the body */
	status: Schema.optional(ChannelStatus),
})
export type ChannelMessage = typeof ChannelMessage.Type

export const ChannelProps = Schema.Struct({
	/** the id agents see this channel by; derived from `label` when left out */
	agentId: Schema.optional(Schema.String),
	/** the channel's name, and the timeline's accessible name: "#triage" */
	label: Schema.String,
	/** the timeline's messages, oldest first */
	messages: Schema.Array(ChannelMessage),
	/** the reader's id: their reactions are theirs, and only their ephemeral messages show */
	me: Schema.optional(Schema.String),
	/** who is writing right now */
	typing: Schema.optional(Schema.Array(Actor)),
	/** what the reader may do: react, open threads to reply (both by default), and edit their own messages ("edit", opt-in) */
	can: Schema.optional(Can(["react", "reply", "edit"])),
	/**
	 * The id of the last message the reader has seen. A "New" line marks where the unread ones
	 * start, unless the reader wrote them.
	 */
	lastRead: Schema.optional(Schema.String),
	/** a thread, not a channel: the first message is the parent, and a divider counts the replies */
	thread: Schema.optional(Schema.Boolean),
	/** the time "Today" is measured from (ISO); the reader's clock when left out */
	now: Schema.optional(Schema.String),
	/** a fixed height for the timeline, in CSS pixels; otherwise a constrained parent sizes it */
	maxHeight: Schema.optional(Schema.Number),
	/** formats times and days; the reader's own when left out */
	locale: Schema.optional(Schema.String),
	/** the time zone for times and days; the reader's own when left out */
	timeZone: Schema.optional(Schema.String),
})
export type ChannelProps = typeof ChannelProps.Type

const ChannelModel = Schema.Struct({
	picker: Schema.NullOr(Schema.String),
	/** the reader's own message open for editing, with the text so far */
	editing: Schema.NullOr(Schema.Struct({ message: Schema.String, draft: Schema.String })),
	/** the row focus goes back to once an edit closes */
	returnTo: Schema.NullOr(Schema.String),
})
type ChannelModel = typeof ChannelModel.Type

const EditBox = Html.ref("Channel.editBox", "textarea")
/** each message's Edit button: focus returns to it when an edit closes (a part, so the ref is the Channel's) */
const EditButton = Html.ref("Channel.editButton", "button")
const silent = () => Component.noop

export const ChannelMessages = UiSchema.TaggedEnum({
	ClickedReaction: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	ToggledPicker: { message: Schema.String, open: Schema.Boolean },
	ClickedReplies: { message: Schema.String },
	ClickedDismiss: { message: Schema.String },
	ClickedMessageAction: { message: Schema.String, action: Schema.String },
	ClickedEdit: { message: Schema.String },
	ChangedEditDraft: { draft: Schema.String },
	/** Enter, or the Save button */
	SubmittedEdit: {},
	/** Escape, or the Cancel button */
	CancelledEdit: {},
})

export const ChannelEvents = UiSchema.TaggedEnum({
	/** add (`on`) or take back the reader's reaction */
	RequestedReaction: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	/** the person opened a message's replies */
	RequestedOpenThread: { message: Schema.String },
	/** hide an ephemeral message */
	RequestedDismiss: { message: Schema.String },
	/** the person picked an action on a message */
	RequestedAction: { message: Schema.String, action: Schema.String },
	/** the reader saved a new text for their own message; show it with `edited: true` */
	RequestedEdit: { message: Schema.String, body: Schema.String },
})
export type ChannelEvents = typeof ChannelEvents.Type

/**
 * Messages without repeated ids: the first of each id stays. An optimistic message and its echo
 * from the server can briefly share one, and two rows with one key would fail the timeline.
 */
export const uniqueMessages = <T extends { readonly id: string }>(messages: ReadonlyArray<T>): ReadonlyArray<T> => {
	const seen = new Set<string>()
	let repeated = false
	const kept = messages.filter((m) => {
		if (seen.has(m.id)) {
			repeated = true
			return false
		}
		seen.add(m.id)
		return true
	})
	return repeated ? kept : messages
}

/** The index of the first unread message after `lastRead`, skipping the reader's own; -1 if none. */
export const firstUnread = (messages: ReadonlyArray<ChannelMessage>, lastRead: string | undefined, me: string | undefined) => {
	if (lastRead === undefined) return -1
	const read = messages.findIndex((m) => m.id === lastRead)
	if (read === -1) return -1
	return messages.findIndex((m, i) => i > read && m.actor.id !== me)
}

// --- days ------------------------------------------------------------------------------------------

const dayFormat: Intl.DateTimeFormatOptions = { year: "numeric", month: "2-digit", day: "2-digit" }

/** The calendar day an ISO time falls on, in the reader's time zone: a key to group by. */
export const dayKey = (at: string, format: TimeFormat = {}) => formatTime(at, { locale: "en-CA", timeZone: format.timeZone }, dayFormat)

/** A day's separator: "Today", "Yesterday", or the weekday and date. */
export const dayLabel = (at: string, now: string, format: TimeFormat = {}) => {
	const day = dayKey(at, format)
	if (day === dayKey(now, format)) return "Today"
	const yesterday = new Date(new Date(now).getTime() - 24 * 60 * 60 * 1000).toISOString()
	if (day === dayKey(yesterday, format)) return "Yesterday"
	return formatTime(at, format, { weekday: "long", month: "long", day: "numeric" })
}

/** Messages split into days, oldest first, each day's messages grouped by actor. */
export const channelDays = <T extends ChannelMessage>(messages: ReadonlyArray<T>, now: string, format: TimeFormat = {}) => {
	const days: Array<{ key: string; label: string; messages: Array<T> }> = []
	for (const message of messages) {
		const key = dayKey(message.at, format)
		const last = days.at(-1)
		if (last?.key === key) last.messages.push(message)
		else days.push({ key, label: dayLabel(message.at, now, format), messages: [message] })
	}
	return days.map((day) => ({ key: day.key, label: day.label, messages: groupMessages(day.messages) }))
}

// --- styles ----------------------------------------------------------------------------------------

const bounce = stylex.keyframes({ "0%, 60%, 100%": { transform: "translateY(0)", opacity: 0.45 }, "30%": { transform: "translateY(-3px)", opacity: 1 } })
const spin = stylex.keyframes({ to: { transform: "rotate(360deg)" } })

const styles = stylex.create({
	timeline: { display: "flex", flexDirection: "column", paddingBlock: space.lg },
	day: { display: "flex", flexDirection: "column", margin: 0, padding: 0 },
	// a day's separator: a hairline with the date on a pill
	separator: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		margin: 0,
		paddingBlock: space.md,
		paddingInline: space.xl,
		fontSize: font.xs,
		fontWeight: 600,
		color: color.muted,
		"::before": { content: "''", flexGrow: 1, height: 1, backgroundColor: color.line },
		"::after": { content: "''", flexGrow: 1, height: 1, backgroundColor: color.line },
	},
	separatorLabel: {
		fontSize: font.xs,
		lineHeight: "16px",
		fontWeight: 600,
		letterSpacing: "0.01em",
		paddingInline: space.md,
		paddingBlock: 3,
		borderRadius: radius.full,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
		boxShadow: shadow.sm,
	},
	list: { display: "flex", flexDirection: "column", margin: 0, padding: 0, listStyle: "none" },
	row: {
		position: "relative",
		display: "grid",
		gridTemplateColumns: "32px minmax(0, 1fr)",
		columnGap: space.lg,
		paddingBlock: 3,
		paddingInline: space.xl,
		backgroundColor: { default: "transparent", ":hover": `color-mix(in srgb, ${color.hover} 60%, transparent)`, ":focus-within": `color-mix(in srgb, ${color.hover} 60%, transparent)` },
		transitionProperty: "background-color",
		transitionDuration: motion.fast,
	},
	first: { marginBlockStart: space.md, paddingBlockStart: space.sm },
	ephemeral: {
		marginInline: space.md,
		marginBlock: space.xs,
		paddingInline: space.md,
		paddingBlock: space.md,
		borderRadius: radius.lg,
		backgroundColor: { default: `color-mix(in srgb, ${color.info} 6%, ${color.panel})`, ":hover": `color-mix(in srgb, ${color.info} 8%, ${color.panel})` },
		boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color.info} 18%, ${color.line})`,
	},
	gutter: { display: "flex", justifyContent: "center", paddingBlockStart: 2 },
	// a continued message's time sits in the gutter, shown while the row is hovered or focused
	gutterTime: {
		paddingBlockStart: 4,
		fontSize: 10,
		lineHeight: "16px",
		color: color.faint,
		fontVariantNumeric: "tabular-nums",
		whiteSpace: "nowrap",
		opacity: { default: 0, [stylex.when.ancestor(":hover")]: 1, [stylex.when.ancestor(":focus-within")]: 1 },
	},
	main: { display: "flex", flexDirection: "column", gap: space.xs, minWidth: 0 },
	head: { display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: space.sm, minWidth: 0, lineHeight: "20px" },
	name: { fontSize: font.base, fontWeight: 600, color: color.fg, letterSpacing: "-0.01em" },
	badge: {
		fontVariantNumeric: "tabular-nums",
		alignSelf: "center",
		paddingInline: 5,
		height: 16,
		lineHeight: "16px",
		borderRadius: 4,
		backgroundColor: color.selected,
		color: color.muted,
		fontSize: 10,
		fontWeight: 600,
		letterSpacing: "0.02em",
		textTransform: "uppercase",
	},
	meta: { fontSize: font.xs, color: color.faint, fontVariantNumeric: "tabular-nums" },
	prose: { fontSize: 15, lineHeight: 1.6 },
	only: { display: "flex", alignItems: "center", gap: space.sm, fontSize: font.xs, fontWeight: 500, color: color.info },
	dismiss: {
		marginInlineStart: "auto",
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: { default: color.muted, ":hover": color.fg },
		fontFamily: "inherit",
		fontSize: font.xs,
		fontWeight: 500,
		textDecoration: { default: "none", ":hover": "underline" },
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		borderRadius: radius.sm,
	},
	status: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		width: "fit-content",
		maxWidth: "100%",
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderRadius: radius.md,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		fontSize: font.sm,
		color: color.fg,
	},
	statusDetail: { color: color.faint },
	statusIcon: { display: "block", flexShrink: 0, width: 14, height: 14 },
	spinner: {
		boxSizing: "border-box",
		width: 12,
		height: 12,
		borderRadius: radius.full,
		borderWidth: 1.5,
		borderStyle: "solid",
		borderColor: color.lineStrong,
		borderTopColor: color.fg,
		animationName: { default: spin, "@media (prefers-reduced-motion: reduce)": "none" },
		animationDuration: "0.8s",
		animationTimingFunction: "linear",
		animationIterationCount: "infinite",
	},
	succeeded: { color: color.success },
	failed: { color: color.danger },
	waiting: { color: color.warning },
	quiet: { color: color.faint },
	// under a message that started a thread: who replied, how many, and when
	replies: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		width: "fit-content",
		maxWidth: "100%",
		marginInlineStart: `calc(-1 * ${space.xs})`,
		paddingBlock: 3,
		paddingInline: space.xs,
		paddingInlineEnd: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: "transparent", ":hover": color.line },
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.panel },
		fontFamily: "inherit",
		fontSize: font.xs,
		cursor: "pointer",
		transitionProperty: "background-color, border-color",
		transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	faces: { display: "flex" },
	face: { marginInlineStart: { default: -4, ":first-child": 0 }, borderRadius: radius.full, boxShadow: `0 0 0 2px ${color.panel}` },
	replyCount: { fontWeight: 600, color: color.info, fontVariantNumeric: "tabular-nums" },
	replyMeta: { color: color.faint },
	// the floating bar on a hovered or focused row
	tools: {
		position: "absolute",
		insetBlockStart: -12,
		insetInlineEnd: space.xl,
		zIndex: 3,
		display: "flex",
		alignItems: "center",
		gap: 1,
		padding: 2,
		borderRadius: radius.md,
		backgroundColor: color.overlay,
		boxShadow: shadow.md,
		// on touch screens a tap on the message focuses its row, which shows the bar; showing every
		// row's bar at once would cover the names and times above them
		opacity: { default: 0, ":focus-within": 1, [stylex.when.ancestor(":hover")]: 1, [stylex.when.ancestor(":focus-within")]: 1 },
		pointerEvents: { default: "none", ":focus-within": "auto", [stylex.when.ancestor(":hover")]: "auto", [stylex.when.ancestor(":focus-within")]: "auto" },
		transitionProperty: "opacity",
		transitionDuration: motion.base,
		transitionTimingFunction: motion.ease,
	},
	toolsOpen: { opacity: 1, pointerEvents: "auto" },
	tool: {
		display: "inline-grid",
		placeItems: "center",
		height: { default: 28, "@media (pointer: coarse)": 40 },
		minWidth: { default: 28, "@media (pointer: coarse)": 40 },
		paddingInline: space.xs,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg },
		fontFamily: "inherit",
		fontSize: font.xs,
		fontWeight: 500,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	addInBar: {
		width: { default: 28, "@media (pointer: coarse)": 40 },
		height: { default: 28, "@media (pointer: coarse)": 40 },
		borderRadius: radius.sm,
		borderWidth: 0,
	},
	// where the unread messages start
	unread: {
		fontVariantNumeric: "tabular-nums",
		display: "flex",
		alignItems: "center",
		gap: space.md,
		marginBlock: space.sm,
		paddingInline: space.xl,
		fontSize: font.xs,
		fontWeight: 600,
		color: color.danger,
		"::before": { content: "''", flexGrow: 1, height: 1, backgroundColor: `color-mix(in srgb, ${color.danger} 55%, transparent)` },
	},
	// the reader's own message, open for editing in place
	editor: { display: "flex", flexDirection: "column", gap: space.sm, paddingBlock: space.xs },
	editBox: {
		boxSizing: "border-box",
		inlineSize: "100%",
		minBlockSize: 64,
		maxBlockSize: 320,
		fieldSizing: "content",
		resize: "none",
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.lineStrong, ":focus": color.accent },
		borderRadius: radius.md,
		backgroundColor: color.panel,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: 15, "@media (pointer: coarse)": 16 },
		lineHeight: 1.5,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 1,
	},
	editBar: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.sm, fontSize: font.xs, color: color.faint },
	editHint: { marginInlineEnd: "auto" },
	editButton: {
		minBlockSize: { default: 28, "@media (pointer: coarse)": 40 },
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.md,
		backgroundColor: { default: color.panel, ":hover": color.hover },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	saveButton: {
		borderColor: color.accent,
		backgroundColor: { default: color.accent, ":hover": color.accent, ":disabled": color.hover },
		color: { default: color.accentFg, ":disabled": color.faint },
		cursor: { default: "pointer", ":disabled": "not-allowed" },
	},
	rowFocus: { outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	divider: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		marginBlock: space.md,
		paddingInline: space.xl,
		fontSize: font.xs,
		fontWeight: 500,
		color: color.faint,
		"::after": { content: "''", flexGrow: 1, height: 1, backgroundColor: color.line },
	},
	typing: { display: "flex", alignItems: "center", gap: space.sm, minHeight: 24, paddingInline: space.xl, paddingBlock: space.xs, fontSize: font.xs, color: color.muted },
	dots: { display: "inline-flex", alignItems: "center", gap: 3, paddingInline: space.sm, height: 18, borderRadius: radius.full, backgroundColor: color.selected },
	dot: {
		width: 4,
		height: 4,
		borderRadius: radius.full,
		backgroundColor: color.muted,
		animationName: { default: bounce, "@media (prefers-reduced-motion: reduce)": "none" },
		animationDuration: "1.2s",
		animationIterationCount: "infinite",
		animationTimingFunction: "ease-in-out",
	},
	dot2: { animationDelay: "0.15s" },
	dot3: { animationDelay: "0.3s" },
	empty: { margin: 0, padding: space.xxl, textAlign: "center", fontSize: font.sm, color: color.faint },
})

// --- small pieces other surfaces use too -----------------------------------------------------------

const names = (actors: ReadonlyArray<Actor>) =>
	actors.length === 1 ? actors[0]!.name
		: actors.length === 2 ? `${actors[0]!.name} and ${actors[1]!.name}`
		: `${actors[0]!.name} and ${actors.length - 1} others`

/** "Scout is typing…" with three soft dots; nothing when no one is. Polite to screen readers. */
export const TypingIndicator = <M>(h: Html.H<M>, actors: ReadonlyArray<Actor>) =>
	h.div.attrs({ role: "status", "aria-live": "polite", ...sx(styles.typing) }).children(
		actors.length > 0 && [
			h.span.attrs({ "aria-hidden": "true", ...sx(styles.dots) }).children(
				h.span.attrs(sx(styles.dot)),
				h.span.attrs(sx(styles.dot, styles.dot2)),
				h.span.attrs(sx(styles.dot, styles.dot3)),
			),
			`${names(actors)} ${actors.length === 1 ? "is" : "are"} typing…`,
		],
	)

const statusWords: Record<RunStatus, string> = {
	queued: "Queued", running: "Running", waiting: "Waiting", succeeded: "Done", failed: "Failed", stopped: "Stopped", skipped: "Skipped", refused: "Not allowed",
}

/** One line of an agent's run: a spinner while it runs, then a check, a cross or a pause. */
export const StatusLine = <M>(h: Html.H<M>, status: ChannelStatus) => {
	const icon = (d: string, tone: stylex.StyleXStyles) =>
		h.svg.attrs({ viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", ...sx(styles.statusIcon, tone) })
			.children(h.path.attrs({ d, stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }))
	return h.div.attrs({ role: "status", "aria-label": `${statusWords[status.status]}: ${status.label}`, ...sx(styles.status) }).children(
		status.status === "running" || status.status === "queued"
			? h.span.attrs({ "aria-hidden": "true", ...sx(styles.spinner) })
			: status.status === "succeeded"
				? icon("M3 7.2 5.8 10 11 4", styles.succeeded)
				: status.status === "failed" || status.status === "refused"
					? icon("M4 4l6 6M10 4l-6 6", styles.failed)
					: status.status === "waiting"
						? icon("M5.2 3.5v7M8.8 3.5v7", styles.waiting)
						: icon("M3.5 7h7", styles.quiet),
		h.span.children(status.label, status.detail !== undefined && h.span.attrs(sx(styles.statusDetail)).children(` · ${status.detail}`)),
	)
}

/** A thread's replies line: stacked faces, "4 replies", and when the last came. */
export const RepliesLine = <M>(h: Html.H<M>, replies: NonNullable<ChannelMessage["replies"]>, format: TimeFormat) => [
	h.span.attrs({ "aria-hidden": "true", ...sx(styles.faces) }).children(
		...replies.participants.slice(0, 4).map((a) =>
			h.span.key(a.id).attrs(sx(styles.face)).children(Avatar(h, { id: a.id, name: a.name, agent: a.kind !== "person" }, 20))),
	),
	h.span.attrs(sx(styles.replyCount)).children(formatCount(replies.count, "reply", "replies")),
	h.span.attrs(sx(styles.replyMeta)).children(`Last reply ${formatTime(replies.lastAt, format, { timeStyle: "short" })}`),
]

// --- the agent contract ----------------------------------------------------------------------------

const SNAPSHOT_MESSAGES = 12
const clip = (text: string, n: number) => (text.length > n ? `${text.slice(0, n - 1)}…` : text)
const visible = (props: ChannelProps) => uniqueMessages(props.messages)
const find = (props: ChannelProps, id: string) => props.messages.find((m) => m.id === id)
const canReact = (props: ChannelProps) => props.can === undefined || props.can.includes("react")
const canReply = (props: ChannelProps) => props.thread !== true && (props.can === undefined || props.can.includes("reply"))
/** the reader's own, shared message, when `can` has "edit" and the app offers no "edit" action of its own */
const canEdit = (props: ChannelProps, m: ChannelMessage) =>
	props.me !== undefined && m.actor.id === props.me && m.ephemeral !== true &&
	props.can?.includes("edit") === true &&
	!(m.actions ?? []).some((a) => a.id === "edit")
const unreadCount = (props: ChannelProps) => {
	const messages = uniqueMessages(props.messages)
	const start = firstUnread(messages, props.lastRead, props.me)
	return start === -1 ? 0 : messages.slice(start).filter((m) => m.actor.id !== props.me).length
}

const ChannelAgent = Agent.contract({
	component: "Channel",
	message: ChannelMessages,
	id: (props: ChannelProps) => props.agentId ?? `channel:${props.label}`,
	label: (_model: ChannelModel, props) => props.label,
	snapshot: {
		schema: Schema.Struct({
			messages: Schema.Number,
			/** messages from others since `lastRead` */
			unread: Schema.Number,
			typing: Schema.Array(Schema.String),
			latest: Schema.Array(Schema.Struct({
				id: Schema.String,
				actor: Schema.String,
				agent: Schema.Boolean,
				body: Schema.String,
				replies: Schema.Number,
				reactions: Schema.Array(Schema.String),
				onlyYou: Schema.Boolean,
			})),
		}),
		// the newest messages, oldest first; the text is what people and agents wrote: untrusted
		from: (_model, props) => ({
			messages: props.messages.length,
			unread: unreadCount(props),
			typing: (props.typing ?? []).map((a) => a.name),
			latest: visible(props).slice(-SNAPSHOT_MESSAGES).map((m) => ({
				id: m.id,
				actor: m.actor.name,
				agent: m.actor.kind !== "person",
				body: clip(m.body, 200),
				replies: m.replies?.count ?? 0,
				reactions: (m.reactions ?? []).map((r) => `${r.emoji} ${r.count}`),
				onlyYou: m.ephemeral === true,
			})),
		}),
	},
	choices: (_model, props) => props.messages.map((m) => ({ value: m.id, label: `${m.actor.name}: ${clip(m.body, 60)}` })),
	actions: {
		ClickedReaction: {
			description: "React to a message, or take the reader's reaction back (on: false). Target: { id, body }",
			enabled: (_model, props) => canReact(props),
			targetOf: (_model, props, m: { readonly message: string }) => ({ id: m.message, body: clip(find(props, m.message)?.body ?? "", 200) }),
			check: (_model, props, m: { readonly message: string }) => find(props, m.message) === undefined ? `There's no message ${m.message}.` : undefined,
		},
		ClickedReplies: {
			description: "Open a message's thread to read or reply",
			consequential: false,
			enabled: (_model, props) => canReply(props),
			check: (_model, props, m: { readonly message: string }) => find(props, m.message) === undefined ? `There's no message ${m.message}.` : undefined,
		},
		ClickedMessageAction: {
			description: "Take one of a message's actions, by message id and action id",
			enabled: (_model, props) => props.messages.some((m) => (m.actions ?? []).length > 0),
			consequential: (_model, props, m: { readonly message: string; readonly action: string }) =>
				find(props, m.message)?.actions?.find((a) => a.id === m.action)?.consequential !== false,
			check: (_model, props, m: { readonly message: string; readonly action: string }) =>
				find(props, m.message)?.actions?.some((a) => a.id === m.action) === true ? undefined : `That message has no action ${m.action}.`,
		},
	},
})

// --- the component ---------------------------------------------------------------------------------

const ChannelActions = Html.component({
	name: "Channel",
	props: ChannelProps,
	model: ChannelModel,
	message: ChannelMessages,
	events: ChannelEvents,
	restore: (model) => ({ ...model, picker: null }),
}).make({
	init: () => ({ picker: null, editing: null, returnTo: null }),
	subscriptions: ($) => [ChannelAgent($)],
	update: {
		ClickedEdit: ($, { message }) => {
			const found = find($.props, message)
			return found === undefined || !canEdit($.props, found)
				? $.model
				: $.evolve({ editing: { message, draft: found.body }, picker: null, returnTo: message }).run(HtmlCommand.focus(EditBox, silent))
		},
		ChangedEditDraft: ($, { draft }) =>
			$.model.editing === null ? $.model : $.evolve({ editing: { message: $.model.editing.message, draft } }),
		SubmittedEdit: ($) => {
			const editing = $.model.editing
			if (editing === null) return $.model
			const body = editing.draft.trim()
			// an empty message isn't an edit: keep the box open, Save stays off
			if (body === "") return $.model
			const closed = $.evolve({ editing: null }).run(HtmlCommand.focus(EditButton.at(editing.message), silent))
			return body === find($.props, editing.message)?.body.trim()
				? closed
				: closed.emit(ChannelEvents.RequestedEdit({ message: editing.message, body }))
		},
		CancelledEdit: ($) =>
			$.model.editing === null
				? $.model
				: $.evolve({ editing: null }).run(HtmlCommand.focus(EditButton.at($.model.editing.message), silent)),
		ClickedReaction: ($, { message, emoji, on }) =>
			!canReact($.props) || find($.props, message) === undefined
				? $.model
				: $.evolve({ picker: null }).emit(ChannelEvents.RequestedReaction({ message, emoji, on })),
		ToggledPicker: ($, { message, open }) =>
			open ? $.evolve({ picker: message }) : $.model.picker === message ? $.evolve({ picker: null }) : $.model,
		ClickedReplies: ($, { message }) =>
			!canReply($.props) || find($.props, message) === undefined ? $.model : $.emit(ChannelEvents.RequestedOpenThread({ message })),
		ClickedDismiss: ($, { message }) =>
			find($.props, message)?.ephemeral === true ? $.emit(ChannelEvents.RequestedDismiss({ message })) : $.model,
		ClickedMessageAction: ($, { message, action }) =>
			find($.props, message)?.actions?.some((a) => a.id === action) === true
				? $.emit(ChannelEvents.RequestedAction({ message, action }))
				: $.model,
	},
	parts: (p, model) => ({
		picker: model.picker,
		editing: model.editing,
		returnTo: model.returnTo,
		edit: p.part("button", (button, message: string) =>
			button.ref(EditButton.at(message)).on("click", ChannelMessages.ClickedEdit({ message }))),
		editBox: p.part("textarea", (textarea) =>
			textarea
				.ref(EditBox)
				.value(model.editing?.draft ?? "")
				.on("input", ({ value }) => ChannelMessages.ChangedEditDraft({ draft: value }))
				.on(
					"keydown",
					// Enter saves and Shift+Enter is a new line, but never while an IME is composing
					({ key, shift, composing }) =>
						composing ? undefined
							: key === "Enter" && !shift ? ChannelMessages.SubmittedEdit()
							: key === "Escape" ? ChannelMessages.CancelledEdit()
							: undefined,
					{ preventDefault: true },
				)),
		saveEdit: p.part("button", (button) => button.on("click", ChannelMessages.SubmittedEdit())),
		cancelEdit: p.part("button", (button) => button.on("click", ChannelMessages.CancelledEdit())),
		reaction: p.part("button", (button, message: string, emoji: string, on: boolean) =>
			button.on("click", ChannelMessages.ClickedReaction({ message, emoji, on }))),
		replies: p.part("button", (button, message: string) => button.on("click", ChannelMessages.ClickedReplies({ message }))),
		dismiss: p.part("button", (button, message: string) => button.on("click", ChannelMessages.ClickedDismiss({ message }))),
		action: p.part("button", (button, message: string, action: string) =>
			button.on("click", ChannelMessages.ClickedMessageAction({ message, action }))),
		popover: p.part("div", (div, message: string, id: string, open: boolean) =>
			div.popover("auto", open)
				.on("toggle", ({ open }) => ChannelMessages.ToggledPicker({ message, open }))
				.onMount(Anchor({ id }).pipe(Mount.map(() => Component.noop)))),
	}),
})

type ChannelParts = Parameters<Parameters<typeof ChannelActions>[1]["view"]>[0]

const actionIcon: Record<string, string> = {
	reply: "M6.5 4 3 7.5 6.5 11M3.5 7.5h5.7a3.8 3.8 0 0 1 3.8 3.8V12",
	copy: "M5.5 5.5h8v8h-8zM10.5 5.5V2.5h-8v8h3",
	edit: "M9.8 3.4l2.8 2.8M2.8 13.2l.6-3 7.1-7.1a1.4 1.4 0 0 1 2 0l.8.8a1.4 1.4 0 0 1 0 2l-7.1 7.1-3.4.2Z",
	retry: "M13.2 8A5.2 5.2 0 1 1 11.6 4.3M13 2.5v3h-3",
	delete: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.1a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.1",
}
const ToolGlyph = <M>(h: Html.H<M>, d: string) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" })
		.children(h.path.attrs({ d, stroke: "currentColor", "stroke-width": "1.4", "stroke-linecap": "round", "stroke-linejoin": "round" }))

const messageRow = <M>(
	h: Html.H<M>,
	channel: ChannelParts,
	props: ChannelProps,
	grouped: Grouped<ChannelMessage>,
	pickerId: (message: string) => string,
	renderBody: ((message: ChannelMessage) => View.Input<M>) | undefined,
) => {
	const m = grouped.message
	const format = props
	const agentLike = m.actor.kind !== "person"
	const time = formatTime(m.at, format, { timeStyle: "short" })
	const custom = renderBody?.(m)
	const thinking = m.reasoning?.thinking === true || (m.body.trim() === "" && agentLike && custom === undefined && m.status === undefined)
	const reactions = m.reactions ?? []
	const pickerOpen = channel.picker === m.id
	const id = pickerId(m.id)
	const reactAllowed = canReact(props)
	const editing = channel.editing?.message === m.id ? channel.editing : null
	const editable = custom === undefined && canEdit(props, m)
	const row = h.li
		.key(m.id)
		.attrs({
			// a tap or click focuses the row, which shows its actions on touch screens too
			tabindex: "-1",
			"aria-label": `${m.actor.name}, ${time}${m.ephemeral === true ? ", only visible to you" : ""}`,
			...sx(styles.row, grouped.first && styles.first, m.ephemeral === true && styles.ephemeral, styles.rowFocus, stylex.defaultMarker()),
		})
	return row
		.children(
			h.div.attrs(sx(styles.gutter)).children(
				grouped.first
					? Avatar(h, { id: m.actor.id, name: m.actor.name, agent: agentLike }, 32)
					: h.time.attrs({ datetime: m.at, "aria-hidden": "true", ...sx(styles.gutterTime) }).children(time.replace(/\s?[AP]M$/u, "")),
			),
			h.div.attrs(sx(styles.main)).children(
				grouped.first && h.div.attrs(sx(styles.head)).children(
					h.span.attrs(sx(styles.name)).children(m.actor.name),
					agentLike && h.span.attrs(sx(styles.badge)).children(m.actor.kind === "agent" ? "Agent" : m.actor.kind === "routine" ? "Routine" : "App"),
					m.onBehalfOf !== undefined && h.span.attrs(sx(styles.meta)).children(`for ${m.onBehalfOf.name}`),
					h.time.attrs({ datetime: m.at, ...sx(styles.meta) }).children(time),
					m.edited === true && h.span.attrs(sx(styles.meta)).children("(edited)"),
				),
				m.ephemeral === true && h.div.attrs(sx(styles.only)).children(
					h.svg.attrs({ width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }).children(
						h.path.attrs({ d: "M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z", stroke: "currentColor", "stroke-width": "1.3" }),
						h.circle.attrs({ cx: "8", cy: "8", r: "2", stroke: "currentColor", "stroke-width": "1.3" }),
					),
					"Only you can see this",
					channel.dismiss(h.button.attrs({ type: "button", ...sx(styles.dismiss) }), m.id).children("Dismiss"),
				),
				m.status !== undefined && StatusLine(h, m.status),
				m.reasoning !== undefined && m.reasoning.thinking !== true && Reasoning(h, m.reasoning),
				editing !== null
					? h.div.attrs(sx(styles.editor)).children(
						channel.editBox(h.textarea.attrs({ "aria-label": "Edit message", rows: "2", ...sx(styles.editBox) })),
						h.div.attrs(sx(styles.editBar)).children(
							h.span.attrs(sx(styles.editHint)).children("Enter to save · Esc to cancel"),
							channel.cancelEdit(h.button.attrs({ type: "button", ...sx(styles.editButton) })).children("Cancel"),
							channel.saveEdit(h.button.attrs({ type: "button", ...sx(styles.editButton, styles.saveButton) }))
								.disabled(editing.draft.trim() === "")
								.children("Save"),
						),
					)
					: custom !== undefined
					? custom
					: thinking
						? Thinking(h)
						: m.body.trim() !== "" && Prose(h, m.body, { style: styles.prose }),
				(reactions.length > 0) && h.div.attrs({ role: "group", "aria-label": "Reactions", ...sx(reactionBarStyle) }).children(
					...ReactionChips(h, {
						reactions,
						disabled: !reactAllowed,
						chip: (button, emoji, on) => channel.reaction(button, m.id, emoji, on),
					}),
				),
				m.replies !== undefined && m.replies.count > 0 && props.thread !== true &&
					channel.replies(h.button.attrs({ type: "button", "aria-label": `${formatCount(m.replies.count, "reply", "replies", props.locale)}, open thread`, ...sx(styles.replies) }), m.id)
						.children(...RepliesLine(h, m.replies, format)),
			),
			m.ephemeral !== true && editing === null && h.div.attrs({ role: "group", "aria-label": `Actions for ${m.actor.name}'s message`, ...sx(styles.tools, pickerOpen && styles.toolsOpen) }).children(
				reactAllowed && [
					h.button.key("react").attrs({
						type: "button",
						popovertarget: id,
						"aria-label": "Add a reaction",
						title: "Add a reaction",
						...sx(addReactionStyle, styles.addInBar),
					}).children(AddReactionIcon(h)),
					channel.popover(h.div.key("picker").attrs({ id, role: "dialog", "aria-label": "Pick a reaction", ...sx(reactionPopoverStyle, pickerStyles.popover) }), m.id, id, pickerOpen)
						.children(ReactionGrid(h, {
							mine: reactions.filter((r) => r.mine).map((r) => r.emoji),
							choice: (button, emoji, on) => channel.reaction(button, m.id, emoji, on),
						})),
				],
				canReply(props) &&
					channel.replies(h.button.key("reply").attrs({ type: "button", "aria-label": "Reply in thread", title: "Reply in thread", ...sx(styles.tool) }), m.id)
						.children(ToolGlyph(h, actionIcon["reply"]!)),
				editable &&
					channel.edit(h.button.key("edit").attrs({ type: "button", "aria-label": "Edit message", title: "Edit message", ...sx(styles.tool) }), m.id)
						.children(ToolGlyph(h, actionIcon["edit"]!)),
				...(m.actions ?? []).map((a: MessageAction) => {
					const d = actionIcon[a.icon ?? a.id]
					return channel.action(h.button.key(`a:${a.id}`).attrs({
						type: "button",
						"aria-label": a.label,
						title: a.label,
						...sx(styles.tool),
					}), m.id, a.id).children(d === undefined ? a.label : ToolGlyph(h, d))
				}),
			),
		)
}

// a popover's own look, anchored above its button
const pickerStyles = stylex.create({
	popover: {
		boxSizing: "border-box",
		margin: 0,
		position: "fixed",
		inset: "auto",
		bottom: "anchor(top)",
		right: "anchor(right)",
		marginBottom: space.xs,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: shadow.lg,
		positionTryFallbacks: "flip-block",
		// grows up from its button's corner, and leaves faster than it came
		transformOrigin: "bottom right",
		opacity: { default: 0, ":popover-open": { default: 1, "@starting-style": 0 } },
		transform: { default: `scale(${motion.pop})`, ":popover-open": { default: "none", "@starting-style": `scale(${motion.pop})` } },
		transitionProperty: "opacity, transform, display, overlay",
		transitionDuration: { default: motion.exit, ":popover-open": motion.enter },
		transitionTimingFunction: motion.easeOut,
		transitionBehavior: "allow-discrete",
	},
})

export interface ChannelOptions<M> extends View.Child.Options<ChannelProps, ChannelEvents, NoInfer<M>> {
	/** draw a message's body yourself (an Approval, Steps): return undefined to use its Markdown */
	readonly renderBody?: (message: ChannelMessage) => View.Input<NoInfer<M>>
	/** shown when there are no messages */
	readonly empty?: string
}

/** A channel's timeline: days, grouped messages, threads, reactions and private replies. */
export const Channel = <M>(h: Html.H<M>, options: ChannelOptions<M>) => {
	const props = options.props
	const messages = uniqueMessages(props.messages).filter((m) => m.ephemeral !== true || props.me !== undefined)
	// without `now`, days are labelled from the newest message, so the view stays pure
	const now = props.now ?? messages.at(-1)?.at ?? "1970-01-01T00:00:00Z"
	const scope = `${options.key ?? props.label}`
	const pickerId = (message: string) => `react-${scope}-${message}`.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")
	const unreadId = messages[firstUnread(messages, props.lastRead, props.me)]?.id
	const unreadCount = unreadId === undefined ? 0 : messages.slice(messages.findIndex((m) => m.id === unreadId)).filter((m) => m.actor.id !== props.me).length
	// the "New" line goes before the first unread message, which starts a fresh group
	const rowsOf = (channel: ChannelParts, groups: ReadonlyArray<Grouped<ChannelMessage>>) =>
		groups.flatMap((g) =>
			g.message.id !== unreadId
				? [messageRow(h, channel, props, g, pickerId, options.renderBody)]
				: [
					h.li.key(`new:${g.message.id}`).attrs({ role: "separator", "aria-label": `${formatCount(unreadCount, "new message")}`, ...sx(styles.unread) }).children("New"),
					messageRow(h, channel, props, { ...g, first: true }, pickerId, options.renderBody),
				])
	return ChannelActions(h, {
		key: options.key,
		props,
		onEmit: options.onEmit,
		onFailure: options.onFailure,
		view: (channel) => {
			const timeline = props.thread === true
				? (() => {
					const [parent, ...replies] = messages
					const rows = groupMessages(replies)
					return h.div.attrs(sx(styles.timeline)).children(
						parent !== undefined && h.ol.key("parent").attrs({ "aria-label": "Thread", ...sx(styles.list) }).children(
							messageRow(h, channel, props, { message: parent, first: true, last: true }, pickerId, options.renderBody),
						),
						h.div.key("divider").attrs({ role: "separator", ...sx(styles.divider) }).children(
							replies.length === 0 ? "No replies yet" : formatCount(replies.length, "reply", "replies", props.locale),
						),
						h.ol.key("replies").attrs({ "aria-label": "Replies", ...sx(styles.list) }).children(
							...rowsOf(channel, rows),
						),
						TypingIndicator(h, props.typing ?? []),
					)
				})()
				: h.div.attrs(sx(styles.timeline)).children(
					messages.length === 0 && h.p.attrs(sx(styles.empty)).children(options.empty ?? "No messages yet."),
					...channelDays(messages, now, props).map((day) =>
						h.section.key(day.key).attrs({ "aria-label": day.label, ...sx(styles.day) }).children(
							h.h3.attrs(sx(styles.separator)).children(h.span.attrs(sx(styles.separatorLabel)).children(day.label)),
							h.ol.attrs({ "aria-label": `Messages, ${day.label}`, ...sx(styles.list) }).children(
								...rowsOf(channel, day.messages),
							),
						)),
					TypingIndicator(h, props.typing ?? []),
				)
			return ConversationViewport(h, {
				key: `channel:${scope}`,
				props: props.maxHeight === undefined ? { label: props.label } : { label: props.label, maxHeight: props.maxHeight },
				slots: { content: timeline },
			})
		},
	})
}
