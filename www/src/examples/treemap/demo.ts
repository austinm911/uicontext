import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Treemap } from "../../../../src/charts/Treemap.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm },
	picked: { margin: 0, fontSize: font.sm, color: color.muted },
})

const usd = { style: "currency", currency: "USD" } as const

const groups = [
	{ id: "compute", label: "Compute" },
	{ id: "data", label: "Data" },
	{ id: "network", label: "Network" },
	{ id: "other", label: "Other" },
]

const items = [
	{ id: "ec2", label: "Instances", value: 18_420, group: "compute" },
	{ id: "lambda", label: "Functions", value: 3_910, group: "compute" },
	{ id: "k8s", label: "Kubernetes", value: 7_260, group: "compute" },
	{ id: "rds", label: "Postgres", value: 9_840, group: "data" },
	{ id: "s3", label: "Object storage", value: 4_120, group: "data" },
	{ id: "redis", label: "Redis", value: 1_980, group: "data" },
	{ id: "warehouse", label: "Warehouse", value: 6_350, group: "data" },
	{ id: "cdn", label: "CDN", value: 2_870, group: "network" },
	{ id: "egress", label: "Egress", value: 3_440, group: "network" },
	{ id: "lb", label: "Load balancers", value: 1_150, group: "network" },
	{ id: "logs", label: "Logs", value: 2_260, group: "other" },
	{ id: "secrets", label: "Secrets", value: 140, group: "other" },
	{ id: "dns", label: "DNS", value: 60, group: "other" },
]

const Message = UiSchema.TaggedEnum({ Picked: { id: Schema.String } })

// a month's cloud bill by service, grouped; press a tile to open that service
export const CloudSpend = Html.component({
	name: "CloudSpend",
	model: Schema.Struct({ picked: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ picked: null }),
	update: { Picked: ($, { id }) => $.evolve({ picked: id }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Treemap(h, { label: "Cloud spend, November", items, groups, format: usd, onSelect: (id) => Message.Picked({ id }) }),
			h.p.attrs({ role: "status", ...sx(styles.picked) }).children(model.picked === null ? "Press a service to open its costs." : `Opened ${items.find((i) => i.id === model.picked)?.label ?? ""}.`),
		),
})

export const example = { title: "Cloud spend by service" }
