import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { FormField, Input, Textarea } from "../../../../src/FormControls.ts"
import { SettingsBody, SettingsSaveBar, SettingsSection } from "../../../../src/kit/Settings.ts"
import { ShowText } from "../../../../src/kit/ShowText.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { inlineSize: "100%", blockSize: 560, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	form: { display: "contents" },
})

const Workspace = Schema.Struct({ name: Schema.String, url: Schema.String, about: Schema.String })
type Workspace = typeof Workspace.Type

const Message = UiSchema.TaggedEnum({
	Edited: { field: Schema.Literals(["name", "url", "about"]), value: Schema.String },
	Saved: {},
	Discarded: {},
	SucceededSave: {},
	FailedSave: { reason: Schema.String },
	ClearedSaved: {},
})

// Stands in for the server: a web address that's taken is refused.
const SaveWorkspace = Command.make("WorkspaceSettings.Save", { args: { url: Schema.String } }, ({ url }) =>
	Effect.sleep("700 millis").pipe(
		Effect.as(url === "acme" ? Message.FailedSave({ reason: "That web address is taken. Choose another." }) : Message.SucceededSave()),
	))
const WaitThenClear = Command.make("WorkspaceSettings.WaitThenClear", {}, () => Effect.sleep("2 seconds").pipe(Effect.as(Message.ClearedSaved())))

const changes = (a: Workspace, b: Workspace) => (["name", "url", "about"] as const).filter((k) => a[k] !== b[k]).length

export const WorkspaceSettings = Html.component({
	name: "WorkspaceSettings",
	model: Schema.Struct({
		saved: Workspace,
		draft: Workspace,
		state: Schema.Literals(["clean", "dirty", "saving", "saved", "failed"]),
		error: Schema.NullOr(Schema.String),
	}),
	message: Message,
}).make({
	init: () => {
		const saved = { name: "Northwind", url: "northwind", about: "Freight scheduling for regional carriers." }
		return { saved, draft: saved, state: "clean" as const, error: null }
	},
	update: {
		Edited: ($, { field, value }) => {
			const draft = { ...$.model.draft, [field]: value }
			return $.evolve({ draft, state: changes(draft, $.model.saved) === 0 ? "clean" : "dirty", error: null })
		},
		Saved: ($) => ($.model.state === "saving" ? $.model : $.evolve({ state: "saving" }).run(SaveWorkspace.make({ url: $.model.draft.url }))),
		Discarded: ($) => $.evolve({ draft: $.model.saved, state: "clean", error: null }),
		SucceededSave: ($) => $.evolve({ saved: $.model.draft, state: "saved" }).run(WaitThenClear.make()),
		FailedSave: ($, { reason }) => $.evolve({ state: "failed", error: reason }),
		ClearedSaved: ($) => ($.model.state === "saved" ? $.evolve({ state: "clean" }) : $.model),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.form.attrs({ "aria-label": "Workspace settings", ...sx(styles.form) }).on("submit", Message.Saved()).children(
				SettingsBody(h, {
					title: "Workspace",
					lead: "Changes here apply to everyone once you save them.",
					children: [
						SettingsSection(h, {
							title: "Profile",
							card: "padded",
							children: [
								FormField(h, { id: "ws-name", label: "Name" }, (attrs) =>
									Input(h).attrs({ ...attrs, required: "" }).value(model.draft.name).on("input", ({ value }) => Message.Edited({ field: "name", value }))),
								FormField(h, {
									id: "ws-url", label: "Web address", description: "northwind.example/…  Try “acme” to see a refusal.",
									...(model.state === "failed" && model.error !== null ? { error: model.error } : {}),
								}, (attrs) =>
									Input(h).attrs({ ...attrs, required: "" }).value(model.draft.url).on("input", ({ value }) => Message.Edited({ field: "url", value }))),
								FormField(h, { id: "ws-about", label: "About" }, (attrs) =>
									Textarea(h).attrs({ ...attrs, rows: "3" }).value(model.draft.about).onMount(ShowText({ value: model.draft.about })).on("input", ({ value }) => Message.Edited({ field: "about", value }))),
							],
						}),
						SettingsSaveBar(h, {
							state: model.state,
							changes: changes(model.draft, model.saved),
							...(model.error === null ? {} : { error: model.error }),
							onSave: Message.Saved(),
							onDiscard: Message.Discarded(),
						}),
					],
				}),
			),
		),
})

export const example = {
	title: "Save changes together",
	description: "Edits wait in a bar that counts them, with Discard and Save. Leaving the page with changes asks first; a refusal stays with the field it's about.",
	stage: "fill",
	uses: "form-controls",
}
