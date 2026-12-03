import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { Avatar, type Glyph } from "../../Glyph.ts"
import { Call, CallLayout } from "../../kit/Call.ts"
import { ChannelSidebar, PresenceDot, type SidebarSection } from "../../kit/ChannelSidebar.ts"
import { type CommandItem, CommandMenu } from "../../kit/CommandMenu.ts"
import { Empty, Skeleton } from "../../kit/States.ts"
import { type RailPlace, RailIconView, TabBar, WorkspaceRail } from "../../kit/WorkspaceRail.ts"
import { Popover } from "../../Popover.ts"
import { sx } from "../../Sx.ts"
import { color, font, motion, radius, space } from "../../tokens.stylex.ts"
import { clock, clockStart, timeZone } from "../shared/clock.ts"
import { followLinks } from "../shared/links.ts"
import { StatusPanel } from "./components/StatusPanel.ts"
import { type Conversation, MeTag, WorkspaceTag } from "./domain/Chat.ts"
import { ActivityPage } from "./pages/activity/ActivityPage.ts"
import { ConversationPage } from "./pages/conversations/ConversationPage.ts"
import { SearchPage } from "./pages/search/SearchPage.ts"
import { GetWorkspace } from "./queries/GetWorkspace.ts"
import { activityHref, conversationHref, dmsHref, homeHref, searchHref, TeamChatRoute, youHref } from "./routes.ts"
import { Chat, ChatLive } from "./services/Chat.ts"

// The team chat's root: the far-edge rail, the conversation list, and the open conversation. On a
// phone it's one screen at a time with tabs along the bottom (Home, DMs, Activity, You); a
// conversation and a thread are screens of their own. Mod+K jumps to any conversation or person,
// Alt+Up and Alt+Down walk the list. It owns the `Chat` service's lifetime, so every page shares one
// workspace. `TeamChatApp` reads the route from the Router you provide (main.ts provides the
// browser's); `TeamChat` brings its own in-memory Router, for mounting inside another page.

export const TeamChatMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: TeamChatRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	RequestedOpenSidebar: { href: Schema.String },
	RequestedToggleSectionSidebar: { section: Schema.String, collapsed: Schema.Boolean },
	RequestedUnreadsOnlySidebar: { on: Schema.Boolean },
	RequestedMoveSidebar: { row: Schema.String, section: Schema.String, index: Schema.Number },
	RequestedCommandSwitcher: { id: Schema.String },
	ToggledStatusPopover: { open: Schema.Boolean },
	RequestedMuteCall: { muted: Schema.Boolean },
	RequestedVideoCall: { on: Schema.Boolean },
	RequestedShareCall: { on: Schema.Boolean },
	RequestedLeaveCall: {},
	RequestedLayoutCall: { layout: CallLayout },
	/** an agent opens a conversation by its id ("design-crit") */
	RequestedOpenConversation: { id: Schema.String },
})

export class ToggleSection extends Command.Service<ToggleSection>()("team-chat/ToggleSection", {
	args: { section: Schema.String, collapsed: Schema.Boolean }, invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (toggle) => chat.toggleSection(toggle)))
}
export class SetUnreadsOnly extends Command.Service<SetUnreadsOnly>()("team-chat/SetUnreadsOnly", {
	args: { on: Schema.Boolean }, invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ on }) => chat.setUnreadsOnly(on)))
}
export class MoveRow extends Command.Service<MoveRow>()("team-chat/MoveRow", {
	args: { row: Schema.String, section: Schema.String, index: Schema.Number }, mode: "queue", invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (move) => chat.moveRow(move)))
}
export class LeaveCall extends Command.Service<LeaveCall>()("team-chat/LeaveCall", { invalidates: () => [WorkspaceTag, MeTag] }) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => () => chat.leaveCall))
}

