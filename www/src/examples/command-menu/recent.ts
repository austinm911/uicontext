import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type CommandItem, CommandMenu } from "../../../../src/CommandMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.lg },
	ran: { margin: 0, color: color.muted, fontSize: font.sm },
})

const commands: ReadonlyArray<CommandItem> = [
	{ id: "go-inbox", label: "Go to inbox", group: "Navigation", shortcut: ["G", "I"] },
	{ id: "go-cycle", label: "Go to current cycle", group: "Navigation", shortcut: ["G", "C"] },
	{ id: "go-roadmap", label: "Go to roadmap", group: "Navigation" },
	{ id: "theme", label: "Change theme…", group: "Preferences" },
	{ id: "theme:light", label: "Light", parent: "theme" },
	{ id: "theme:dark", label: "Dark", parent: "theme" },
	{ id: "theme:system", label: "Match the system", parent: "theme" },
	{ id: "shortcuts", label: "Show keyboard shortcuts", group: "Help", shortcut: ["?"] },
	{ id: "export", label: "Export workspace as CSV", group: "Workspace", keywords: ["download", "backup"] },
]

const Message = UiSchema.TaggedEnum({ RequestedCommand: { id: Schema.String } })

export const RecentCommands = Html.component({
	name: "RecentCommands",
	// the app keeps what ran lately, latest first, and hands it back as `recent`
	model: Schema.Struct({ recent: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ recent: ["theme:dark", "go-cycle"] }),
	update: {
		RequestedCommand: ($, { id }) => $.evolve({ recent: (recent) => [id, ...recent.filter((r) => r !== id)].slice(0, 5) }),
	},
	view: (h, { recent }) =>
		h.div.attrs(sx(styles.stack)).children(
			CommandMenu(h, {
				props: { agentId: "command-menu:recent", commands, recent, trigger: "Jump to…", shortcut: false },
				onEmit: {
					RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
					RequestedSearch: () => undefined,
					RequestedOpen: () => undefined,
					RequestedClose: () => undefined,
				},
			}),
			h.p.attrs(sx(styles.ran)).children("Try “gtr” for Go to roadmap, or “csv”."),
		),
})

export const example = {
	title: "Recent commands and loose matching",
	description: "Pass `recent` and the menu opens on what the person ran last. Letters in order find a command, so “chth” finds Change theme.",
	order: 1,
}
