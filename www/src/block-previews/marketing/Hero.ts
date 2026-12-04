import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { EmailCapture } from "../../../../src/blocks/marketing/EmailCapture.ts"
import { Hero } from "../../../../src/blocks/marketing/Hero.ts"
import { ProductShot } from "../../../../src/blocks/marketing/Section.ts"
import { accepted, Outcome, pending, refused } from "../../../../src/domain/Outcome.ts"
import { DashboardPreview } from "../Dashboard.ts"
import { IssueWorkspacePreview } from "../IssueWorkspace.ts"
import { Settle } from "../saas/sample.ts"
import { customers, demo, start, still } from "./sample.ts"

const title = "Track every issue from report to release"
const lede = "Tidewater keeps your team’s issues, automations and numbers in one workspace, so the next thing to do is always on screen."

export const HeroSplitPreview = still("HeroSplitPreview", (h) =>
	Hero(h, {
		layout: "split",
		title: "Triage in the morning, ship by the afternoon",
		lede: "One list for every issue, with the fields your team uses. Edit beside the list, and never lose your place.",
		primary: start,
		secondary: demo,
		note: "Imports from a spreadsheet or another tracker in minutes.",
		media: ProductShot(h, { label: "The issue list beside an open issue’s details", children: IssueWorkspacePreview(h, { key: "issues" }) }),
	}))

// An email that ends in "taken.example" is already signed up, as a real server would say.
const Message = UiSchema.TaggedEnum({ RequestedSubscribe: { request: Schema.String, email: Schema.String }, Settled: { request: Schema.String } })

// The centered hero: the headline, an email field in place of the buttons, the product underneath and
// the customers' logos at its foot.
export const HeroPreview = Html.component({
	name: "HeroPreview",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), email: Schema.String }),
	message: Message,
}).make({
	init: () => ({ outcome: null, email: "" }),
	update: {
		RequestedSubscribe: ($, { request, email }) =>
			$.evolve({ outcome: pending(request), email }).run(Settle.make({ request, ms: 900 }).pipe(Command.map((request) => Message.Settled({ request })))),
		Settled: ($, { request }) =>
			$.evolve({ outcome: $.model.email.endsWith("taken.example") ? refused(request, "That email already has an account. Sign in instead.") : accepted(request) }),
	},
	view: (h, model) =>
		Hero(h, {
			eyebrow: "For product teams of 5 to 500",
			title,
			lede,
			form: EmailCapture(h, {
				props: {
					id: "hero-email",
					label: "Work email",
					button: "Start free",
					center: true,
					done: "Check {email} for a link to finish signing up.",
					outcome: model.outcome,
				},
				onEmit: { RequestedSubscribe: ({ request, email }) => Message.RequestedSubscribe({ request, email }) },
			}),
			note: "Free for up to 3 people. No card needed.",
			media: ProductShot(h, { label: "Tidewater’s dashboard: recurring revenue, customers by plan and open tickets", children: DashboardPreview(h, { key: "dashboard" }) }),
			logos: { label: "Used every day by 1,200 teams, including", logos: customers.slice(0, 6) },
		}),
})
