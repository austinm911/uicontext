import { UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Actor } from "../domain/Actor.ts"
import { Message } from "../domain/Message.ts"
import { formatTime, type TimeFormat } from "../domain/Time.ts"
import { Avatar } from "../Glyph.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { Prose } from "./Prose.ts"
import { Reasoning, Thinking } from "./Stream.ts"

// K-THREAD: messages from people and agents, in order, with who wrote each, edits, and attribution
// ("on behalf of Ada"). Messages are the domain's Message: an `actor`, a Markdown `body` and an ISO
// `at`, formatted here with `locale` and `timeZone`. The app passes the messages as data; a message still being written can be a
// Stream placed as the last item with `pending`.
//
// The reader's own messages (`me`) are right-aligned bubbles with no header: they know who wrote
// them. Everyone else's open with one compact line (avatar, name, time) over the body. Consecutive
// messages from one actor within five minutes form a group and share that line. An agent message
// with no body yet shows a shimmering "Thinking…", and its reasoning folds into "Thought for 12s".
//
// Two forms. `Thread` is a view function for a read-only thread. `ThreadView` is a component for a
// thread whose messages have actions (Copy, Retry, Edit, React, Delete): each message lists its own
// `actions`, shown as an icon bar that fades in on hover and on keyboard focus (always on touch
// screens), and a click reports `RequestedAction { message, action }`; the app decides. Agents see
// the latest messages and take an action through `ClickedMessageAction`, consequential by default,
// naming the message it applies to.

/** The icons the action bar knows; an action without one shows its label. */
export const MessageActionIcon = Schema.Literals(["copy", "retry", "edit", "react", "reply", "delete", "more"])
export type MessageActionIcon = typeof MessageActionIcon.Type

export const MessageAction = Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	tone: Schema.optional(Schema.Literals(["neutral", "danger"])),
	/** an agent taking it asks the person first; true unless it changes nothing (Copy) */
	consequential: Schema.optional(Schema.Boolean),
	/** the bar's icon; actions with a known id (copy, retry, edit, react, reply, delete) get theirs */
	icon: Schema.optional(MessageActionIcon),
})
export type MessageAction = typeof MessageAction.Type

/** A thread message: the domain's Message (actor, body, ISO `at`), plus what the viewer may do to it. */
export const ThreadMessage = Schema.Struct({
	...Message.fields,
	/** what the viewer may do to this message (ThreadView only) */
	actions: Schema.optional(Schema.Array(MessageAction)),
	/** an agent's reasoning: "Thought for 12s", collapsed, above the reply; `thinking` while it still thinks */
	reasoning: Schema.optional(Schema.Struct({
		text: Schema.optional(Schema.String),
		seconds: Schema.optional(Schema.Number),
		thinking: Schema.optional(Schema.Boolean),
	})),
})
export type ThreadMessage = typeof ThreadMessage.Type

// --- grouping --------------------------------------------------------------------------------------

/** Messages from one actor closer together than this read as one turn. */
export const GROUP_WINDOW_MS = 5 * 60 * 1000

/** A message's place in its group: the first carries the header, the last ends the group's spacing. */
export interface Grouped<T> {
	readonly message: T
	readonly first: boolean
	readonly last: boolean
}

const sameDay = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/**
 * Whether `next` continues `previous`'s group: the same actor (and the same person it acts for),
 * on the same day, within `windowMs` of the message before it. A timestamp that isn't a date never
 * groups.
 */
export const continuesGroup = (
	previous: Pick<ThreadMessage, "actor" | "at" | "onBehalfOf">,
	next: Pick<ThreadMessage, "actor" | "at" | "onBehalfOf">,
	windowMs = GROUP_WINDOW_MS,
) => {
	if (previous.actor.id !== next.actor.id || previous.onBehalfOf?.id !== next.onBehalfOf?.id) return false
	const a = new Date(previous.at)
	const b = new Date(next.at)
	if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false
	const gap = b.getTime() - a.getTime()
	return gap >= 0 && gap <= windowMs && sameDay(a, b)
}