const TeamChatProps = Schema.Struct({ route: Schema.optional(TeamChatRoute) })
const TeamChatModel = Schema.Struct({
	route: TeamChatRoute,
	now: Schema.String,
	/** the conversation a wide screen shows at Home: the last one opened */
	last: Schema.String,
	/** the reader's sidebar choices, shown before the service has them */
	collapsed: Schema.Array(Schema.Struct({ section: Schema.String, collapsed: Schema.Boolean })),
	unreadsOnly: Schema.NullOr(Schema.Boolean),
	moves: Schema.Array(Schema.Struct({ row: Schema.String, section: Schema.String, index: Schema.Number })),
	statusOpen: Schema.Boolean,
	/** the reader's own call controls */
	call: Schema.Struct({ muted: Schema.Boolean, video: Schema.Boolean, sharing: Schema.Boolean, layout: CallLayout }),
})
type TeamChatModel = typeof TeamChatModel.Type

const FollowLinks = followLinks("TeamChat/FollowLinks", TeamChatRoute, (href) => TeamChatMessage.FollowedLink({ href }))

const TeamChatAgent = Agent.contract({
	component: "TeamChat",
	message: TeamChatMessage,
	id: () => "team-chat",
	label: () => "Team chat",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: TeamChatModel) => ({ page: model.route._tag, path: TeamChatRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenConversation: { description: "Open a conversation by its id: general, design-crit, eng-platform, launch-q3, dm-ben…", consequential: false },
	},
})

const push = (route: TeamChatRoute) => Router.push(TeamChatRoute, route).pipe(Command.asNoop)

// one screen at a time below this width
const phone = "@container (max-width: 700px)"

