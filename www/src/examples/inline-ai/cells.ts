import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { InlineAi, InlineAiStatus } from "../../../../src/kit/InlineAi.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 38rem)", overflowX: "auto" },
	table: { borderCollapse: "collapse", inlineSize: "100%", fontSize: font.base },
	th: {
		textAlign: "start",
		fontWeight: 500,
		fontSize: font.sm,
		color: color.faint,
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	td: {
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		maxInlineSize: 260,
	},
})

const Lead = Schema.Struct({
	company: Schema.String,
	status: InlineAiStatus,
	result: Schema.String,
	notice: Schema.optional(Schema.String),
})

// each lead's "Industry" is filled in by AI from the company's website
const leads: ReadonlyArray<typeof Lead.Type> = [
	{ company: "Northwind Freight", status: "succeeded", result: "Logistics, freight forwarding" },
	{ company: "Halcyon Health", status: "idle", result: "" },
	{ company: "Bluebird Bakery", status: "stale", result: "Food and drink" },
	{ company: "Cobalt Labs", status: "failed", result: "", notice: "The website didn't load" },
	{ company: "Fjord Outfitters", status: "refused", result: "", notice: "Out of AI credits this month" },
	{ company: "Elm Studio", status: "edited", result: "Design agency (set by Mira)" },
]

const answers: Record<string, string> = {
	"Halcyon Health": "Healthcare, clinics",
	"Bluebird Bakery": "Food and drink, wholesale",
	"Cobalt Labs": "Software, developer tools",
	"Northwind Freight": "Logistics, freight forwarding",
}

const Message = UiSchema.TaggedEnum({
	RequestedCell: { company: Schema.String },
	StoppedCell: { company: Schema.String },
	CompletedCell: { company: Schema.String },
})

// stands in for the model: an answer a second later
const FillCell = Command.make("Example.FillCell", { args: { company: Schema.String } }, ({ company }) =>
	Effect.sleep("1 second").pipe(Effect.as(Message.CompletedCell({ company }))),
)

const set = (leads: ReadonlyArray<typeof Lead.Type>, company: string, change: Partial<typeof Lead.Type>) =>
	leads.map((l) => (l.company === company ? { ...l, ...change } : l))

export const LeadIndustries = Html.component({
	name: "LeadIndustries",
	model: Schema.Struct({ leads: Schema.Array(Lead) }),
	message: Message,
}).make({
	init: () => ({ leads }),
	update: {
		RequestedCell: ($, { company }) =>
			$.evolve({ leads: (all) => set(all, company, { status: "waiting", notice: undefined }) }).run(FillCell.make({ company })),
		StoppedCell: ($, { company }) => $.evolve({ leads: (all) => set(all, company, { status: "idle", result: "" }) }),
		// a stopped run's late answer is dropped
		CompletedCell: ($, { company }) =>
			$.model.leads.find((l) => l.company === company)?.status !== "waiting"
				? $.model
				: $.evolve({ leads: (all) => set(all, company, { status: "succeeded", result: answers[company] ?? "Other" }) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.table.attrs(sx(styles.table)).children(
				h.thead.children(
					h.tr.children(
						h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Company"),
						h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Industry ✦"),
					),
				),
				h.tbody.children(
					...model.leads.map((lead) =>
						h.tr.key(lead.company).children(
							h.td.attrs(sx(styles.td)).children(lead.company),
							h.td.attrs(sx(styles.td)).children(
								InlineAi(h, {
									key: lead.company,
									props: {
										id: lead.company,
										agentId: `inline-ai-cell:${lead.company}`,
										variant: "cell",
										label: `Industry for ${lead.company}`,
										status: lead.status,
										result: lead.result,
										prompt: "The company's industry, in a few words",
										generatedAt: "2026-12-01T10:00:00Z",
										timeZone: "UTC",
										usage: "Uses 1 credit",
										notice: lead.notice,
									},
									onEmit: {
										RequestedGenerate: () => Message.RequestedCell({ company: lead.company }),
										RequestedRetry: () => Message.RequestedCell({ company: lead.company }),
										RequestedStop: () => Message.StoppedCell({ company: lead.company }),
										RequestedKeep: () => undefined,
										RequestedDiscard: () => undefined,
									},
								}),
							),
						),
					),
				),
			),
		),
})

export const example = {
	title: "AI cells",
	description:
		"A column AI fills in: generate, generating with Stop, generated, out of date, failed with retry, refused, and edited by a person, which runs skip.",
	order: 2,
}
