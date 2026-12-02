import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { buttonStyle } from "../../../Button.ts"
import { sx } from "../../../Sx.ts"
import { frame, PageBar, TemplateIcon } from "../../shared/Frame.ts"
import { Agenda } from "../components/Agenda.ts"
import { AssistantChat } from "../components/AssistantChat.ts"
import { DayLayout } from "../components/Layout.ts"
import { listStyles } from "../components/Agenda.ts"
import { Proposals } from "../components/Proposals.ts"
import { dayOf, person } from "../domain/Assistant.ts"
import { ListProposals } from "../queries/ListProposals.ts"
import { ListTasks } from "../queries/ListTasks.ts"
import { approvalsHref, todayHref } from "../routes.ts"
import { AssistantLive } from "../services/Assistant.ts"

// `/` and `/chat`: the day with the assistant. Today greets the person with the morning brief, the
// first decision waiting and the calendar; Chat gives the conversation the room. One page serves
// both, so a reply the assistant is still writing keeps streaming when the person switches.

const styles = stylex.create({
	link: { justifySelf: "start", textDecoration: "none" },
})

export const TodayPageNoDeps = Html.component({
	name: "TodayPage",
	props: Schema.Struct({ view: Schema.Literals(["today", "chat"]), now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: {
		tasks: { query: ListTasks, args: () => ({}) },
		proposals: { query: ListProposals, args: () => ({}) },
	},
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => {
		const { view, now } = h.props
		const { date, greeting } = dayOf(now)
		const open = AsyncResult.getOrElse(h.queries.tasks, () => []).filter((task) => !task.done).length
		const waiting = AsyncResult.getOrElse(h.queries.proposals, () => []).filter((p) => p.state._tag === "Pending").length
		const loaded = AsyncResult.isSuccess(h.queries.tasks) && AsyncResult.isSuccess(h.queries.proposals)
		const today = view === "today"
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: "Personal", href: todayHref }, { label: today ? "Today" : "Chat" }] }),
			DayLayout(h, {
				date,
				title: today ? `${greeting}, ${person.name.split(" ")[0]}` : "Chat with Lumen",
				hint: today && loaded ? `${open} open ${open === 1 ? "task" : "tasks"} · ${waiting} waiting for approval`
					: today ? undefined : "Ask about your calendar, your tasks, or what to do next.",
				main: AssistantChat(h, { key: "chat", props: { now, height: today ? 440 : 600 } }),
				aside: [
					today && h.section.key("approval").attrs(sx(listStyles.section)).children(
						h.h3.attrs(sx(listStyles.title)).children("Approvals"),
						Proposals(h, { key: "today", props: { now, first: true, place: "today" } }),
						h.a.attrs({ href: approvalsHref, ...sx(...buttonStyle({ size: "sm", emphasis: "ghost" }), styles.link) })
							.children("View approvals", TemplateIcon(h, "check")),
					),
					Agenda(h, { key: "agenda" }),
				],
			}),
		)
	},
})

export const TodayPage = TodayPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListTasks.layer, ListProposals.layer).pipe(Layer.provide(AssistantLive))))
