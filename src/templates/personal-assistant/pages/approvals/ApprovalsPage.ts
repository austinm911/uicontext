import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { sx } from "../../../../Sx.ts"
import { frame, PageBar } from "../../../shared/Frame.ts"
import { Agenda } from "../../components/Agenda.ts"
import { DayLayout } from "../../components/Layout.ts"
import { Proposals } from "../../components/Proposals.ts"
import { dayOf } from "../../domain/Assistant.ts"
import { ListProposals } from "../../queries/ListProposals.ts"
import { todayHref } from "../../routes.ts"
import { AssistantLive } from "../../services/Assistant.ts"

// `/approvals`: everything the assistant asked to do, waiting or answered, with the calendar beside
// it so a proposed move reads against the day.

export const ApprovalsPageNoDeps = Html.component({
	name: "ApprovalsPage",
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: { proposals: { query: ListProposals, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => {
		const proposals = AsyncResult.getOrElse(h.queries.proposals, () => [])
		const waiting = proposals.filter((p) => p.state._tag === "Pending").length
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: "Personal", href: todayHref }, { label: "Approvals" }] }),
			DayLayout(h, {
				date: dayOf(h.props.now).date,
				title: "Approvals",
				hint: AsyncResult.isSuccess(h.queries.proposals)
					? waiting === 0 ? "You’re all caught up." : `${waiting} waiting for your decision. Lumen does nothing here until you answer.`
					: undefined,
				main: Proposals(h, { key: "approvals", props: { now: h.props.now, first: false, place: "approvals" } }),
				aside: Agenda(h, { key: "agenda" }),
			}),
		)
	},
})

export const ApprovalsPage = ApprovalsPageNoDeps.pipe(Component.provide(ListProposals.layer.pipe(Layer.provide(AssistantLive))))
