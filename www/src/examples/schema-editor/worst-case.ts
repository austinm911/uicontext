import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SchemaEditor, type SchemaField } from "../../../../src/SchemaEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// a long name with nowhere to break, a name code can't use, the same name twice, an empty name, a
// choice with no values and one with many, a long description, and objects four deep
const fields: ReadonlyArray<SchemaField> = [
	{ id: "long", parent: null, name: "customerBillingAddressPostalCodeVerificationStatus", type: "string", description: longTitle, required: true },
	{ id: "bad", parent: null, name: "due date", type: "string", description: "", required: false },
	{ id: "twice-1", parent: null, name: "email", type: "string", description: "Where replies go", required: true },
	{ id: "twice-2", parent: null, name: "email", type: "string", description: "", required: false },
	{ id: "empty", parent: null, name: "", type: "number", description: "", required: false },
	{ id: "none", parent: null, name: "priority", type: "enum", description: "How soon it needs a person", required: true, values: [] },
	{ id: "many", parent: null, name: "country", type: "enum", description: "", required: false,
		values: ["Deutschland", "日本", "مصر", "Côte d’Ivoire", "United Kingdom of Great Britain and Northern Ireland", "🇳🇿", "Ελλάδα", "Saint Vincent and the Grenadines"] },
	{ id: "a", parent: null, name: "account", type: "object", description: "", required: false },
	{ id: "b", parent: "a", name: "owner", type: "object", description: "", required: false },
	{ id: "c", parent: "b", name: "addresses", type: "array", items: "object", description: "Every address on file", required: false },
	{ id: "d", parent: "c", name: "line1", type: "string", description: "", required: true },
]

export const SchemaEditorWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		SchemaEditor(h, { key: "worst", props: { label: "update_customer_record_and_notify_account_owner parameters", value: fields, id: "schema-worst" } }),
	)

export const example = { title: "Worst case" }
