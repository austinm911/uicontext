import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { CommandMenu } from "../../../../src/kit/CommandMenu.ts"

const Message = UiSchema.TaggedEnum({ RequestedCommand: { id: Schema.String } })

export const AppCommands = (h: Html.H<typeof Message.Type>) =>
	CommandMenu(h, {
		props: {
			trigger: "Search",
			commands: [
				{ id: "new-issue", label: "New issue", group: "Issue", shortcut: ["C"] },
				{ id: "go-inbox", label: "Go to inbox", group: "Navigation", shortcut: ["G", "I"] },
			],
		},
		onEmit: {
			RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
			RequestedSearch: () => undefined,
			RequestedOpen: () => undefined,
			RequestedClose: () => undefined,
		},
	})
