import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Outcome } from "../../../domain/Outcome.ts"
import { Approval } from "../../../kit/Approval.ts"
import { Composer } from "../../../kit/Composer.ts"
import { diffLines } from "../../../kit/Diff.ts"
import { PullRequestCard } from "../../../kit/PullRequest.ts"
import { StatusBadge } from "../../../kit/Status.ts"
import { Checklist, Steps } from "../../../kit/Steps.ts"
import { Conversation } from "../../../kit/Conversation.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, space } from "../../../tokens.stylex.ts"
import { TemplateIcon } from "../../shared/Frame.ts"
import { engineer, owner, type Session, stateBadge } from "../domain/Session.ts"
import { pullRequestHref } from "../routes.ts"

// The session's timeline: what was asked, the agent's plan, the action it waits on, its messages and
// tool calls, and the pull request it opened, with a composer for notes at the bottom.

const styles = stylex.create({
	root: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, minWidth: 0 },
	scroll: { display: "grid", alignContent: "start", gap: space.xl, flexGrow: 1, minHeight: 0, minWidth: 0, overflowY: "auto", padding: space.xl },
	head: { display: "grid", gap: space.sm },
	title: { margin: 0, fontSize: font.lg, lineHeight: 1.3, fontWeight: 600, letterSpacing: "-0.01em" },
	meta: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm },
	branch: { display: "inline-flex", alignItems: "center", gap: space.xs, fontFamily: font.mono, fontSize: font.xs, color: color.fg,
		paddingInline: space.sm, paddingBlock: 2, borderRadius: radius.sm, backgroundColor: color.raised },
	section: { display: "grid", gap: space.md },
	label: { margin: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.sm,
		color: color.faint, fontSize: font.xs, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" },
	card: { padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, backgroundColor: color.panel },
	count: { fontVariantNumeric: "tabular-nums", textTransform: "none", letterSpacing: 0, fontWeight: 500 },
	link: { color: color.muted, fontSize: font.xs, fontWeight: 500, textTransform: "none", letterSpacing: 0, textDecoration: "none",
		":hover": { color: color.fg } },
	composer: { flexShrink: 0, padding: space.lg, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line, backgroundColor: color.panel },
})

/** Lines added and removed across the session's changed files. */
export const diffStat = (session: Session) => {
	let additions = 0
	let deletions = 0
	for (const file of session.files) {
		if (!session.changed.includes(file.path)) continue
		for (const line of diffLines(file.before ?? "", file.after)) {
			if (line.op === "insert") additions++
			if (line.op === "delete") deletions++
		}
	}
	return { additions, deletions, files: session.changed.length }
}

export interface TimelineOptions<M> {
	readonly session: Session
	readonly timeZone: string
	readonly reviewOutcome: Outcome | null
	readonly choseGate: (choice: string) => M
	readonly sentNote: (text: string) => M
	readonly requestedReview: () => M
}

export const Timeline = <M>(h: Html.H<M>, o: TimelineOptions<M>) => {
	const { session } = o
	const gate = session.gate
	const done = session.plan.filter((p) => p.status === "done").length
	const pr = session.pullRequest
	return h.section.attrs({ "aria-label": "Session timeline", ...sx(styles.root) }).children(
		h.div.attrs(sx(styles.scroll)).children(
			h.header.attrs(sx(styles.head)).children(
				h.h1.attrs(sx(styles.title)).children(session.title),
				h.div.attrs(sx(styles.meta)).children(
					h.span.attrs(sx(styles.branch)).children(TemplateIcon(h, "branch", 12), session.branch),
					h.span.children(`into ${session.base}`),
					session.revision > 0 && h.span.children(`· Revision ${session.revision}`),
					StatusBadge(h, stateBadge(session)),
				),
			),
			// in a plain box: the card clips its overflow, and a grid row would shrink it to nothing
			gate !== null && h.div.children(Approval(h, {
				key: gate.id,
				props: {
					id: `${session.id}:${gate.id}`, title: gate.title, tool: gate.tool, actor: engineer,
					fields: [{ label: "Command", value: gate.command, kind: "code" }, { label: "Why", value: gate.reason }],
					digest: `${gate.id}:${gate.command}`,
					choices: [{ id: "approve", label: "Run it", primary: true }, { id: "deny", label: "Deny", dismiss: true }],
					can: ["answer"],
					state: gate.state === "pending" ? { _tag: "Pending" } : { _tag: "Answered", choice: gate.state === "approved" ? "approve" : "deny", actor: owner, at: gate.answeredAt ?? session.startedAt },
					timeZone: o.timeZone, locale: "en-US",
				},
				onEmit: { Chose: ({ choice }) => o.choseGate(choice) },
			})),
			h.section.attrs({ "aria-label": "Plan", ...sx(styles.section) }).children(
				h.h2.attrs(sx(styles.label)).children("Plan", h.span.attrs(sx(styles.count)).children(`${done} of ${session.plan.length}`)),
				h.div.attrs(sx(styles.card)).children(Checklist(h, { label: "Plan", items: session.plan })),
			),
			h.section.attrs({ "aria-label": "Conversation", ...sx(styles.section) }).children(
				h.h2.attrs(sx(styles.label)).children("Conversation"),
				Conversation(h, { label: "Session messages", messages: session.messages, me: owner.id, locale: "en-US", timeZone: o.timeZone }),
			),
			session.steps.length > 0 && h.section.attrs({ "aria-label": "Tool calls", ...sx(styles.section) }).children(
				h.h2.attrs(sx(styles.label)).children("Tool calls", h.span.attrs(sx(styles.count)).children(String(session.steps.length))),
				Steps(h, { label: "Agent activity", steps: session.steps.map(({ input, result, duration, ...step }) => ({
					...step, ...(input === undefined ? {} : { input }), ...(result === undefined ? {} : { result }), ...(duration === undefined ? {} : { duration }),
				})) }),
			),
			pr !== null && h.section.attrs({ "aria-label": "Pull request", ...sx(styles.section) }).children(
				h.h2.attrs(sx(styles.label)).children("Pull request", h.a.attrs({ href: pullRequestHref(session.id), ...sx(styles.link) }).children("Open review →")),
				PullRequestCard(h, {
					key: session.id,
					props: {
						id: `${session.id}:pr`, agentId: `coding-agent-pr:${session.id}`, title: pr.title, number: `#${pr.number}`,
						href: pullRequestHref(session.id), repository: session.repo, head: session.branch, base: session.base, state: pr.state,
						diff: diffStat(session), checks: pr.checks,
						review: { state: pr.review, ...(pr.review === "approved" ? { text: "Maya Chen approved" } : pr.review === "requested" ? { text: "Waiting for review" } : {}) },
						attribution: "Opened by Rune for Maya Chen",
						can: pr.state === "draft" ? ["review"] : [], reviewLabel: "Mark ready for review", outcome: o.reviewOutcome,
					},
					onEmit: { RequestedReview: () => o.requestedReview(), RequestedMerge: () => undefined, RequestedRerun: () => undefined },
				}),
			),
		),
		h.div.attrs(sx(styles.composer)).children(Composer(h, {
			key: session.id,
			props: { label: "Message the agent", placeholder: "Add a note or ask for a change…", agentId: `coding-agent-composer:${session.id}`,
				busy: session.state === "working" || session.state === "fixing" },
			onEmit: (event) => (event._tag === "Sent" ? o.sentNote(event.text) : undefined),
		})),
	)
}