const styles = stylex.create({
	// the frame is the container the layout measures: one screen at a time when it is narrow
	frame: { containerType: "inline-size", blockSize: "100%", minBlockSize: 0 },
	root: {
		display: "grid",
		gridTemplateColumns: { default: "64px 264px minmax(0, 1fr)", [phone]: "minmax(0, 1fr)" },
		gridTemplateRows: { default: "minmax(0, 1fr)", [phone]: "minmax(0, 1fr) auto" },
		blockSize: "100%",
		minBlockSize: 0,
		color: color.fg,
		backgroundColor: color.app,
		isolation: "isolate",
		overflow: "hidden",
	},
	rail: { display: { default: "flex", [phone]: "none" }, minBlockSize: 0 },
	side: {
		display: "flex",
		flexDirection: "column",
		minWidth: 0,
		minBlockSize: 0,
		backgroundColor: color.raised,
		borderInlineEndWidth: 1,
		borderInlineEndStyle: "solid",
		borderInlineEndColor: color.line,
	},
	sideHidden: { display: { default: "flex", [phone]: "none" } },
	workspace: { display: "flex", alignItems: "center", gap: space.sm, minBlockSize: 52, paddingInline: space.lg, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	workspaceName: { margin: 0, flexGrow: 1, minWidth: 0, fontSize: font.base, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	jump: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		marginInline: space.md,
		marginBlockStart: space.md,
		minBlockSize: { default: 32, "@media (pointer: coarse)": 40 },
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.md,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		fontSize: font.sm,
		textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	jumpKeys: { marginInlineStart: "auto", fontSize: font.xs, color: color.faint, display: { default: "inline", "@media (pointer: coarse)": "none" } },
	list: { flexGrow: 1, minBlockSize: 0, overflowY: "auto", overscrollBehavior: "contain", paddingInline: space.sm, paddingBlock: space.md },
	callDock: { padding: space.sm, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	main: { display: "flex", flexDirection: "column", minWidth: 0, minBlockSize: 0, backgroundColor: color.panel },
	mainHidden: { display: { default: "flex", [phone]: "none" } },
	tabs: { display: { default: "none", [phone]: "block" } },
	me: { position: "relative", display: "grid", padding: 0, borderWidth: 0, borderRadius: radius.full, backgroundColor: "transparent", cursor: "pointer",
		transform: { default: "none", ":active": "scale(0.96)" }, transitionProperty: "transform", transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: 2 },
	meDot: { insetInlineEnd: -1, insetBlockEnd: -1, inlineSize: 11, blockSize: 11 },
	statusPopover: { padding: space.lg, insetInlineStart: "anchor(right)", insetBlockEnd: "anchor(bottom)", insetBlockStart: "auto", marginInlineStart: space.sm },
	page: { display: "flex", flexDirection: "column", flexGrow: 1, minBlockSize: 0, overflowY: "auto", overscrollBehavior: "contain", padding: space.lg, backgroundColor: color.panel },
	pageTitle: { margin: 0, marginBlockEnd: space.md, fontSize: font.lg, fontWeight: 650, letterSpacing: "-0.01em" },
	stage: { flexGrow: 1, minBlockSize: 0 },
})

/** The sidebar's sections with the reader's own choices on top, until the service has them. */
const sectionsWith = (sections: ReadonlyArray<SidebarSection>, model: TeamChatModel): ReadonlyArray<SidebarSection> => {
	let next = sections.map((s) => {
		const folded = model.collapsed.find((c) => c.section === s.id)
		return folded === undefined ? s : { ...s, collapsed: folded.collapsed }
	})
	for (const move of model.moves) {
		const row = next.flatMap((s) => s.rows).find((r) => r.id === move.row)
		if (row === undefined) continue
		next = next.map((s) => ({ ...s, rows: s.rows.filter((r) => r.id !== move.row) }))
			.map((s) => (s.id === move.section ? { ...s, rows: [...s.rows.slice(0, move.index), row, ...s.rows.slice(move.index)] } : s))
	}
	return next
}

const conversationOf = (route: TeamChatRoute): string | undefined =>
	route._tag === "Conversation" || route._tag === "Thread" ? route.params.id : undefined

export const TeamChatNoDeps = Html.component({
	name: "TeamChat",
	props: TeamChatProps,
	model: TeamChatModel,
	message: TeamChatMessage,
	queries: { workspace: { query: GetWorkspace, args: () => ({}) } },
	restore: (model) => ({ ...model, statusOpen: false }),
}).make({
	init: ($) => {
		const route = $.props.route ?? TeamChatRoute.Home()
		return {
			route, now: clockStart, last: conversationOf(route) ?? "general", collapsed: [], unreadsOnly: null, moves: [], statusOpen: false,
			call: { muted: false, video: false, sharing: false, layout: "bar" as const },
		}
	},
	subscriptions: ($) => [
		Router.subscription(TeamChatRoute, $.model.route, (route) => TeamChatMessage.ChangedRoute({ route })),
		clock((now) => TeamChatMessage.Ticked({ now })),
		TeamChatAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route, last: conversationOf(route) ?? $.model.last }),
		Ticked: ($, { now }) => $.evolve({ now }),
		FollowedLink: ($, { href }) => Option.match(TeamChatRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedOpenSidebar: ($, { href }) => Option.match(TeamChatRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedOpenConversation: ($, { id }) => $.run(push(TeamChatRoute.Conversation({ params: { id: id.replace(/^#/u, "") } }))),
		RequestedCommandSwitcher: ($, { id }) => Option.match(TeamChatRoute.parse(id), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedToggleSectionSidebar: ($, { section, collapsed }) =>
			$.evolve({ collapsed: (all) => [...all.filter((c) => c.section !== section), { section, collapsed }] }).run(ToggleSection.make({ section, collapsed })),
		RequestedUnreadsOnlySidebar: ($, { on }) => $.evolve({ unreadsOnly: on }).run(SetUnreadsOnly.make({ on })),
		// a move shows at once and stays on top of what the service sends until the next fetch has it
		RequestedMoveSidebar: ($, move) => $.evolve({ moves: (all) => [...all, move] }).run(MoveRow.make(move).pipe(Command.afterRefetch("3 seconds"))),
		ToggledStatusPopover: ($, { open }) => $.evolve({ statusOpen: open }),
		RequestedMuteCall: ($, { muted }) => $.evolve({ call: (c) => ({ ...c, muted }) }),
		RequestedVideoCall: ($, { on }) => $.evolve({ call: (c) => ({ ...c, video: on }) }),
		RequestedShareCall: ($, { on }) => $.evolve({ call: (c) => ({ ...c, sharing: on }) }),
		RequestedLayoutCall: ($, { layout }) => $.evolve({ call: (c) => ({ ...c, layout }) }),
		RequestedLeaveCall: ($) => $.evolve({ call: { muted: false, video: false, sharing: false, layout: "bar" } }).run(LeaveCall.make({})),
	},
	view: (h, model) => {
		const workspace = AsyncResult.getOrElse(h.queries.workspace, () => undefined)
		const route = model.route
		const now = model.now
		const current = conversationOf(route) ?? (route._tag === "Home" ? model.last : undefined)
		const people = workspace?.people ?? []
		const conversations = workspace?.conversations ?? []
		const me = people.find((p) => p.id === "maya") ?? { id: "maya", name: "Maya Chen", kind: "person" as const, presence: "active" as const }
		const unreadsOnly = model.unreadsOnly ?? workspace?.unreadsOnly ?? false
		const sections = workspace === undefined ? [] : sectionsWith(workspace.sections, model)
		const call = workspace?.call ?? null
		const inCall = call !== null && call.participants.some((p) => p.id === me.id)
		const callTitle = call === null ? "" : (() => {
			const c = conversations.find((x) => x.id === call.conversation)
			return c === undefined ? call.conversation : c.kind === "public" || c.kind === "private" ? `#${c.name}` : c.name
		})()
		const tab = route._tag === "Dms" ? "dms" : route._tag === "Activity" ? "activity" : route._tag === "You" ? "you" : route._tag === "Home" ? "home" : undefined
		const places: ReadonlyArray<RailPlace> = [
			{ id: "home", label: "Home", href: homeHref, icon: "home" },
			{ id: "dms", label: "DMs", href: dmsHref, icon: "dms", count: workspace?.dms ?? 0 },
			{ id: "activity", label: "Activity", href: activityHref, icon: "activity", count: workspace?.activity ?? 0 },
		]
		const label = (c: Conversation) => (c.kind === "public" || c.kind === "private" ? `#${c.name}` : c.name)
		// the switcher: each conversation with its mark and what it wants; unread ones first
		const rowsById = new Map(sections.flatMap((s) => s.rows).map((r) => [r.id, r] as const))
		const glyphOf = (c: Conversation): Glyph => {
			if (c.kind === "public") return { _tag: "Text", text: "#" }
			if (c.kind === "private") return { _tag: "Text", text: "", icon: "lock" }
			const other = people.find((p) => p.id !== me.id && c.members.includes(p.id))
			return { _tag: "Person", id: other?.id ?? c.id, name: other?.name ?? c.name, agent: c.kind === "app", ...(c.kind === "dm" && other !== undefined ? { presence: other.presence } : {}) }
		}
		const wants = (c: Conversation) => {
			const row = rowsById.get(c.id)
			const n = row?.mentions ?? 0
			if (n > 0) return c.kind === "dm" || c.kind === "group" ? `${n} new` : `${n} ${n === 1 ? "mention" : "mentions"}`
			return row?.unread === true && row.muted !== true ? "Unread" : undefined
		}
		const switcherRow = (c: Conversation, group: string): CommandItem => {
			const hint = wants(c)
			return {
				id: conversationHref(c.id), label: label(c), group, glyph: glyphOf(c),
				...(hint === undefined ? {} : { hint }),
				...(c.topic === undefined ? {} : { keywords: c.topic.split(" ") }),
			}
		}
		const unreadFirst = conversations.filter((c) => wants(c) !== undefined)
		const commands: ReadonlyArray<CommandItem> = [
			...unreadFirst.map((c) => switcherRow(c, "Unread")),
			...conversations.filter((c) => wants(c) === undefined)
				.map((c) => switcherRow(c, c.kind === "public" || c.kind === "private" ? "Channels" : "Direct messages")),
			...people.filter((p) => p.kind === "person" && p.id !== me.id && !conversations.some((c) => c.kind === "dm" && c.members.includes(p.id)))
				.map((p): CommandItem => ({ id: searchHref(`from:@${p.id}`), label: p.name, group: "People", ...(p.title === undefined ? {} : { hint: p.title }), glyph: { _tag: "Person", id: p.id, name: p.name, agent: false, presence: p.presence } })),
			{ id: activityHref, label: "Activity", group: "Go to" },
			{ id: searchHref(), label: "Search messages", group: "Go to", shortcut: ["/"] },
			{ id: youHref, label: "Set a status", group: "Go to" },
		]
		const dmSections = sections.filter((s) => s.id === "dms")
		const sidebar = (only: ReadonlyArray<SidebarSection> | undefined, key: string) => ChannelSidebar(h, {
			key,
			props: { label: "Conversations", sections: only ?? sections, current, unreadsOnly, movable: true, agentId: `team-chat-${key}` },
			onEmit: {
				RequestedToggleSection: ({ section, collapsed }) => TeamChatMessage.RequestedToggleSectionSidebar({ section, collapsed }),
				RequestedUnreadsOnly: ({ on }) => TeamChatMessage.RequestedUnreadsOnlySidebar({ on }),
				RequestedMove: (move) => TeamChatMessage.RequestedMoveSidebar(move),
				RequestedOpen: ({ href }) => TeamChatMessage.RequestedOpenSidebar({ href }),
			},
		})
		const callView = (layout: "bar" | "stage") => call !== null && inCall && Call(h, {
			key: `call:${layout}`,
			props: { layout, title: callTitle, participants: call.participants.map((p) => (p.id === me.id ? { ...p, muted: model.call.muted, video: model.call.video, sharing: model.call.sharing, speaking: false } : p)),
				muted: model.call.muted, video: model.call.video, sharing: model.call.sharing, startedAt: call.startedAt, now, agentId: `team-chat-call-${layout}` },
			onEmit: {
				RequestedMute: ({ muted }) => TeamChatMessage.RequestedMuteCall({ muted }),
				RequestedVideo: ({ on }) => TeamChatMessage.RequestedVideoCall({ on }),
				RequestedShare: ({ on }) => TeamChatMessage.RequestedShareCall({ on }),
				RequestedLeave: () => TeamChatMessage.RequestedLeaveCall(),
				RequestedLayout: ({ layout }) => TeamChatMessage.RequestedLayoutCall({ layout }),
			},
		})
		const conversationCall = (id: string) => call === null || call.conversation !== id ? null : { people: call.participants.length, joined: inCall }
		const conversationPage = (id: string, thread: string | null) => ConversationPage(h, {
			key: `conversation:${id}`,
			props: { id, thread, now, me: { id: me.id, name: me.name }, people, conversations, call: conversationCall(id) },
		})
		const main = model.call.layout === "stage" && inCall
			? h.div.attrs(sx(styles.stage)).children(callView("stage"))
			: TeamChatRoute.match(route, {
				Home: () => conversationPage(model.last, null),
				Conversation: (r) => conversationPage(r.params.id, null),
				Thread: (r) => conversationPage(r.params.id, r.params.thread),
				Dms: () => h.div.attrs(sx(styles.page)).children(h.h1.attrs(sx(styles.pageTitle)).children("Direct messages"), sidebar(dmSections, "dms")),
				Activity: () => ActivityPage(h, { key: "activity", props: { now } }),
				Search: (r) => SearchPage(h, { key: "search", props: { query: r.search.q ?? "", people, conversations } }),
				You: () => h.div.attrs(sx(styles.page)).children(
					h.h1.attrs(sx(styles.pageTitle)).children("You"),
					StatusPanel(h, { key: "you", props: { now, timeZone } }),
				),
				NotFound: () => Empty(h, {
					heading: "h2", title: "Page not found", hint: "This link doesn’t match any conversation.",
					actions: [h.a.attrs({ href: homeHref }).children("Back to your conversations")],
				}),
			})
		const meButton = h.button.attrs({ type: "button", popovertarget: "team-chat-status", "aria-label": `${me.name}: set a status`, title: "Set a status", ...sx(styles.me) }).children(
			Avatar(h, { id: me.id, name: me.name }, 32),
			PresenceDot(h, me.presence, styles.meDot),
		)
		return h.div.attrs(sx(styles.frame)).onMount(FollowLinks()).children(h.div.attrs(sx(styles.root)).children(
			h.div.attrs(sx(styles.rail)).children(WorkspaceRail(h, {
				label: workspace?.name ?? "Workspace",
				workspaces: [{ id: "northwind", name: workspace?.name ?? "Northwind Labs", href: homeHref, mark: "NL" }],
				workspace: "northwind",
				places,
				current: tab === "home" || conversationOf(route) !== undefined ? (conversations.find((c) => c.id === current)?.kind === "dm" || conversations.find((c) => c.id === current)?.kind === "group" ? "dms" : "home") : tab,
				footer: [
					meButton,
					Popover(h, {
						id: "team-chat-status",
						open: model.statusOpen,
						onToggle: (open) => TeamChatMessage.ToggledStatusPopover({ open }),
						label: "Your status",
						placement: "right-start",
						style: styles.statusPopover,
						children: [model.statusOpen && StatusPanel(h, { key: "status-popover", props: { now, timeZone } })],
					}),
				],
			})),
			h.aside.attrs({ "aria-label": workspace?.name ?? "Workspace", ...sx(styles.side, route._tag !== "Home" && styles.sideHidden) }).children(
				h.div.attrs(sx(styles.workspace)).children(
					h.h1.attrs({ title: workspace?.name, ...sx(styles.workspaceName) }).children(workspace?.name ?? "Northwind Labs"),
				),
				h.a.attrs({ href: searchHref(), ...sx(styles.jump) }).children(
					RailIconView(h, "search", 16),
					"Search",
					h.span.attrs({ "aria-hidden": "true", ...sx(styles.jumpKeys) }).children("⌘K to jump"),
				),
				h.div.attrs(sx(styles.list)).children(workspace === undefined ? Skeleton(h, { label: "Loading conversations", shape: "rows", count: 8 }) : sidebar(undefined, "sidebar")),
				inCall && model.call.layout === "bar" && h.div.attrs(sx(styles.callDock)).children(callView("bar")),
			),
			h.main.attrs({ "aria-label": "Conversation", ...sx(styles.main, route._tag === "Home" && styles.mainHidden) }).children(main),
			tab !== undefined && h.div.attrs(sx(styles.tabs)).children(TabBar(h, {
				label: "Sections",
				current: tab,
				places: [
					{ id: "home", label: "Home", href: homeHref, icon: "home" },
					{ id: "dms", label: "DMs", href: dmsHref, icon: "dms", count: workspace?.dms ?? 0 },
					{ id: "activity", label: "Activity", href: activityHref, icon: "activity", count: workspace?.activity ?? 0 },
					{ id: "you", label: "You", href: youHref, icon: "you" },
				],
			})),
			CommandMenu(h, {
				key: "switcher",
				props: { commands, label: "Jump to", placeholder: "Jump to a conversation or person", agentId: "team-chat-switcher" },
				onEmit: {
					RequestedCommand: ({ id }) => TeamChatMessage.RequestedCommandSwitcher({ id }),
					Searched: () => undefined,
					Opened: () => undefined,
					Closed: () => undefined,
				},
			}),
		))
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const TeamChatApp = TeamChatNoDeps.pipe(
	Component.provide(Layer.mergeAll(GetWorkspace.layer, ToggleSection.layer, SetUnreadsOnly.layer, MoveRow.layer, LeaveCall.layer).pipe(Layer.provideMerge(ChatLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (Home by default). */
export const TeamChat = TeamChatApp.pipe(Component.provide((props: { readonly route?: TeamChatRoute | undefined }) =>
	Router.memory({ routes: TeamChatRoute, url: TeamChatRoute.print(props.route ?? TeamChatRoute.Home()) })))
