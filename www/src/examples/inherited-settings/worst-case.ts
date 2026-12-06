import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { refused } from "../../../../src/domain/Outcome.ts"
import { ScopeSetting, ScopeTree, type ScopeLevel, type ScopeNode } from "../../../../src/Scope.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 360px)", display: "flex", flexDirection: "column", gap: space.xl } })

// six levels with long names, emoji, Chinese and Arabic; the value comes from four levels up
const org: ScopeLevel = { id: "org", label: "Northwind Industries Holdings (Asia-Pacific) Pte. Ltd.", href: "#org", value: "30" }
const above: ReadonlyArray<ScopeLevel> = [
	org,
	{ id: "region", label: "亚太区", href: "#region" },
	{ id: "division", label: "🚚 Logistics & Freight", href: "#division" },
	{ id: "team", label: "فريق العمليات", href: "#team" },
	{ id: "x", label: "X", href: "#x" },
]

const tree: ReadonlyArray<ScopeNode> = [
	{
		id: "org",
		label: "Northwind Industries Holdings (Asia-Pacific) Pte. Ltd.",
		href: "#org",
		overrides: 1284,
		children: [
			{ id: "region", label: "亚太区", href: "#region", children: [
				{ id: "division", label: "🚚 Logistics & Freight", href: "#division", overrides: 3, children: [
					{ id: "team", label: "فريق العمليات", href: "#team", children: [
						{ id: "x", label: "X", href: "#x", children: [{ id: "here", label: "#northwind-procurement-escalations-and-vendor-disputes", href: "#here", overrides: 0 }] },
					] },
				] },
			] },
		],
	},
]

const Message = UiSchema.TaggedEnum({ UpdatedRetention: { value: Schema.NullOr(Schema.String) } })

export const InheritedSettingsWorstCase = Html.component({
	name: "InheritedSettingsWorstCase",
	model: Schema.Struct({ retention: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ retention: null }),
	update: { UpdatedRetention: ($, { value }) => $.evolve({ retention: value }) },
	view: (h, model) => {
		const here: ScopeLevel = { id: "here", label: "#northwind-procurement-escalations-and-vendor-disputes", href: "#here", ...(model.retention === null ? {} : { value: model.retention }) }
		return h.div.attrs(sx(styles.frame)).children(
			ScopeTree(h, { label: "Workspace and teams", nodes: tree, current: "here" }),
			ScopeSetting(h, {
				key: "retention",
				props: {
					label: germanLabel,
					description: "Ältere Läufe und ihre Daten werden gelöscht, sobald sie diese Grenze überschreiten.",
					options: [
						{ value: "30", label: "30 days" },
						{ value: "90", label: "90 days" },
						{ value: "3650", label: "10 years, for auditors and regulators in every region", lockedReason: "Needs the Enterprise plan, which an owner of Northwind Industries Holdings has to buy" },
					],
					levels: [org, ...above.slice(1), here],
					control: "select",
					can: ["edit"],
					outcome: refused("value", "A policy set at Northwind Industries Holdings (Asia-Pacific) Pte. Ltd. keeps this at 30 days for every team in 亚太区. Ask an owner to change it there."),
				},
				onEmit: {
					RequestedInherit: () => Message.UpdatedRetention({ value: null }),
					RequestedChange: ({ value }) => Message.UpdatedRetention({ value }),
				},
			}),
			ScopeSetting(h, {
				key: "review",
				props: {
					label: "Review before publishing",
					options: [{ value: "required", label: "Required" }, { value: "off", label: "Not required" }],
					levels: [{ ...org, value: "required", enforced: true }, here],
					can: [],
					readOnlyReason: "Only owners change this, and Aleksandra Wiśniewska-Kowalczyk enforced it for the whole organization.",
				},
			}),
		)
	},
})

export const example = { title: "Worst case" }
