import type { Item, SavedView, Value } from "../../domain/Record.ts"
import type { CommandItem } from "../../kit/CommandMenu.ts"
import { issueFields, issueShortcuts } from "./domain/Issue.ts"

// The command menu's commands, shared by every page: Mod+K jumps to any view or issue from anywhere,
// and on one issue it changes that issue's fields too. Ids carry what to do, so a page reads a run
// command with `commandOf` and needs no table of its own.

export type TrackerCommand =
	| { readonly _tag: "view"; readonly id: string }
	| { readonly _tag: "issue"; readonly id: string }
	| { readonly _tag: "set"; readonly key: string; readonly value: Value }
	| { readonly _tag: "create" }

const NONE = ":none"

/** What a command id asks for, or undefined for a page of choices. */
export const commandOf = (id: string): TrackerCommand | undefined => {
	if (id === "create") return { _tag: "create" }
	const [kind, key, value] = id.split("|")
	if (kind === "view" && key !== undefined) return { _tag: "view", id: key }
	if (kind === "issue" && key !== undefined) return { _tag: "issue", id: key }
	if (kind === "set" && key !== undefined && value !== undefined) return { _tag: "set", key, value: value === NONE ? null : value }
	return undefined
}

const statusGlyph = (issue: Item) => issueFields[0]?.options?.find((o) => o.value === issue.values["status"])?.glyph

/** Jump to any saved view or issue, and start a new issue where the page can. */
export const navigationCommands = (issues: ReadonlyArray<Item>, views: ReadonlyArray<SavedView>, options: { readonly create: boolean }): ReadonlyArray<CommandItem> => [
	...(options.create ? [{ id: "create", label: "New issue", group: "Issues", keywords: ["create", "add"], shortcut: ["C"] }] : []),
	...views.map((view) => ({ id: `view|${view.id}`, label: view.label, group: "Views", keywords: ["go to", "view"] })),
	...issues.map((issue) => {
		const glyph = statusGlyph(issue)
		return {
			id: `issue|${issue.id}`,
			label: issue.title,
			group: "Issues",
			hint: issue.prefix ?? `ENG-${issue.id}`,
			keywords: [issue.prefix ?? "", issue.id],
			...(glyph === undefined ? {} : { glyph }),
		}
	}),
]

/** Change a field of `issue`: a page of choices per field, the current one marked. */
export const issueCommands = (issue: Item): ReadonlyArray<CommandItem> => {
	const out: Array<CommandItem> = []
	for (const shortcut of issueShortcuts) {
		const field = issueFields.find((f) => f.key === shortcut.field)
		if (field?.options === undefined) continue
		const current = issue.values[field.key] ?? null
		const parent = `field|${field.key}`
		out.push({ id: parent, label: `Change ${field.label.toLowerCase()}…`, group: "This issue", shortcut: [shortcut.key.toUpperCase()] })
		if (field.kind === "person") {
			out.push({ id: `set|${field.key}|${NONE}`, parent, label: field.empty ?? "None", ...(current === null ? { hint: "Current" } : {}) })
		}
		for (const option of field.options) {
			out.push({
				id: `set|${field.key}|${option.value}`,
				parent,
				label: option.label,
				keywords: [field.label],
				...(option.glyph === undefined ? {} : { glyph: option.glyph }),
				...(option.value === current ? { hint: "Current" } : {}),
			})
		}
	}
	return out
}
