import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PluginMenu } from "../../../../src/kit/PluginMenu.ts"

const Message = UiSchema.TaggedEnum({
	PickedCommand: { plugin: Schema.String, command: Schema.String },
	ToggledConnector: { id: Schema.String, included: Schema.Boolean },
	ClickedManagePlugins: {},
})

// in the Composer's `tools` slot: connectors to include, and each plugin's commands
export const AddToTask = (h: Html.H<typeof Message.Type>, mailIncluded: boolean) =>
	PluginMenu(h, {
		plugins: [{ id: "finance", name: "Finance", commands: [{ name: "reconcile", description: "Match last month's invoices to payments" }] }],
		connectors: [{ id: "mail", name: "Mail", included: mailIncluded }],
		onCommand: (plugin, command) => Message.PickedCommand({ plugin, command }),
		onConnector: (id, included) => Message.ToggledConnector({ id, included }),
		onManage: Message.ClickedManagePlugins(),
	})
