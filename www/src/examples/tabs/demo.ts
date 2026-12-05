import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { Tabs } from "../../../../src/kit/Tabs.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	panel: { inlineSize: "min(100%, 30rem)", minBlockSize: 140 },
})

const Tab = Schema.Literals(["overview", "members", "settings"])
const Message = UiSchema.TaggedEnum({
	SelectedTab: { tab: Tab },
	UpdatedName: { name: Schema.String },
})

export const ProjectTabs = Html.component({
	name: "ProjectTabs",
	model: Schema.Struct({ tab: Tab, name: Schema.String }),
	message: Message,
}).make({
	init: () => ({ tab: "overview", name: "Website refresh" }),
	update: {
		SelectedTab: ($, { tab }) => $.evolve({ tab }),
		UpdatedName: ($, { name }) => $.evolve({ name }),
	},
	view: (h, { tab, name }) =>
		h.div.attrs(sx(styles.panel)).children(
			Tabs(h, {
				label: "Project",
				value: tab,
				items: [
					{ value: "overview", label: "Overview" },
					{ value: "members", label: "Members" },
					// keeps a half-typed name while another tab is open
					{ value: "settings", label: "Settings", keepMounted: true },
				],
				onChange: (tab) => Message.SelectedTab({ tab }),
				panel: (tab) => {
					switch (tab) {
						case "overview":
							return h.p.children(`${name} ships on December 12. 14 of 22 issues are done.`)
						case "members":
							return h.p.children("Ada Lovelace, Grace Hopper and Scout work on this project.")
						case "settings":
							return FormField(h, { id: "project-name", label: "Project name" }, (attrs) =>
								Input(h).attrs(attrs).value(name).on("input", ({ value }) => Message.UpdatedName({ name: value })))
					}
				},
			}),
		),
})

export const example = { title: "Panels", uses: "form-controls" }
