import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "../../../Button.ts"
import { field } from "../../../Controls.ts"
import { formatAge } from "../../../domain/Time.ts"
import { AgentList, AgentRow } from "../../../kit/AgentList.ts"
import { TaskTree, type TreeAssistant } from "../../../kit/TaskTree.ts"
import { Menu } from "../../../Menu.ts"
import { Popover, PopoverTrigger } from "../../../Popover.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, space } from "../../../tokens.stylex.ts"
import { TemplateIcon } from "../../shared/Frame.ts"
import { type Assistant, type Overview, type Task, timeZone } from "../domain/Assistant.ts"
import { assistantHref, newHref, taskHref } from "../routes.ts"

// The workspace's sidebar: the workspace switcher, search and what's waiting on you at the top, then
// New task, then the assistants with their tasks: starred first. On a phone the same header sits
// over a list of assistants, each with its newest task.

const styles = stylex.create({
	root: { display: "flex", flexDirection: "column", gap: space.md, minWidth: 0, minHeight: 0, height: "100%", backgroundColor: color.raised },
	top: { display: "flex", alignItems: "center", gap: space.xxs, paddingInline: space.sm, paddingTop: space.sm },
	grow: { flexGrow: 1, minWidth: 0 },
	icon: {
		position: "relative", display: "grid", placeItems: "center", flexShrink: 0, width: { default: 32, "@media (pointer: coarse)": 40 }, height: { default: 32, "@media (pointer: coarse)": 40 },
		padding: 0, borderWidth: 0, borderRadius: radius.md, backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg }, cursor: "pointer", outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	iconOn: { backgroundColor: color.selected, color: color.fg },
	badge: { position: "absolute", top: 4, insetInlineEnd: 4, minWidth: 14, height: 14, paddingInline: 3, boxSizing: "border-box", borderRadius: radius.full,
		backgroundColor: color.info, color: "#fff", fontSize: 9, fontWeight: 700, lineHeight: "14px", textAlign: "center", fontVariantNumeric: "tabular-nums" },
	newTask: { marginInline: space.md, justifyContent: "center", textDecoration: "none" },
	search: { marginInline: space.md, width: "auto" },
	scroll: { flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingInline: space.sm, paddingBottom: space.md },
	empty: { margin: 0, paddingBlock: 32, paddingInline: space.xl, color: color.muted, fontSize: font.sm, textAlign: "center", lineHeight: 1.5, overflowWrap: "anywhere" },
	bell: { display: "flex", flexDirection: "column", gap: space.xs, minWidth: 260, maxWidth: 320 },
	bellTitle: { margin: 0, paddingInline: space.sm, paddingBlock: space.xs, color: color.muted, fontSize: font.xs, fontWeight: 500 },
	bellLink: { display: "flex", flexDirection: "column", gap: 2, paddingInline: space.sm, paddingBlock: space.sm, borderRadius: radius.md, color: color.fg, textDecoration: "none",
		backgroundColor: { default: "transparent", ":hover": color.hover }, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	bellMeta: { color: color.faint, fontSize: font.xs },
	bellNone: { margin: 0, padding: space.sm, color: color.muted, fontSize: font.sm },
})

export interface SidebarOptions<M> {
	readonly overview: Overview | undefined
	readonly workspace: string
	readonly current: { readonly task?: string | undefined; readonly assistant?: string | undefined }
	readonly now: string
	readonly query: string
	readonly searchOpen: boolean
	readonly bellOpen: boolean
	/** a phone's home: assistants as a list instead of a tree */
	readonly phone: boolean
	readonly onWorkspace: (id: string) => M
	readonly onSearch: M
	readonly onQuery: (query: string) => M
	readonly onBell: (open: boolean) => M
	readonly onStar: (assistant: string, on: boolean) => M
}

const latest = (tasks: ReadonlyArray<Task>, assistant: string) => tasks.filter((t) => t.assistant === assistant)

export const Sidebar = <M>(h: Html.H<M>, options: SidebarOptions<M>) => {
	const overview = options.overview
	const assistants = (overview?.assistants ?? []).filter((a) => a.workspace === options.workspace)
	const mine = new Set(assistants.map((a) => a.id))
	const tasks = (overview?.tasks ?? []).filter((t) => mine.has(t.assistant))
	const query = options.query.trim().toLowerCase()
	const shown = query === "" ? tasks : tasks.filter((t) => t.title.toLowerCase().includes(query))
	const waiting = tasks.filter((t) => t.state === "waiting")
	const age = (at: string) => formatAge(at, options.now, { timeZone, locale: "en-US" })
	const workspaceName = overview?.workspaces.find((w) => w.id === options.workspace)?.name ?? ""
	const tree = (assistant: Assistant): TreeAssistant<M> => {
		const own = latest(shown, assistant.id)
		return {
			id: assistant.id, name: assistant.name, persona: assistant.persona, href: assistantHref(assistant.id), starred: assistant.starred,
			onStar: options.onStar(assistant.id, !assistant.starred),
			state: own.some((t) => t.state === "working") ? "working" : own.some((t) => t.state === "waiting") ? "waiting" : "done",
			...(own[0] === undefined ? {} : { age: age(own[0].at) }),
			current: options.current.assistant === assistant.id && options.current.task === undefined,
			tasks: own.map((t) => ({
				id: t.id, title: t.title, href: taskHref(t.id), age: age(t.at), routine: t.routine, unread: t.unread, current: t.id === options.current.task,
			})),
		}
	}
	const visible = query === "" ? assistants : assistants.filter((a) => shown.some((t) => t.assistant === a.id))
	const byRecent = [...visible].sort((a, b) => Date.parse(latest(tasks, b.id)[0]?.at ?? "") - Date.parse(latest(tasks, a.id)[0]?.at ?? "") || 0)
	return h.div.attrs(sx(styles.root)).children(
		h.div.attrs(sx(styles.top)).children(
			h.div.attrs(sx(styles.grow)).children(Menu(h, {
				key: "workspace",
				props: {
					label: workspaceName, emphasis: "ghost", size: "sm",
					entries: [{ _tag: "Radio", group: "workspace", label: "Workspaces", value: options.workspace, options: (overview?.workspaces ?? []).map((w) => ({ value: w.id, label: w.name })) }],
				},
				onEmit: { Picked: () => undefined, Toggled: () => undefined, PickedRadio: ({ value }) => options.onWorkspace(value) },
			})),
			h.button.attrs({ type: "button", "aria-label": "Search tasks", "aria-pressed": String(options.searchOpen), title: "Search", ...sx(styles.icon, options.searchOpen && styles.iconOn) })
				.on("click", options.onSearch).children(TemplateIcon(h, "search", 17)),
			PopoverTrigger(h, { target: "assistant-bell", style: styles.icon }).attrs({
				"aria-label": waiting.length === 0 ? "Nothing needs you" : `${waiting.length} waiting on you`, title: "Waiting on you",
			}).children(
				TemplateIcon(h, "bell", 17),
				waiting.length > 0 && h.span.attrs({ "aria-hidden": "true", ...sx(styles.badge) }).children(String(waiting.length)),
			),
			Popover(h, {
				id: "assistant-bell", open: options.bellOpen, label: "Waiting on you", onToggle: options.onBell,
				children: [h.div.attrs(sx(styles.bell)).children(
					h.p.attrs(sx(styles.bellTitle)).children("Waiting on you"),
					waiting.length === 0
						? h.p.attrs(sx(styles.bellNone)).children("Nothing right now.")
						: waiting.map((t) => h.a.key(t.id).attrs({ href: taskHref(t.id), ...sx(styles.bellLink) }).children(
							t.title,
							h.span.attrs(sx(styles.bellMeta)).children(`${assistants.find((a) => a.id === t.assistant)?.name ?? ""} · ${age(t.at)}`),
						)),
				)],
			}),
		),
		h.a.attrs({ href: newHref, ...sx(...buttonStyle({ size: "md" }), styles.newTask) }).children(TemplateIcon(h, "plus", 15), "New task"),
		options.searchOpen && h.input.attrs({ type: "search", placeholder: "Search tasks", "aria-label": "Search tasks", autofocus: true, autocomplete: "off", ...sx(field.input, styles.search) })
			.value(options.query).on("input", ({ value }) => options.onQuery(value)),
		h.div.attrs(sx(styles.scroll)).children(
			overview !== undefined && assistants.length === 0
				? h.p.attrs(sx(styles.empty)).children(`No assistants in ${workspaceName} yet. Start a task and one takes it on.`)
				: query !== "" && shown.length === 0
					? h.p.attrs({ role: "status", ...sx(styles.empty) }).children(`No task matches “${options.query.trim()}”.`)
					: options.phone
						? AgentList(h, {
							label: "Assistants",
							children: byRecent.map((a) => {
								const own = latest(tasks, a.id)
								return AgentRow(h, {
									key: a.id, href: assistantHref(a.id), name: a.name, persona: a.persona, starred: a.starred,
									state: own.some((t) => t.state === "working") ? "working" : own.some((t) => t.state === "waiting") ? "waiting" : "done",
									preview: own[0]?.title ?? "No tasks yet", lines: 1, unread: own.some((t) => t.unread),
									...(own[0] === undefined ? {} : { stamp: age(own[0].at) }),
								})
							}),
						})
						: TaskTree(h, {
							label: "Assistants",
							sections: [
								{ id: "starred", label: "Starred", assistants: visible.filter((a) => a.starred).map(tree) },
								{ id: "all", label: "Your assistants", assistants: visible.filter((a) => !a.starred).map(tree) },
							],
						}),
		),
	)
}
