import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { inAddons, InputAddons } from "../../../../src/InputAddons.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

const Message = UiSchema.TaggedEnum({
	ChangedQuery: { value: Schema.String },
	ClearedQuery: {},
	ChangedSlug: { value: Schema.String },
	ToggledKey: {},
})

const searchIcon = <M>(h: Html.H<M>) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" }).children(h.path.attrs({ d: "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM14.5 14.5l-3.6-3.6" }))
const eye = <M>(h: Html.H<M>, open: boolean) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" }).children(
		h.path.attrs({ d: open ? "M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" : "M2 2l12 12M6.6 6.6a2 2 0 0 0 2.8 2.8M4.2 4.4C2.5 5.6 1.5 8 1.5 8S4 12.5 8 12.5c1.3 0 2.4-.4 3.4-1M7 3.6c.3 0 .7-.1 1-.1 4 0 6.5 4.5 6.5 4.5s-.5 1-1.5 2" }),
	)

// a workspace's settings: search with a key hint, a URL with its fixed start, and an API key you can show
export const WorkspaceSettings = Html.component({
	name: "WorkspaceSettings",
	model: Schema.Struct({ query: Schema.String, slug: Schema.String, shown: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ query: "", slug: "northwind", shown: false }),
	update: {
		ChangedQuery: ($, { value }) => $.evolve({ query: value }),
		ClearedQuery: ($) => $.evolve({ query: "" }),
		ChangedSlug: ($, { value }) => $.evolve({ slug: value }),
		ToggledKey: ($) => $.evolve({ shown: (s) => !s }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.form)).children(
			InputAddons(
				h,
				{ start: [{ icon: searchIcon(h) }], end: model.query === "" ? [{ kbd: "mod+k" }] : [{ button: { label: "Clear", onPress: Message.ClearedQuery() } }] },
				Input(h, { style: inAddons })
					.attrs({ type: "search", placeholder: "Search settings", "aria-label": "Search settings" })
					.value(model.query)
					.on("input", ({ value }) => Message.ChangedQuery({ value })),
			),
			FormField(h, { id: "slug", label: "Workspace URL", hint: "Letters, numbers and dashes." }, (field) =>
				InputAddons(
					h,
					{ dir: "ltr", start: [{ text: "app.acme.com/" }] },
					Input(h, { style: inAddons }).attrs({ ...field, autocomplete: "off", spellcheck: "false" }).value(model.slug).on("input", ({ value }) => Message.ChangedSlug({ value })),
				)),
			FormField(h, { id: "api-key", label: "API key" }, (field) =>
				InputAddons(
					h,
					{ dir: "ltr", end: [{ button: { label: model.shown ? "Hide key" : "Show key", icon: eye(h, !model.shown), iconOnly: true, onPress: Message.ToggledKey() } }] },
					Input(h, { style: inAddons }).attrs({ ...field, type: model.shown ? "text" : "password", readonly: "", autocomplete: "off" }).value("sk_live_51Hq8vT2eZvKYlo2C0f9w"),
				)),
		),
})

export const example = { title: "Search, a URL and a secret" }
