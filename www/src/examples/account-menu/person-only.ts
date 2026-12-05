import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { AccountMenu } from "../../../../src/AccountMenu.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ RequestedItem: { id: Schema.String }, RequestedSignOut: {} })

export const PersonalAccount = Html.component({
	name: "PersonalAccount",
	model: Schema.Struct({}),
	message: Message,
}).make({
	init: () => ({}),
	update: { RequestedItem: ($) => $.model, RequestedSignOut: ($) => $.model },
	// a personal assistant has one person and no workspaces: the button shows them
	view: (h) =>
		AccountMenu(h, {
			props: {
				agentId: "account-personal",
				person: { id: "omar", name: "Omar Haddad", kind: "person", email: "omar@halcyon.example" },
				items: [
					{ id: "preferences", label: "Preferences", href: "#preferences" },
					{ id: "connections", label: "Connected calendars", href: "#connections" },
				],
			},
			onEmit: only({
				RequestedItem: ({ id }) => Message.RequestedItem({ id }),
				RequestedSignOut: () => Message.RequestedSignOut(),
			}),
		}),
})

export const example = {
	title: "One person, no workspaces",
	description: "Without `workspace`, the button shows the person, and the menu has no Workspaces group.",
	order: 1,
}
