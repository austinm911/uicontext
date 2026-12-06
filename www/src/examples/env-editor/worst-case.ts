import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EnvEditor, EnvVar } from "../../../../src/EnvEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" } })

// a long name, a secret with nowhere to break, a URL, a one-letter name, an empty value, a name used
// twice, one a shell can't use, a value with no name, emoji and Chinese in values, then 200 more
const hard: ReadonlyArray<EnvVar> = [
	{ key: "NORTHWIND_INDUSTRIES_HOLDINGS_PROCUREMENT_SERVICE_WEBHOOK_SIGNING_SECRET_FALLBACK", value: "whsec_9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0", secret: true },
	{ key: "PUBLIC_DOCS_URL", value: longUrl },
	{ key: "X", value: "" },
	{ key: "LOG_LEVEL", value: "info" },
	{ key: "LOG_LEVEL", value: "debug" },
	{ key: "2FA-MODE", value: "strict" },
	{ key: "", value: "orphaned value" },
	{ key: "WELCOME_BANNER", value: "🎉 欢迎 · مرحبا · Willkommen" },
	...Array.from({ length: 200 }, (_, i) => ({ key: `FEATURE_FLAG_${String(i + 1).padStart(3, "0")}`, value: i % 2 === 0 ? "true" : "false" })),
]

const Message = UiSchema.TaggedEnum({ EditedHard: { vars: Schema.Array(EnvVar) }, EditedEmpty: { vars: Schema.Array(EnvVar) } })

export const EnvEditorWorstCase = Html.component({
	name: "EnvEditorWorstCase",
	model: Schema.Struct({ hard: Schema.Array(EnvVar), empty: Schema.Array(EnvVar) }),
	message: Message,
}).make({
	init: () => ({ hard, empty: [] }),
	update: {
		EditedHard: ($, { vars }) => $.evolve({ hard: vars }),
		EditedEmpty: ($, { vars }) => $.evolve({ empty: vars }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			EnvEditor(h, {
				key: "hard",
				props: { id: "env-worst", label: "Production (eu-central-1, Northwind Industries Holdings)", value: model.hard },
				onEmit: { RequestedChange: ({ value }) => Message.EditedHard({ vars: value }) },
			}),
			EnvEditor(h, {
				key: "empty",
				props: { id: "env-empty", label: "Preview", value: model.empty },
				onEmit: { RequestedChange: ({ value }) => Message.EditedEmpty({ vars: value }) },
			}),
		),
})

export const example = { title: "Worst case" }
