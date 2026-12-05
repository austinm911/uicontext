import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { MultiSelect } from "../../../../src/MultiSelect.ts"

const Message = UiSchema.TaggedEnum({ ChangedTeams: { selected: Schema.Array(Schema.String) } })

const teams = [
	{ value: "design", label: "Design" },
	{ value: "platform", label: "Platform" },
	{ value: "growth", label: "Growth" },
]

export const Teams = (h: Html.H<typeof Message.Type>, selected: ReadonlyArray<string>) =>
	MultiSelect(h, {
		props: { label: "Teams", options: teams, selected },
		onEmit: { RequestedSelected: ({ selected }) => Message.ChangedTeams({ selected }) },
	})
