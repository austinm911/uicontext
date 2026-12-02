import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AccountMenu } from "../../../../src/kit/AccountMenu.ts"

const Message = UiSchema.TaggedEnum({ RequestedSwitchWorkspace: { id: Schema.String }, RequestedSignOut: {} })

export const Account = (h: Html.H<typeof Message.Type>) =>
	AccountMenu(h, {
		props: {
			person: { id: "maya", name: "Maya Chen", kind: "person", email: "maya@northwind.example" },
			workspace: { id: "northwind", name: "Northwind Freight" },
			workspaces: [
				{ id: "northwind", name: "Northwind Freight" },
				{ id: "halcyon", name: "Halcyon Health" },
			],
		},
		onEmit: {
			RequestedWorkspace: ({ id }) => Message.RequestedSwitchWorkspace({ id }),
			RequestedItem: () => undefined,
			RequestedSignOut: () => Message.RequestedSignOut(),
		},
	})
