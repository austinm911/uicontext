import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Empty, Skeleton } from "../../../kit/States.ts"
import { StatusBadge } from "../../../kit/Status.ts"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../shared/Frame.ts"
import { type Session, stateBadge, stateDot } from "../domain/Session.ts"
import { ListSessions } from "../queries/ListSessions.ts"
import { newSessionHref, sessionHref } from "../routes.ts"
import { SessionsLive } from "../services/Sessions.ts"

// `/`: every session, grouped by what it needs: an answer from you, a review, or nothing while the
// agent works. Each row links to the session.

const styles = stylex.create({
	body: { display: "grid", alignContent: "start", gap: space.xxl, width: "100%", maxWidth: 920, marginInline: "auto",
		paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	intro: { display: "grid", gap: space.xs },
	group: { display: "grid", gap: space.sm },
	label: { margin: 0, display: "flex", alignItems: "center", gap: space.sm, color: color.faint, fontSize: font.xs, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" },
	list: { display: "grid", margin: 0, padding: 0, listStyle: "none", borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		backgroundColor: color.panel, boxShadow: shadow.sm, overflow: "hidden" },
	// on a phone the badge drops below the title, so the title keeps the width
	row: { display: "grid", gridTemplateColumns: { default: "auto minmax(0, 1fr) auto auto", "@container (max-width: 640px)": "auto minmax(0, 1fr)" },
		alignItems: { default: "center", "@container (max-width: 640px)": "start" }, rowGap: space.xs, gap: space.md, paddingBlock: space.md, paddingInline: space.lg, color: color.fg, textDecoration: "none",
		backgroundColor: { default: "transparent", ":hover": color.hover }, transitionProperty: "background-color", transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	divider: { borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	dot: { width: 8, height: 8, borderRadius: radius.full, flexShrink: 0, marginTop: { default: 0, "@container (max-width: 640px)": 6 } },
	badge: { gridColumn: { default: "auto", "@container (max-width: 640px)": "2" }, justifySelf: "start" },
	text: { display: "grid", gap: 2, minWidth: 0 },
	title: { fontSize: font.sm, fontWeight: 500, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" },
	meta: { color: color.muted, fontSize: font.xs, fontFamily: font.mono, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	progress: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums", display: { default: "block", "@container (max-width: 640px)": "none" } },
	newLink: { display: "inline-flex", alignItems: "center", gap: space.xs, height: 28, paddingInline: space.md, borderRadius: radius.md, textDecoration: "none",
		fontSize: font.sm, fontWeight: 500, color: color.accentFg, backgroundColor: color.accent,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: 2 },
})

/** "12 min ago", from two ISO times: the clock is the root's, so the view stays pure. */
const ago = (at: string, now: string) => {
	const minutes = Math.max(0, Math.round((Date.parse(now) - Date.parse(at)) / 60_000))
	if (minutes < 1) return "just now"
	if (minutes < 60) return `${minutes} min ago`
	const hours = Math.round(minutes / 60)
	if (hours < 24) return `${hours} h ago`
	// after a week a date reads better than a count of days
	return hours < 24 * 7 ? `${Math.round(hours / 24)} d ago` : new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

const groupOf = (session: Session) =>
	session.state === "waiting" || session.state === "review" ? "needs" : session.state === "approved" || session.state === "stopped" ? "done" : "working"
const groups = [
	{ id: "needs", label: "Needs you" },
	{ id: "working", label: "Working" },
	{ id: "done", label: "Done" },
] as const

export const NewSessionLink = <M>(h: Html.H<M>) =>
	h.a.attrs({ href: newSessionHref(), ...sx(styles.newLink) }).children(TemplateIcon(h, "plus", 14), "New session")

export const SessionsPageNoDeps = Html.component({
	name: "SessionsPage",
	/** the root's clock, for how long ago each session started */
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: { sessions: { query: ListSessions, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => {
		const result = h.queries.sessions
		const sessions = AsyncResult.getOrElse(result, () => [])
		const row = (session: Session, index: number) => {
			const done = session.plan.filter((p) => p.status === "done").length
			return h.li.key(session.id).attrs(sx(index > 0 && styles.divider)).children(h.a.attrs({ href: sessionHref(session.id), ...sx(styles.row) }).children(
				h.span.attrs({ "aria-hidden": "true", class: sx(styles.dot).class, style: `background-color:${stateDot(session)}` }),
				h.span.attrs(sx(styles.text)).children(
					h.span.attrs(sx(styles.title)).children(session.title),
					h.span.attrs(sx(styles.meta)).children(`${session.repo} · ${session.branch} · ${ago(session.startedAt, h.props.now)}`),
				),
				h.span.attrs(sx(styles.progress)).children(`${done}/${session.plan.length} steps`),
				h.span.attrs(sx(styles.badge)).children(StatusBadge(h, stateBadge(session))),
			))
		}
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: "Sessions" }], actions: [NewSessionLink(h)] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
				h.div.attrs(sx(styles.intro)).children(
					h.h1.attrs(sx(frame.title)).children("Sessions"),
					h.p.attrs(sx(frame.hint)).children("Each session is one task the agent works on in a repository. Answer what it asks, review its changes, and approve the pull request."),
				),
				!AsyncResult.isSuccess(result)
					? Skeleton(h, { label: "Loading sessions", shape: "rows", count: 4 })
					: sessions.length === 0
						? Empty(h, { heading: "h2", title: "No sessions yet", hint: "Start one with a task and a repository.", actions: [NewSessionLink(h)] })
						: groups.map((group) => {
							const shown = sessions.filter((s) => groupOf(s) === group.id)
							return shown.length > 0 && h.section.key(group.id).attrs({ "aria-label": group.label, ...sx(styles.group) }).children(
								h.h2.attrs(sx(styles.label)).children(group.label, h.span.children(String(shown.length))),
								h.ul.attrs(sx(styles.list)).children(shown.map(row)),
							)
						}),
			)),
		)
	},
})

export const SessionsPage = SessionsPageNoDeps.pipe(Component.provide(ListSessions.layer.pipe(Layer.provide(SessionsLive))))
