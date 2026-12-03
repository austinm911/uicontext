import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Actor } from "../domain/Actor.ts"
import { Avatar } from "../Glyph.ts"
import { Menu } from "../Menu.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, space } from "../tokens.stylex.ts"
import { ConversationIcon, ConversationKind, Presence } from "./ChannelSidebar.ts"

// K-CHANNEL-HEADER: the top of a conversation: its name and topic, who's in it (a few faces and the
// count), a button to start or join a call, and a menu with the reader's notification level (every
// message, mentions only, or nothing) and mute. Under it, tabs: Messages, Files and Pins with their
// counts. On a phone the topic and faces give way to a Back link and the call button.
//
//   ChannelHeader(h, { props: { name: "design-crit", kind: "public", topic, members: { total: 14, faces },
//     notify: "all", muted: false, tab: "messages", files: 12, pins: 2, call: null },
//     onEmit: { RequestedTab: ..., RequestedCall: ..., RequestedNotify: ..., RequestedMute: ..., RequestedMembers: ... } })

export const NotifyLevel = Schema.Literals(["all", "mentions", "nothing"])
export type NotifyLevel = typeof NotifyLevel.Type

export const ChannelTab = Schema.Literals(["messages", "files", "pins"])
export type ChannelTab = typeof ChannelTab.Type

export const ChannelHeaderProps = Schema.Struct({
	/** the channel's name without "#", or the person's name */
	name: Schema.String,
	kind: ConversationKind,
	/** the conversation's id: a DM's face is drawn from it */
	id: Schema.optional(Schema.String),
	topic: Schema.optional(Schema.String),
	/** a DM's person: whether they're here, and their status */
	presence: Schema.optional(Presence),
	status: Schema.optional(Schema.String),
	members: Schema.Struct({ total: Schema.Number, faces: Schema.Array(Actor) }),
	/** a call in this conversation: who's in it, and whether the reader is */
	call: Schema.NullOr(Schema.Struct({ people: Schema.Number, joined: Schema.Boolean })),
	notify: NotifyLevel,
	muted: Schema.Boolean,
	tab: ChannelTab,
	files: Schema.optional(Schema.Number),
	pins: Schema.optional(Schema.Number),
	/** a printed route: on a phone, the Back link that leads to the list */
	back: Schema.optional(Schema.String),
	agentId: Schema.optional(Schema.String),
})
export type ChannelHeaderProps = typeof ChannelHeaderProps.Type

const ChannelHeaderMessage = UiSchema.TaggedEnum({
	ClickedTab: { tab: ChannelTab },
	ClickedCall: {},
	ClickedMembers: {},
	PickedNotifyMenu: { value: Schema.String },
	ToggledNotifyMenu: { value: Schema.String, checked: Schema.Boolean },
	PickedNotifyLevel: { group: Schema.String, value: Schema.String },
})

export const ChannelHeaderEvents = UiSchema.TaggedEnum({
	RequestedTab: { tab: ChannelTab },
	/** start a call here, or join the one going on */
	RequestedCall: {},
	RequestedMembers: {},
	RequestedNotify: { level: NotifyLevel },
	RequestedMute: { muted: Schema.Boolean },
	/** copy the conversation's link */
	RequestedCopyLink: {},
})
export type ChannelHeaderEvents = typeof ChannelHeaderEvents.Type

const narrow = "@container (max-width: 560px)"

