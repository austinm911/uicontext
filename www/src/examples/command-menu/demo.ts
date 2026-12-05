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

const status = (id: string, label: string, progress: number) => ({
	id: `status:${id}`,
	label,
	parent: "status",
	glyph: { _tag: "Ring" as const, color: progress === 1 ? color.done : color.caution, progress, label },
})

const commands: ReadonlyArray<CommandItem> = [
	{ id: "status", label: "Change status…", group: "Issue", shortcut: ["S"], hint: "In Progress" },
	status("todo", "Todo", 0),
	status("doing", "In Progress", 0.5),
	status("done", "Done", 1),
	{ id: "assign", label: "Assign to…", group: "Issue", shortcut: ["A"], keywords: ["owner"] },
	{ id: "assign:ada", label: "Ada Lovelace", parent: "assign" },
	{ id: "assign:grace", label: "Grace Hopper", parent: "assign" },
	{ id: "copy-link", label: "Copy issue link", group: "Issue", shortcut: ["⌘", "⇧", "C"] },
	{ id: "archive", label: "Archive issue", group: "Issue", disabled: "Only admins can archive" },
	{ id: "delete", label: "Delete issue", group: "Issue", consequential: true, keywords: ["remove"] },
	{ id: "go-inbox", label: "Go to inbox", group: "Navigation", shortcut: ["G", "I"] },
	{ id: "go-mine", label: "Go to my issues", group: "Navigation", shortcut: ["G", "M"] },
	{ id: "ask", label: "Ask Scout about this issue", group: "Agent" },
]

const Message = UiSchema.TaggedEnum({ RequestedCommand: { id: Schema.String } })

export const IssueCommands = Html.component({
	name: "IssueCommands",
	model: Schema.Struct({ ran: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ ran: null }),
	update: { RequestedCommand: ($, { id }) => $.evolve({ ran: id }) },
	view: (h, { ran }) =>
		h.div.attrs(sx(styles.stack)).children(
			CommandMenu(h, {
				props: { commands, context: "ENG-142 Sign-in link expires early", trigger: "Search or run a command" },
				onEmit: {
					RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
					RequestedSearch: () => undefined,
					RequestedOpen: () => undefined,
					RequestedClose: () => undefined,
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.ran) }).children(ran === null ? "Press ⌘K, or click the button." : `Ran “${commands.find((command) => command.id === ran)?.label ?? ran}”`),
		),
})

export const example = { title: "Issue commands" }
