import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Tabs } from "../../../../src/kit/Tabs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	// narrower than the tabs, as in a side panel or on a phone
	frame: { inlineSize: "min(100%, 22rem)" },
	panel: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Section = Schema.Literals(["overview", "activity", "runs", "files", "connections", "secrets", "members", "settings"])
type Section = typeof Section.Type

const labels: Record<Section, string> = {
	overview: "Overview",
	activity: "Activity",
	runs: "Runs",
	files: "Files",
	connections: "Connections",
	secrets: "Secrets",
	members: "Members",
	settings: "Settings",
}
const sections = Section.literals.map((value) => ({ value, label: labels[value] }))

const Message = UiSchema.TaggedEnum({ SelectedSection: { section: Section } })

export const WorkflowSections = Html.component({
	name: "WorkflowSections",
	model: Schema.Struct({ section: Section }),
	message: Message,
}).make({
	// opens on a tab past the edge: it scrolls into view
	init: () => ({ section: "secrets" }),
	update: { SelectedSection: ($, { section }) => $.evolve({ section }) },
	view: (h, { section }) =>
		h.div.attrs(sx(styles.frame)).children(
			Tabs(h, {
				label: "Workflow",
				value: section,
				items: sections,
				panelMode: "shared",
				onSelect: (section) => Message.SelectedSection({ section }),
				panel: (section) => h.p.attrs(sx(styles.panel)).children(`${labels[section]}: the Invoice sync workflow`),
			}),
		),
})

export const example = {
	title: "More tabs than room",
	description: "The row scrolls sideways and fades at the edge that hides more. The selected tab stays in view, whether a click, the arrow keys or the app picked it.",
	order: 2,
}
