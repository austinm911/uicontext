import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type CheckboxChoice, CheckboxGroup } from "../../../../src/CheckboxGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 28rem)" } })

const Message = UiSchema.TaggedEnum({ ChangedTopics: { value: Schema.Array(Schema.String) }, ChangedRegions: { value: Schema.Array(Schema.String) } })

const topics: ReadonlyArray<CheckboxChoice> = [
	{ value: "long", label: longTitle, description: `Sent to the webhook at ${longUrl}` },
	{ value: "de", label: germanLabel },
	{ value: "x", label: "x" },
	{ value: "rtl", label: "ملخص أسبوعي", description: "كل يوم اثنين الساعة ٩:٠٠" },
	{ value: "cjk", label: "安全警报", description: "管理员始终开启", disabled: true },
]

// 48 regions in two columns, the most allowed reached
const regions: ReadonlyArray<CheckboxChoice> = Array.from({ length: 48 }, (_, i) => ({ value: `r${i}`, label: `region-${String(i + 1).padStart(2, "0")}` }))

// a 120-character label with a link under it, a German compound, one letter, Arabic, a locked choice, nothing chosen and the error showing; 48 choices at their limit
export const CheckboxGroupWorstCase = Html.component({
	name: "CheckboxGroupWorstCase",
	model: Schema.Struct({ topics: Schema.Array(Schema.String), regions: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ topics: ["cjk"], regions: regions.slice(0, 10).map((r) => r.value) }),
	update: {
		ChangedTopics: ($, { value }) => $.evolve({ topics: value }),
		ChangedRegions: ($, { value }) => $.evolve({ regions: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			CheckboxGroup(h, {
				id: "worst-topics",
				legend: "Email me about every change to issues, reviews and invoices in workspaces I belong to",
				description: "Pick at least two.",
				options: topics,
				value: model.topics,
				all: "Everything",
				min: 2,
				showErrors: true,
				onChange: (value) => Message.ChangedTopics({ value }),
			}),
			CheckboxGroup(h, {
				id: "worst-regions",
				legend: "Regions",
				options: regions,
				value: model.regions,
				all: "All regions",
				max: 10,
				columns: true,
				onChange: (value) => Message.ChangedRegions({ value }),
			}),
		),
})

export const example = { title: "Worst case" }