const styles = stylex.create({
	root: {
		containerType: "inline-size",
		display: "flex",
		flexDirection: "column",
		flexShrink: 0,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		backgroundColor: color.panel,
	},
	bar: { display: "flex", alignItems: "center", gap: space.md, minBlockSize: 52, paddingInline: { default: space.xl, [narrow]: space.md } },
	back: {
		display: { default: "none", [narrow]: "inline-grid" },
		placeItems: "center",
		flexShrink: 0,
		inlineSize: 40,
		blockSize: 40,
		marginInlineStart: `calc(-1 * ${space.sm})`,
		borderRadius: radius.md,
		color: color.fg,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	title: { display: "flex", alignItems: "center", gap: space.sm, minWidth: 0, flexShrink: 1 },
	name: { margin: 0, fontSize: font.lg, fontWeight: 650, letterSpacing: "-0.01em", color: color.fg, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	status: { flexShrink: 0, fontSize: font.base },
	topic: {
		display: { default: "block", [narrow]: "none" },
		minWidth: 0,
		flexShrink: 2,
		paddingInlineStart: space.md,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.line,
		color: color.muted,
		fontSize: font.sm,
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	actions: { display: "flex", alignItems: "center", gap: space.sm, flexShrink: 0, marginInlineStart: "auto" },
	pill: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.sm,
		blockSize: { default: 32, "@media (pointer: coarse)": 40 },
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.md,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		fontVariantNumeric: "tabular-nums",
		whiteSpace: "nowrap",
		cursor: "pointer",
		transform: { default: "none", ":active": "scale(0.97)" },
		transitionProperty: "background-color, transform",
		transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	members: { display: { default: "inline-flex", [narrow]: "none" } },
	callLive: { borderColor: color.success, color: color.success },
	faces: { display: "flex" },
	// three faces at a size their initials read at, each ringed in the bar's background
	face: { display: "grid", marginInlineStart: { default: -4, ":first-child": 0 }, borderRadius: radius.full, boxShadow: `0 0 0 2px ${color.panel}` },
	callLabel: { display: { default: "inline", [narrow]: "none" } },
	tabs: { display: "flex", gap: space.lg, paddingInline: { default: space.xl, [narrow]: space.md }, overflowX: "auto", scrollbarWidth: "none" },
	tab: {
		position: "relative",
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		blockSize: { default: 36, "@media (pointer: coarse)": 40 },
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		whiteSpace: "nowrap",
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		"::after": {
			content: "''",
			position: "absolute",
			insetInline: 0,
			insetBlockEnd: -1,
			blockSize: 2,
			borderRadius: radius.full,
			backgroundColor: "transparent",
		},
	},
	tabOn: { color: color.fg, "::after": { content: "''", position: "absolute", insetInline: 0, insetBlockEnd: -1, blockSize: 2, borderRadius: radius.full, backgroundColor: color.fg } },
	tabCount: { color: color.faint, fontVariantNumeric: "tabular-nums" },
	icon: { flexShrink: 0 },
})

const callIcon = "M4 13v-1a8 8 0 0 1 16 0v1M4 13v3a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Zm16 0v3a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Z"
const Icon = <M>(h: Html.H<M>, d: string, size = 16) =>
	h.svg.attrs({ width: String(size), height: String(size), viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "1.7",
		"stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", ...sx(styles.icon) }).children(h.path.attrs({ d }))

const count = (n: number) => new Intl.NumberFormat().format(n)
const tabLabels: Record<ChannelTab, string> = { messages: "Messages", files: "Files", pins: "Pins" }

const HeaderAgent = Agent.contract({
	component: "ChannelHeader",
	message: ChannelHeaderMessage,
	id: (props: ChannelHeaderProps) => props.agentId ?? `channel-header:${props.name}`,
	label: (_model: null, props) => props.name,
	snapshot: {
		schema: Schema.Struct({ tab: Schema.String, notify: Schema.String, muted: Schema.Boolean, members: Schema.Number, call: Schema.NullOr(Schema.Number) }),
		from: (_model, props) => ({ tab: props.tab, notify: props.notify, muted: props.muted, members: props.members.total, call: props.call?.people ?? null }),
	},
	actions: {
		ClickedTab: { description: "Show the conversation's messages, files or pins", consequential: false },
		ClickedCall: { description: "Start a call in this conversation, or join the one going on" },
		PickedNotifyLevel: { description: "Set notifications: group \"notify\", value all, mentions or nothing", consequential: false },
	},
})

export const ChannelHeader = Html.component({
	name: "ChannelHeader",
	props: ChannelHeaderProps,
	model: Schema.Null,
	message: ChannelHeaderMessage,
	events: ChannelHeaderEvents,
}).make({
	init: () => null,
	subscriptions: ($) => [HeaderAgent($)],
	update: {
		ClickedTab: ($, { tab }) => (tab === $.props.tab ? $.model : $.emit(ChannelHeaderEvents.RequestedTab({ tab }))),
		ClickedCall: ($) => $.emit(ChannelHeaderEvents.RequestedCall()),
		ClickedMembers: ($) => $.emit(ChannelHeaderEvents.RequestedMembers()),
		PickedNotifyMenu: ($, { value }) => (value === "copy-link" ? $.emit(ChannelHeaderEvents.RequestedCopyLink()) : $.model),
		ToggledNotifyMenu: ($, { value, checked }) => (value === "mute" ? $.emit(ChannelHeaderEvents.RequestedMute({ muted: checked })) : $.model),
		PickedNotifyLevel: ($, { value }) => {
			const level = NotifyLevel.literals.find((l) => l === value)
			return level === undefined || level === $.props.notify ? $.model : $.emit(ChannelHeaderEvents.RequestedNotify({ level }))
		},
	},
	view: (h) => {
		const props = h.props
		const isChannel = props.kind === "public" || props.kind === "private"
		const tabs: ReadonlyArray<ChannelTab> = ["messages", "files", "pins"]
		return h.header.attrs(sx(styles.root)).children(
			h.div.attrs(sx(styles.bar)).children(
				props.back !== undefined && h.a.attrs({ href: props.back, "aria-label": "Back", ...sx(styles.back) })
					.children(Icon(h, "M15 5 8 12l7 7", 20)),
				h.div.attrs(sx(styles.title)).children(
					ConversationIcon(h, { id: props.id ?? props.name, name: props.name, kind: props.kind, presence: props.presence }),
					h.h2.attrs(sx(styles.name)).children(props.name),
					props.status !== undefined && h.span.attrs({ "aria-hidden": "true", ...sx(styles.status) }).children(props.status),
				),
				props.topic !== undefined && props.topic !== "" && h.p.attrs({ title: props.topic, ...sx(styles.topic) }).children(props.topic),
				h.div.attrs(sx(styles.actions)).children(
					isChannel && h.button.attrs({ type: "button", "aria-label": `${count(props.members.total)} ${props.members.total === 1 ? "member" : "members"}`, ...sx(styles.pill, styles.members) })
						.on("click", ChannelHeaderMessage.ClickedMembers())
						.children(
							h.span.attrs({ "aria-hidden": "true", ...sx(styles.faces) }).children(
								...props.members.faces.slice(0, 3).map((a) => h.span.key(a.id).attrs(sx(styles.face)).children(Avatar(h, { id: a.id, name: a.name, agent: a.kind !== "person" }, 24))),
							),
							h.span.attrs({ "aria-hidden": "true" }).children(count(props.members.total)),
						),
					h.button.attrs({
						type: "button",
						"aria-label": props.call === null ? "Call" : props.call.joined ? "In call" : `Join, ${props.call.people} in the call`,
						title: props.call === null ? "Start a call" : undefined,
						...sx(styles.pill, props.call !== null && styles.callLive),
					}).on("click", ChannelHeaderMessage.ClickedCall()).children(
						Icon(h, callIcon),
						props.call !== null && h.span.attrs({ "aria-hidden": "true" }).children(props.call.joined ? "In call" : `Join · ${props.call.people}`),
						props.call === null && h.span.attrs({ "aria-hidden": "true", ...sx(styles.callLabel) }).children("Call"),
					),
					Menu(h, {
						props: {
							label: "Conversation options",
							iconOnly: true,
							emphasis: "ghost",
							align: "end",
							entries: [
								{ _tag: "Radio", group: "notify", label: "Notify me about", value: props.notify, options: [
									{ value: "all", label: "Every new message" },
									{ value: "mentions", label: "Mentions only" },
									{ value: "nothing", label: "Nothing" },
								] },
								{ _tag: "Separator" },
								{ _tag: "Checkbox", value: "mute", label: "Mute", checked: props.muted },
								{ _tag: "Item", value: "copy-link", label: "Copy link" },
							],
						},
						onEmit: {
							Picked: ({ value }) => ChannelHeaderMessage.PickedNotifyMenu({ value }),
							Toggled: ({ value, checked }) => ChannelHeaderMessage.ToggledNotifyMenu({ value, checked }),
							PickedRadio: ({ group, value }) => ChannelHeaderMessage.PickedNotifyLevel({ group, value }),
						},
					}),
				),
			),
			h.div.attrs({ role: "tablist", "aria-label": "Views", ...sx(styles.tabs) }).children(
				...tabs.map((tab) => {
					const n = tab === "files" ? props.files : tab === "pins" ? props.pins : undefined
					return h.button.key(tab).attrs({
						type: "button",
						role: "tab",
						"aria-selected": String(tab === props.tab),
						...sx(styles.tab, tab === props.tab && styles.tabOn),
					}).on("click", ChannelHeaderMessage.ClickedTab({ tab })).children(
						tabLabels[tab],
						n !== undefined && n > 0 && h.span.attrs(sx(styles.tabCount)).children(count(n)),
					)
				}),
			),
		)
	},
})
