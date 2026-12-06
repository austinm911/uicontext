import type { Html } from "effect/ui/html"
import { type CommandItem, CommandMenu } from "../../../../src/CommandMenu.ts"
import { germanLabel, longTitle, longUrl, worstActors } from "../_shared/worst-data.ts"

// a command that wraps, one long German word, a URL with nowhere to break, emoji, Chinese and
// Arabic, a long shortcut, a disabled command with a long reason, a person list of hard names and a
// page of 1,284 projects
const commands: ReadonlyArray<CommandItem> = [
	{ id: "rename", label: `Rename “${longTitle}”`, group: "Issue", shortcut: ["⌘", "⌥", "⇧", "R"] },
	{ id: "notify", label: germanLabel, group: "Issue", hint: "Alle Ereignisse" },
	{ id: "open-url", label: `Open ${longUrl}`, group: "Issue" },
	{ id: "assign", label: "Assign to…", group: "Issue", shortcut: ["A"], hint: worstActors[1]?.name ?? "" },
	...worstActors.map((actor) => ({
		id: `assign:${actor.id}`,
		label: actor.name,
		parent: "assign",
		glyph: { _tag: "Person" as const, id: actor.id, name: actor.name, agent: actor.kind === "agent" },
	})),
	{ id: "move", label: "Move to project…", group: "Issue", hint: "1,284 projects" },
	...Array.from({ length: 1284 }, (_, i) => ({ id: `move:${i}`, label: `Project ${String(i + 1).padStart(4, "0")}`, parent: "move" })),
	{ id: "archive", label: "Archive issue", group: "Issue", disabled: "Only workspace owners and admins of Northwind Industries Holdings can archive issues" },
	{ id: "delete", label: "Delete issue and 1,284 comments", group: "Issue", consequential: true },
	{ id: "party", label: "🎉 Celebrate", group: "Fun" },
	{ id: "cjk", label: "转到收件箱", group: "导航", shortcut: ["G", "I"] },
	{ id: "rtl", label: "الانتقال إلى المهام", group: "التنقل" },
	{ id: "x", label: "X", group: "X" },
]

export const CommandMenuWorstCase = <M>(h: Html.H<M>) =>
	CommandMenu(h, {
		props: {
			commands,
			context: `ENG-10284 ${longTitle}`,
			trigger: "Search or run a command",
			shortcut: false,
			recent: ["rename", "assign:christopher", "move:1283"],
		},
	})

export const example = { title: "Worst case" }
