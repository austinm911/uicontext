import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { MultiSelect, type MultiSelectOption } from "../../../../src/MultiSelect.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 28rem)" } })

// hard names with an address that has nowhere to break, then 1,284 people to filter through
const people: ReadonlyArray<MultiSelectOption> = [
	...worstActors.map((a, i) => ({
		value: a.id,
		label: a.name,
		glyph: { _tag: "Person" as const, id: a.id, name: a.name, agent: a.kind === "agent" },
		...(i === 0 ? { description: longEmail } : i === 3 ? {} : { description: `${a.id}@example.com` }),
		...(i === 2 ? { disabled: true } : {}),
	})),
	...Array.from({ length: 1284 - worstActors.length }, (_, i) => ({ value: `m${i}`, label: `Member ${String(i + 1).padStart(4, "0")}`, description: `member${i + 1}@example.com` })),
]

const regions: ReadonlyArray<MultiSelectOption> = [
	{ value: "de", label: germanLabel },
	{ value: "jp", label: "東京（アジア太平洋北東部）" },
	{ value: "ae", label: "الإمارات العربية المتحدة" },
	{ value: "x", label: "X" },
]

const Message = UiSchema.TaggedEnum({
	ChangedPeople: { selected: Schema.Array(Schema.String) },
	ChangedRegions: { selected: Schema.Array(Schema.String) },
})

// every hard name picked so the chips wrap, a disabled option, and a list that's full at its max
export const MultiSelectWorstCase = Html.component({
	name: "MultiSelectWorstCase",
	model: Schema.Struct({ people: Schema.Array(Schema.String), regions: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ people: worstActors.filter((_, i) => i !== 2).map((a) => a.id), regions: ["de", "jp", "ae"] }),
	update: {
		ChangedPeople: ($, { selected }) => $.evolve({ people: selected }),
		ChangedRegions: ($, { selected }) => $.evolve({ regions: selected }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			MultiSelect(h, {
				key: "people",
				props: { label: "Assignees", options: people, selected: model.people, description: "Pick from 1,284 people in Northwind Industries Holdings." },
				onEmit: { RequestedChange: ({ selected }) => Message.ChangedPeople({ selected }) },
			}),
			MultiSelect(h, {
				key: "regions",
				props: { label: "Regions", options: regions, selected: model.regions, max: 3 },
				onEmit: { RequestedChange: ({ selected }) => Message.ChangedRegions({ selected }) },
			}),
		),
})

export const example = { title: "Worst case" }
