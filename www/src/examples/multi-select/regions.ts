import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { MultiSelect, type MultiSelectOption } from "../../../../src/MultiSelect.ts"
import { sx } from "../../../../src/Sx.ts"
import { color } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 28rem)" } })

const up = { _tag: "Swatch" as const, color: color.success }

const regions: ReadonlyArray<MultiSelectOption> = [
	{ value: "iad", label: "us-east-1", description: "Ashburn, Virginia", glyph: up },
	{ value: "pdx", label: "us-west-2", description: "Portland, Oregon", glyph: up },
	{ value: "fra", label: "eu-central-1", description: "Frankfurt", glyph: up },
	{ value: "dub", label: "eu-west-1", description: "Dublin", glyph: up },
	{ value: "sin", label: "ap-southeast-1", description: "Singapore · degraded, deploys paused", glyph: { _tag: "Swatch", color: color.warning }, disabled: true },
	{ value: "nrt", label: "ap-northeast-1", description: "Tokyo", glyph: up },
	{ value: "gru", label: "sa-east-1", description: "São Paulo", glyph: up },
]

const Message = UiSchema.TaggedEnum({ ChangedRegions: { selected: Schema.Array(Schema.String) } })

// where a release goes: at most three regions on the starter plan, and one is down
export const DeployRegions = Html.component({
	name: "DeployRegions",
	model: Schema.Struct({ regions: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ regions: ["iad", "fra"] }),
	update: { ChangedRegions: ($, { selected }) => $.evolve({ regions: selected }) },
	view: (h, { regions: chosen }) =>
		h.div.attrs(sx(styles.wrap)).children(
			MultiSelect(h, {
				props: { label: "Regions", options: regions, selected: chosen, max: 3, description: "Your plan deploys to three regions." },
				onEmit: { RequestedSelected: ({ selected }) => Message.ChangedRegions({ selected }) },
			}),
		),
})

export const example = {
	title: "A limit, and an option that's down",
	description: "`max` counts the picks and refuses one more. A disabled option says why it can't be picked.",
	order: 1,
}
