import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { MultiSelect, type MultiSelectOption } from "../../../../src/MultiSelect.ts"
import { sx } from "../../../../src/Sx.ts"
import { reviewers } from "../_shared/people.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 28rem)" } })

const people: ReadonlyArray<MultiSelectOption> = reviewers.map((p) => ({
	value: p.id,
	label: p.name,
	glyph: { _tag: "Person", id: p.id, name: p.name, agent: false, ...(p.presence === undefined ? {} : { presence: p.presence }) },
	description: `${p.id}@northwind.example`,
}))

const Message = UiSchema.TaggedEnum({ ChangedAssignees: { selected: Schema.Array(Schema.String) } })

// an issue's assignees: pick from the team, by name or email
export const IssueAssignees = Html.component({
	name: "IssueAssignees",
	model: Schema.Struct({ assignees: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ assignees: ["ada", "mira"] }),
	update: { ChangedAssignees: ($, { selected }) => $.evolve({ assignees: selected }) },
	view: (h, { assignees }) =>
		h.div.attrs(sx(styles.wrap)).children(
			MultiSelect(h, {
				props: { label: "Assignees", options: people, selected: assignees, placeholder: "Assign people", name: "assignees" },
				onEmit: { RequestedSelected: ({ selected }) => Message.ChangedAssignees({ selected }) },
			}),
		),
})

export const example = { title: "Assignees", uses: "avatar" }