/** Messages in order, each marked first or last in its group of consecutive messages from one actor. */
export const groupMessages = <T extends Pick<ThreadMessage, "actor" | "at" | "onBehalfOf">>(
	messages: ReadonlyArray<T>,
	windowMs = GROUP_WINDOW_MS,
): ReadonlyArray<Grouped<T>> =>
	messages.map((message, i) => ({
		message,
		first: i === 0 || !continuesGroup(messages[i - 1]!, message, windowMs),
		last: i === messages.length - 1 || !continuesGroup(message, messages[i + 1]!, windowMs),
	}))

// --- styles ----------------------------------------------------------------------------------------

const messageEnter = stylex.keyframes({ from: { opacity: 0, transform: "translateY(4px)" } })

// 16px line-art icons for the action bar, drawn as masks so they take the button's color
const icons = stylex.create({
	copy: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Crect%20x%3D%275.5%27%20y%3D%275.5%27%20width%3D%278%27%20height%3D%278%27%20rx%3D%271.8%27%2F%3E%3Cpath%20d%3D%27M10.5%205.5V4.3a1.8%201.8%200%200%200-1.8-1.8H4.3a1.8%201.8%200%200%200-1.8%201.8v4.4a1.8%201.8%200%200%200%201.8%201.8h1.2%27%2F%3E%3C%2Fsvg%3E")' } },
	retry: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M13.2%208A5.2%205.2%200%201%201%2011.6%204.3%27%2F%3E%3Cpath%20d%3D%27M13%202.5v3h-3%27%2F%3E%3C%2Fsvg%3E")' } },
	edit: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M9.8%203.4l2.8%202.8M2.8%2013.2l.6-3%207.1-7.1a1.4%201.4%200%200%201%202%200l.8.8a1.4%201.4%200%200%201%200%202l-7.1%207.1-3.4.2Z%27%2F%3E%3C%2Fsvg%3E")' } },
	react: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Ccircle%20cx%3D%278%27%20cy%3D%278%27%20r%3D%275.6%27%2F%3E%3Cpath%20d%3D%27M5.7%209.4a2.8%202.8%200%200%200%204.6%200M6%206.4h.01M10%206.4h.01%27%2F%3E%3C%2Fsvg%3E")' } },
	reply: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M6.5%204%203%207.5%206.5%2011%27%2F%3E%3Cpath%20d%3D%27M3.5%207.5h5.7a3.8%203.8%200%200%201%203.8%203.8V12%27%2F%3E%3C%2Fsvg%3E")' } },
	delete: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%204.5h10M6.5%204.5V3h3v1.5M4.5%204.5l.6%208.1a1%201%200%200%200%201%20.9h3.8a1%201%200%200%200%201-.9l.6-8.1%27%2F%3E%3C%2Fsvg%3E")' } },
	more: { "::before": { maskImage: 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%208h.01M8%208h.01M12%208h.01%27%20stroke-width%3D%272.2%27%2F%3E%3C%2Fsvg%3E")' } },
})
const iconOf = (action: MessageAction): MessageActionIcon | undefined =>
	action.icon ?? (Schema.is(MessageActionIcon)(action.id) ? action.id : undefined)

const styles = stylex.create({
	thread: { display: "flex", flexDirection: "column", margin: 0, padding: 0, listStyle: "none" },
	// a new message settles in with a short fade and rise
	message: {
		position: "relative",
		display: "flex",
		flexDirection: "column",
		gap: space.xs,
		minWidth: 0,
		paddingBlock: 2,
		animationName: { default: messageEnter, "@media (prefers-reduced-motion: reduce)": "none" },
		animationDuration: "200ms",
		animationTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
	},
	// space between groups; messages inside a group sit close
	groupStart: { marginBlockStart: { default: space.xl, ":first-child": 0 } },
	mineRow: { alignItems: "flex-end" },
	head: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		minWidth: 0,
		minHeight: 20,
		fontSize: font.sm,
		lineHeight: "20px",
	},
	name: { fontWeight: 600, color: color.fg, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
	meta: { color: color.faint, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	// the reading size: a touch larger than the interface around it
	prose: { fontSize: 15, lineHeight: 1.6 },
	body: { display: "flex", flexDirection: "column", gap: space.sm, minWidth: 0 },
	// the reader's own words: a soft bubble with even corners, no tail
	mine: {
		boxSizing: "border-box",
		maxWidth: "min(85%, 34rem)",
		paddingBlock: 10,
		paddingInline: 16,
		borderRadius: 20,
		backgroundColor: color.selected,
		color: color.fg,
	},
	// a floating bar at the message's top edge; it fades in while the message is hovered or focused
	tools: {
		position: "absolute",
		insetBlockStart: -6,
		insetInlineEnd: 0,
		zIndex: 1,
		display: "flex",
		alignItems: "center",
		gap: 1,
		padding: 2,
		borderRadius: radius.md,
		backgroundColor: color.overlay,
		boxShadow: shadow.md,
		opacity: {
			default: 0,
			":focus-within": 1,
			[stylex.when.ancestor(":hover")]: 1,
			"@media (hover: none)": 1,
		},
		transform: {
			default: "translateY(2px)",
			":focus-within": "none",
			[stylex.when.ancestor(":hover")]: "none",
			"@media (hover: none)": "none",
		},
		pointerEvents: { default: "none", ":focus-within": "auto", [stylex.when.ancestor(":hover")]: "auto", "@media (hover: none)": "auto" },
		transitionProperty: "opacity, transform",
		transitionDuration: motion.base,
		transitionTimingFunction: motion.ease,
	},
	// on touch screens the bar sits under the message instead of floating over the one above
	toolsTouch: {
		position: { default: "absolute", "@media (hover: none)": "static" },
		boxShadow: { default: shadow.md, "@media (hover: none)": "none" },
		backgroundColor: { default: color.overlay, "@media (hover: none)": "transparent" },
		alignSelf: { default: "auto", "@media (hover: none)": "flex-start" },
	},
	// beside the reader's bubble, in the empty space to its left
	mineTools: { position: "static", flexShrink: 0, boxShadow: "none", backgroundColor: "transparent" },
	mineLine: { display: "flex", flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-start", gap: space.xs, width: "100%", minWidth: 0 },
	tool: {
		boxSizing: "border-box",
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		height: 28,
		minWidth: 28,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg },
		fontFamily: "inherit",
		fontSize: font.xs,
		fontWeight: 500,
		cursor: "pointer",
		transitionProperty: "background-color, color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	// an icon button: the label stays the button's text (its accessible name), drawn at size zero
	iconTool: {
		width: 28,
		paddingInline: 0,
		fontSize: 0,
		"::before": {
			content: "''",
			display: "block",
			width: 16,
			height: 16,
			backgroundColor: "currentColor",
			maskSize: "16px 16px",
			maskRepeat: "no-repeat",
			maskPosition: "center",
		},
	},
	danger: { color: { default: color.muted, ":hover": color.danger, ":focus-visible": color.danger } },
	pendingBody: { minHeight: 24 },
})

/** A message's time as the reader reads it: the time of day, in their locale and time zone. */
const timeOf = (at: string, format: TimeFormat) => formatTime(at, format, { timeStyle: "short" })

/** The compact line over a group: avatar, name, who it's for, and the time. */
const header = <M>(h: Html.H<M>, actor: Actor, m: Pick<ThreadMessage, "at" | "onBehalfOf" | "edited"> | null, format: TimeFormat) =>
	h.div.attrs(sx(styles.head)).children(
		Avatar(h, { id: actor.id, name: actor.name, agent: actor.kind !== "person" }, 20),
		h.span.attrs(sx(styles.name)).children(actor.name),
		m?.onBehalfOf !== undefined && h.span.attrs(sx(styles.meta)).children(`for ${m.onBehalfOf.name}`),
		m !== null && h.time.attrs({ datetime: m.at, ...sx(styles.meta) }).children(timeOf(m.at, format)),
		m?.edited === true && h.span.attrs(sx(styles.meta)).children("edited"),
	)

/** A message's own content: reasoning, then the reply; "Thinking…" while an agent has nothing yet. */
const content = <M, R = never>(h: Html.H<M>, m: ThreadMessage, body?: View.Input<M, R>) => {
	const thinking = m.reasoning?.thinking === true || (m.body.trim() === "" && m.actor.kind !== "person" && body === undefined)
	return [
		m.reasoning !== undefined && m.reasoning.thinking !== true && Reasoning(h, m.reasoning),
		thinking ? Thinking(h) : (body ?? Prose(h, m.body, { style: styles.prose })),
	]
}

const row = <M, R = never>(
	h: Html.H<M>,
	grouped: Grouped<ThreadMessage>,
	me: string | undefined,
	format: TimeFormat,
	tools: View.Input<M>,
	body?: View.Input<M, R>,
) => {
	const m = grouped.message
	const mine = me !== undefined && m.actor.id === me
	return h.li
		.key(m.id)
		.attrs({
			"aria-label": grouped.first || mine ? undefined : `${m.actor.name}, ${timeOf(m.at, format)}`,
			...sx(styles.message, grouped.first && styles.groupStart, mine && styles.mineRow, stylex.defaultMarker()),
		})
		.children(
			!mine && grouped.first && header(h, m.actor, m, format),
			mine
				? h.div.attrs(sx(styles.mineLine)).children(h.div.attrs(sx(styles.mine)).children(...content(h, m, body)), tools)
				: h.div.attrs(sx(styles.body)).children(...content(h, m, body)),
			!mine && tools,
		)
}

const pendingRow = <M, P>(h: Html.H<M>, actor: Actor, children: View.Input<M, P>, format: TimeFormat) =>
	h.li
		.key("pending")
		.attrs(sx(styles.message, styles.groupStart))
		.children(header(h, actor, null, format), h.div.attrs(sx(styles.body, styles.pendingBody)).children(children))

const threadList = <M, R = never, P = never>(
	h: Html.H<M>,
	label: string | undefined,
	rows: View.Children<M, R>,
	pendingActor: Actor | undefined,
	pending: View.Input<M, P>,
	format: TimeFormat = {},
) =>
	h.ol.attrs({ "aria-label": label ?? "Messages", ...sx(styles.thread) }).children(
		rows,
		pendingActor !== undefined && pendingRow(h, pendingActor, pending, format),
	)

/** A read-only thread. Messages' `actions` are ignored here; use `ThreadView` for them. */
export const Thread = <M, P extends View.Children<M> = []>(
	h: Html.H<M>,
	options: {
		/** the messages to show, oldest first */
		readonly messages: ReadonlyArray<ThreadMessage>
		/** the signed-in person's id: their messages are right-aligned bubbles */
		readonly me?: string
		/** something still arriving (a Stream), shown last under its actor */
		readonly pending?: { readonly actor: Actor; readonly children: P }
		/** the list's accessible name; "Messages" by default */
		readonly label?: string
		/** formats each message's ISO `at`; the reader's own when left out */
		readonly locale?: string
		/** the time zone for message times; the reader's own when left out */
		readonly timeZone?: string
	},
) => {
	const format = { locale: options.locale, timeZone: options.timeZone }
	return h.ol
		.attrs({ "aria-label": options.label ?? "Messages", ...sx(styles.thread) })
		.children(
			...groupMessages(options.messages).map((g) => row(h, g, options.me, format, false)),
			options.pending !== undefined &&
				h.li
					.key("pending")
					.attrs(sx(styles.message, styles.groupStart))
					.children(
						header(h, options.pending.actor, null, format),
						h.div.attrs(sx(styles.body, styles.pendingBody)).children(options.pending.children),
					),
		)
}

// --- ThreadView: a thread with per-message actions -------------------------------------------------

export const ThreadViewProps = Schema.Struct({
	/** the messages to show, oldest first */
	messages: Schema.Array(ThreadMessage),
	/** the signed-in person's id: their messages are right-aligned bubbles */
	me: Schema.optional(Schema.String),
	/** the list's accessible name; "Messages" by default */
	label: Schema.optional(Schema.String),
	/** who writes what's in the `pending` slot (a Stream); the slot shows only with an actor */
	pendingActor: Schema.optional(Actor),
	/** the id agents see this thread by; derived from `label` when left out */
	agentId: Schema.optional(Schema.String),
	/** formats each message's ISO `at`; the reader's own when left out */
	locale: Schema.optional(Schema.String),
	/** the time zone for message times; the reader's own when left out */
	timeZone: Schema.optional(Schema.String),
})
export type ThreadViewProps = typeof ThreadViewProps.Type

const ThreadViewModel = Schema.Struct({})
type ThreadViewModel = typeof ThreadViewModel.Type

export const ThreadViewMessage = UiSchema.TaggedEnum({
	ClickedMessageAction: { message: Schema.String, action: Schema.String },
})

export const ThreadViewEvents = UiSchema.TaggedEnum({
	/** the person picked an action on a message, such as Copy or Retry */
	RequestedAction: { message: Schema.String, action: Schema.String },
})

const SNAPSHOT_MESSAGES = 10
const SNAPSHOT_TEXT = 200
const clip = (text: string, n: number) => (text.length > n ? `${text.slice(0, n - 1)}…` : text)

const messageOf = (props: ThreadViewProps, id: string) => props.messages.find((m) => m.id === id)
const actionOf = (props: ThreadViewProps, message: string, action: string) =>
	messageOf(props, message)?.actions?.find((a) => a.id === action)

const ThreadViewAgent = Agent.contract({
	component: "Thread",
	message: ThreadViewMessage,
	id: (props: ThreadViewProps) => props.agentId ?? `thread:${props.label ?? "Messages"}`,
	label: (_model: ThreadViewModel, props) => props.label ?? "Messages",
	snapshot: {
		schema: Schema.Struct({
			messages: Schema.Number,
			latest: Schema.Array(
				Schema.Struct({
					id: Schema.String,
					actor: Schema.String,
					agent: Schema.Boolean,
					body: Schema.String,
					actions: Schema.Array(Schema.String),
				}),
			),
		}),
		// the newest messages, oldest first; the text is what people and agents wrote: untrusted
		from: (_model, props) => ({
			messages: props.messages.length,
			latest: props.messages.slice(-SNAPSHOT_MESSAGES).map((m) => ({
				id: m.id,
				actor: m.actor.name,
				agent: m.actor.kind !== "person",
				body: clip(m.body, SNAPSHOT_TEXT),
				actions: (m.actions ?? []).map((a) => a.id),
			})),
		}),
	},
	choices: (_model, props) =>
		props.messages.map((m) => ({ value: m.id, label: `${m.actor.name}: ${clip(m.body, 60)}` })),
	actions: {
		ClickedMessageAction: {
			description: "Take one of a message's actions (see its actions), by message id and action id. Target: { id, actor, body }",
			enabled: (_model, props) => props.messages.some((m) => (m.actions ?? []).length > 0),
			consequential: (_model, props, m: { readonly message: string; readonly action: string }) =>
				actionOf(props, m.message, m.action)?.consequential !== false,
			targetOf: (_model, props, m: { readonly message: string }) => {
				const found = messageOf(props, m.message)
				return { id: m.message, actor: found?.actor.name ?? null, body: found === undefined ? null : clip(found.body, SNAPSHOT_TEXT) }
			},
			check: (_model, props, m: { readonly message: string; readonly action: string }) =>
				messageOf(props, m.message) === undefined
					? `There's no message ${m.message}.`
					: actionOf(props, m.message, m.action) === undefined
						? `That message has no action ${m.action}.`
						: undefined,
		},
	},
})

const threadDefinition = {
	props: ThreadViewProps,
	model: ThreadViewModel,
	message: ThreadViewMessage,
	events: ThreadViewEvents,
}

const ThreadActionsDefinition = Html.component({ name: "ThreadActions", ...threadDefinition })
const threadBehavior = {
	init: () => ({}),
	subscriptions: ThreadActionsDefinition.subscriptions(($) => [ThreadViewAgent($)]),
	update: ThreadActionsDefinition.update({
		ClickedMessageAction: ($, { message, action }) =>
			actionOf($.props, message, action) === undefined
				? $.model
				: $.emit(ThreadViewEvents.RequestedAction({ message, action })),
	}),
}

type ActionButton<M> = Html.Element<M, never, Html.Events, HTMLButtonElement, "button">

const messageTools = <M>(
	h: Html.H<M>,
	m: ThreadMessage,
	bind: (button: ActionButton<M>, action: string) => ActionButton<M>,
	mine = false,
) => {
	const actions = m.actions ?? []
	return actions.length > 0 && h.span
		.attrs({ role: "group", "aria-label": `Actions for ${m.actor.name}'s message`, ...sx(styles.tools, styles.toolsTouch, mine && styles.mineTools) })
		.children(...actions.map((a) => {
			const glyph = iconOf(a)
			return bind(
				h.button.key(a.id).attrs({
					type: "button",
					title: glyph === undefined ? undefined : a.label,
					...sx(styles.tool, glyph !== undefined && styles.iconTool, glyph !== undefined && icons[glyph], a.tone === "danger" && styles.danger),
				}),
				a.id,
			).children(a.label)
		}))
}

/** A thread whose messages have actions. */
export const ThreadView = Html.component({
	name: "ThreadView",
	...threadDefinition,
	slots: ["pending"],
}).make({
	...threadBehavior,
	view: (h) => threadList(
		h,
		h.props.label,
		groupMessages(h.props.messages).map((g) => row(h, g, h.props.me, h.props, messageTools(h, g.message, (button, action) =>
			button.on("click", ThreadViewMessage.ClickedMessageAction({ message: g.message.id, action })),
		g.message.actor.id === h.props.me))),
		h.props.pendingActor,
		h.slots.pending,
		h.props,
	),
})

const ThreadActions = ThreadActionsDefinition.make({
	...threadBehavior,
	parts: (p) => ({
		action: p.part("button", (button, message: string, action: string) =>
			button.on("click", ThreadViewMessage.ClickedMessageAction({ message, action })),
		),
	}),
})

/**
 * A thread with caller-rendered bodies. Look up each body by `message.id` and key any child
 * components with that ID. Return `undefined` from `renderBody` to use the message's Prose.
 * The caller owns the rendered content and its events. Thread owns the message actions.
 */
export const ThreadViewWithBodies = <M, R = never, P = never>(
	h: Html.H<M>,
	options: View.Child.Options<ThreadViewProps, typeof ThreadViewEvents.Type, NoInfer<M>> & {
		/** draws a message's body; return `undefined` to show its text as Markdown */
		readonly renderBody: (message: ThreadMessage) => View.Input<NoInfer<M>, R>
		/** `pending`: what's still arriving, such as a Stream, shown under `pendingActor` */
		readonly slots?: { readonly pending?: View.Input<NoInfer<M>, P> }
	},
) => ThreadActions(h, {
	key: options.key,
	props: options.props,
	onEmit: options.onEmit,
	onFailure: options.onFailure,
	view: (parts) => threadList(
		h,
		options.props.label,
		groupMessages(options.props.messages).map((g) => row(
			h, g, options.props.me, options.props,
			messageTools(h, g.message, (button, action) => parts.action(button, g.message.id, action), g.message.actor.id === options.props.me),
			options.renderBody(g.message),
		)),
		options.props.pendingActor,
		options.slots?.pending ?? Thinking(h),
		options.props,
	),
})
