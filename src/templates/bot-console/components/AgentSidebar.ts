import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatStamp } from "../../../domain/Time.ts"
import { AgentList, AgentRow, PinnedAgents } from "../../../kit/AgentList.ts"
import { field } from "../../../Controls.ts"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../tokens.stylex.ts"
import { TemplateIcon } from "../../shared/Frame.ts"
import { type Agent, me, timeZone } from "../domain/Agent.ts"
import { agentHref, newHref, pluginsHref } from "../routes.ts"

// The console's sidebar: the agents as a list of conversations, newest first, with search and a
// button for a new agent at the top, and plugins and the account at the bottom. On a phone it's the
// home screen: the pinned agents as big faces over the list.

const phone = "@container console (max-width: 639px)"

const styles = stylex.create({
	root: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0, height: "100%", backgroundColor: color.raised },
	head: { display: { default: "none", [phone]: "flex" }, alignItems: "center", justifyContent: "space-between", gap: space.md,
		paddingInline: space.lg, paddingTop: space.lg },
	me: { display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: radius.full, backgroundColor: color.selected, color: color.fg, fontSize: font.xs, fontWeight: 600 },
	top: { display: "flex", alignItems: "center", gap: space.sm, paddingInline: space.md, paddingTop: { default: space.md, [phone]: space.md }, paddingBottom: space.sm },
	search: { position: "relative", display: "flex", alignItems: "center", flexGrow: 1, minWidth: 0, color: color.faint },
	searchIcon: { position: "absolute", insetInlineStart: 10, display: "flex", pointerEvents: "none" },
	input: { width: "100%", minWidth: 0, paddingInlineStart: 32, borderColor: { default: "transparent", ":focus-visible": color.fg },
		backgroundColor: { default: color.selected, ":focus-visible": color.panel } },
	icon: {
		display: "grid", placeItems: "center", flexShrink: 0, width: { default: 32, "@media (pointer: coarse)": 40 }, height: { default: 32, "@media (pointer: coarse)": 40 },
		borderRadius: radius.md, color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "background-color, transform", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		transform: { default: "none", ":active": "scale(0.94)" },
	},
	iconDesk: { display: { default: "grid", [phone]: "none" } },
	pinned: { display: { default: "none", [phone]: "block" }, paddingInline: space.md },
	scroll: { flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingInline: space.sm, paddingBottom: space.md },
	empty: { margin: 0, paddingBlock: 32, paddingInline: space.xl, color: color.muted, fontSize: font.sm, textAlign: "center", lineHeight: 1.5, overflowWrap: "anywhere" },
	foot: { display: { default: "flex", [phone]: "none" }, flexDirection: "column", gap: 1, padding: space.sm, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	footLink: { display: "flex", alignItems: "center", gap: space.md, minHeight: 36, paddingInline: space.md, borderRadius: radius.md,
		color: { default: color.fg, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } }, fontSize: font.sm, textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	footCurrent: { backgroundColor: color.selected },
	footIcon: { display: "grid", placeItems: "center", width: 24, color: color.muted },
	name: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	small: { width: 24, height: 24, fontSize: 10 },
})

const initials = (name: string) => name.split(/\s+/u).filter((w) => w !== "").map((w) => w[0]!).join("").slice(0, 2).toUpperCase()

export const AgentSidebar = <M>(h: Html.H<M>, options: {
	readonly agents: ReadonlyArray<Agent>
	readonly loading: boolean
	readonly current: string | undefined
	readonly now: string
	readonly query: string
	readonly onQuery: (query: string) => M
	readonly plugins: boolean
}) => {
	const query = options.query.trim().toLowerCase()
	const shown = query === ""
		? options.agents
		: options.agents.filter((a) => a.name.toLowerCase().includes(query) || a.status.toLowerCase().includes(query))
	const pinned = options.agents.filter((a) => a.pinned)
	const newLink = (desk: boolean) => h.a.attrs({ href: newHref, "aria-label": "New agent", title: "New agent", ...sx(styles.icon, desk && styles.iconDesk) }).children(TemplateIcon(h, "plus", 18))
	return h.div.attrs(sx(styles.root)).children(
		h.div.attrs(sx(styles.head)).children(
			h.span.attrs({ title: me.name, ...sx(styles.me) }).children(initials(me.name)),
			newLink(false),
		),
		h.div.attrs(sx(styles.top)).children(
			h.label.attrs(sx(styles.search)).children(
				h.span.attrs(sx(styles.searchIcon)).children(TemplateIcon(h, "search", 15)),
				h.input.attrs({ type: "search", placeholder: "Search", "aria-label": "Search agents", autocomplete: "off", ...sx(field.input, styles.input) })
					.value(options.query)
					.on("input", ({ value }) => options.onQuery(value)),
			),
			newLink(true),
		),
		query === "" && h.div.attrs(sx(styles.pinned)).children(PinnedAgents(h, {
			label: "Pinned agents",
			agents: pinned.map((a) => ({ id: a.id, name: a.name, persona: a.persona, state: a.state, href: agentHref(a.id), unread: a.unread, current: a.id === options.current })),
		})),
		h.div.attrs(sx(styles.scroll)).children(
			!options.loading && shown.length === 0
				? h.p.attrs({ role: "status", ...sx(styles.empty) }).children(query === "" ? "No agents yet. Make one with +." : `No agent matches “${options.query.trim()}”.`)
				: AgentList(h, {
					label: "Agents",
					children: shown.map((a) => AgentRow(h, {
						key: a.id, href: agentHref(a.id), name: a.name, persona: a.persona, state: a.state,
						...(a.activity === undefined ? {} : { activity: a.activity }),
						stamp: formatStamp(a.at, options.now, { timeZone, locale: "en-US" }),
						preview: a.status, unread: a.unread, current: a.id === options.current,
					})),
				}),
		),
		h.nav.attrs({ "aria-label": "Console", ...sx(styles.foot) }).children(
			h.a.attrs({ href: pluginsHref, "aria-current": options.plugins ? "page" : undefined, ...sx(styles.footLink, options.plugins && styles.footCurrent) }).children(
				h.span.attrs(sx(styles.footIcon)).children(TemplateIcon(h, "plug", 16)),
				"Plugins",
			),
			h.div.attrs(sx(styles.footLink)).children(
				h.span.attrs({ "aria-hidden": "true", ...sx(styles.me, styles.small) }).children(initials(me.name)),
				h.span.attrs(sx(styles.name)).children(me.name),
			),
		),
	)
}
