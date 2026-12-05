import type { Html } from "effect/ui/html"
import { type CommandItem, CommandMenu } from "../../../kit/CommandMenu.ts"

// The command menu every page mounts: Mod+K opens it, and a run command comes back to the page by
// id. Only one page shows at a time, so there's one menu listening for Mod+K.

export const TrackerCommands = <M>(h: Html.H<M>, options: {
	readonly commands: ReadonlyArray<CommandItem>
	readonly context?: string | null | undefined
	readonly placeholder?: string | undefined
	readonly onCommand: (id: string) => M
}) =>
	CommandMenu(h, {
		key: "commands",
		props: {
			label: "Commands",
			agentId: "issue-tracker-commands",
			placeholder: options.placeholder ?? "Type a command or search…",
			context: options.context ?? null,
			commands: options.commands,
		},
		onEmit: { RequestedCommand: ({ id }) => options.onCommand(id), RequestedSearch: () => undefined, RequestedOpen: () => undefined, RequestedClose: () => undefined },
	})
