import { Option } from "effect"
import type { Item, Property, SavedView, Value } from "../../domain/Record.ts"
import type { CommandItem } from "../../kit/CommandMenu.ts"
import { issueShortcuts, type RelationKey, statusGlyph } from "./domain/Issue.ts"
import { cycleName, cycleState, teams, type Workspace } from "./domain/Workspace.ts"
import { IssueTrackerRoute, MINE } from "./routes.ts"

// The command menu's commands, shared by every page: Mod+K jumps anywhere and starts a new issue,
// and on one issue it changes that issue's fields and relations too. Ids carry what to do, so a page
// reads a run command with `commandOf` and needs no table of its own.

export type TrackerCommand =
	| { readonly _tag: "go"; readonly route: IssueTrackerRoute }
	| { readonly _tag: "set"; readonly key: string; readonly value: Value }
	| { readonly _tag: "toggle"; readonly key: string; readonly value: string }
	| { readonly _tag: "relate"; readonly key: RelationKey; readonly target: string }
	| { readonly _tag: "create" }
	| { readonly _tag: "shortcuts" }

const NONE = ":none"
const go = (route: IssueTrackerRoute) => `go|${IssueTrackerRoute.print(route)}`

/** What a command id asks for, or undefined for a page of choices. */
export const commandOf = (id: string): TrackerCommand | undefined => {
	if (id === "create") return { _tag: "create" }
	if (id === "shortcuts") return { _tag: "shortcuts" }
	const [kind, key, value] = id.split("|")
	if (kind === "go" && key !== undefined) {
		return Option.match(IssueTrackerRoute.parse(key), { onNone: () => undefined, onSome: (route) => ({ _tag: "go" as const, route }) })
	}
	if (kind === "set" && key !== undefined && value !== undefined) return { _tag: "set", key, value: value === NONE ? null : value }
	if (kind === "toggle" && key !== undefined && value !== undefined) return { _tag: "toggle", key, value }
	if (kind === "relate" && key !== undefined && value !== undefined) return { _tag: "relate", key: key as RelationKey, target: value }
	return undefined
}

/** Jump to any screen, saved view, cycle, project or issue, and start a new issue. */
export const navigationCommands = (issues: ReadonlyArray<Item>, views: ReadonlyArray<SavedView>, workspace: Workspace | undefined, now: string): ReadonlyArray<CommandItem> => {
	const current = workspace?.cycles.find((c) => cycleState(c, now) === "current")
	return [
		{ id: "create", label: "New issue", group: "Issues", keywords: ["create", "add"], shortcut: ["C"] },
		{ id: go(IssueTrackerRoute.Inbox()), label: "Go to Inbox", group: "Go to", shortcut: ["G", "I"] },
		{ id: go(IssueTrackerRoute.MyIssues()), label: "Go to My issues", group: "Go to", shortcut: ["G", "M"] },
		{ id: go(IssueTrackerRoute.Triage()), label: "Go to Triage", group: "Go to", shortcut: ["G", "T"] },
		{ id: go(IssueTrackerRoute.Cycles()), label: "Go to Cycles", group: "Go to", shortcut: ["G", "C"] },
		...(current === undefined ? [] : [{ id: go(IssueTrackerRoute.Cycle({ params: { id: current.id } })), label: `Go to the current cycle (${cycleName(current)})`, group: "Go to", keywords: ["cycle", "sprint"] }]),
		{ id: go(IssueTrackerRoute.Projects()), label: "Go to Projects", group: "Go to", shortcut: ["G", "P"] },
		{ id: "shortcuts", label: "Keyboard shortcuts", group: "Help", keywords: ["keys", "help"], shortcut: ["?"] },
		...teams.map((t) => ({ id: go(IssueTrackerRoute.Team({ params: { team: t.id } })), label: `${t.name} team`, group: "Teams", keywords: [t.key, "team"] })),
		...views.filter((v) => !v.id.startsWith(MINE)).map((view, index) => ({
			id: go(index === 0 ? IssueTrackerRoute.Issues() : IssueTrackerRoute.View({ params: { view: view.id } })), label: view.label, group: "Views", keywords: ["view"],
		})),
		...(workspace?.projects ?? []).map((p) => ({ id: go(IssueTrackerRoute.Project({ params: { id: p.id } })), label: p.name, group: "Projects", keywords: ["project"], glyph: { _tag: "Swatch" as const, color: p.color } })),
		...issues.map((issue) => {
			const glyph = statusGlyph(issue.values["status"])
			return {
				id: go(IssueTrackerRoute.Issue({ params: { id: issue.id } })),
				label: issue.title,
				group: "Issues",
				hint: issue.id,
				keywords: [issue.id],
				...(glyph === undefined ? {} : { glyph }),
			}
		}),
	]
}

const relationCommands: ReadonlyArray<readonly [RelationKey, string]> = [
	["blocks", "Mark as blocking…"],
	["blockedBy", "Mark as blocked by…"],
	["related", "Relate to…"],
	["duplicateOf", "Mark as duplicate of…"],
	["parent", "Set parent issue…"],
]

/** Change a field of `issue`, or relate it to another: a page of choices for each, the current one marked. */
export const issueCommands = (issue: Item, fields: ReadonlyArray<Property>, issues: ReadonlyArray<Item>): ReadonlyArray<CommandItem> => {
	const out: Array<CommandItem> = []
	const order = ["status", "assignee", "labels", "priority", "estimate", "cycle", "project"]
	for (const key of order) {
		const field = fields.find((f) => f.key === key)
		if (field?.options === undefined) continue
		const shortcut = issueShortcuts.find((s) => s.field === key)
		const current = issue.values[field.key] ?? null
		const parent = `field|${field.key}`
		out.push({ id: parent, label: `Change ${field.label.toLowerCase()}…`, group: "This issue", ...(shortcut === undefined ? {} : { shortcut: [shortcut.key.toUpperCase()] }) })
		const many = field.kind === "multiSelect"
		if (!many && (field.kind === "person" || field.empty !== undefined)) {
			out.push({ id: `set|${field.key}|${NONE}`, parent, label: field.empty ?? "None", ...(current === null ? { hint: "Current" } : {}) })
		}
		for (const option of field.options) {
			const on = many ? Array.isArray(current) && current.includes(option.value) : option.value === current
			out.push({
				id: many ? `toggle|${field.key}|${option.value}` : `set|${field.key}|${option.value}`,
				parent,
				label: option.label,
				keywords: [field.label],
				...(option.glyph === undefined ? {} : { glyph: option.glyph }),
				...(on ? { hint: many ? "✓" : "Current" } : {}),
			})
		}
	}
	for (const [key, label] of relationCommands) {
		const parent = `relation|${key}`
		out.push({ id: parent, label, group: "Relations" })
		for (const other of issues) {
			if (other.id === issue.id) continue
			const glyph = statusGlyph(other.values["status"])
			out.push({ id: `relate|${key}|${other.id}`, parent, label: other.title, hint: other.id, keywords: [other.id], ...(glyph === undefined ? {} : { glyph }) })
		}
	}
	return out
}

/** The value a relation command asks for: one more issue in a list, or the one issue. */
export const relatedValue = (issue: Item, key: RelationKey, target: string): Value => {
	if (key === "parent" || key === "duplicateOf") return target
	const current = issue.values[key]
	const list = Array.isArray(current) ? current : []
	return list.includes(target) ? list : [...list, target]
}
