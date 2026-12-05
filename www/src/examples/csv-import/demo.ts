import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { CsvImport, type ImportField } from "../../../../src/CsvImport.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 44rem)" },
	note: { margin: 0, fontSize: font.sm, color: color.muted },
})

const fields: ReadonlyArray<ImportField> = [
	{ key: "email", label: "Email", kind: "email", required: true, aliases: ["E-mail address", "Mail"] },
	{ key: "name", label: "Name", aliases: ["Full name"] },
	{ key: "company", label: "Company", aliases: ["Organization", "Account"] },
	{ key: "phone", label: "Phone", aliases: ["Mobile", "Tel"] },
]

// an export from another tool: its own column names, quoted commas, one row with no email and one that's mistyped
const sample = {
	name: "contacts-export.csv",
	text: [
		"Full name,E-mail address,Organization,Mobile,Owner",
		"Ada Okafor,ada@harborview.example,Harborview Supply,+1 415 555 0142,Wei",
		"Tomás García,tomas@northwind-labs.example,\"Northwind Labs, Inc.\",+34 612 555 019,Priya",
		"Priya Raman,priya.raman@example.org,Lumen Health,,Wei",
		"Wei Chen,,Fieldstone Dental,+1 206 555 0199,Ada",
		"Jonas Berg,jonas@@kestrel.example,Kestrel Air,+46 70 555 0123,Ada",
		"Mariam Haddad,mariam@cedarline.example,Cedarline Foods,+961 3 555 012,Priya",
	].join("\n"),
}

const Message = UiSchema.TaggedEnum({ Imported: { count: Schema.Number } })

export const ImportContacts = Html.component({
	name: "ImportContacts",
	model: Schema.Struct({ imported: Schema.NullOr(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ imported: null }),
	update: { Imported: ($, { count }) => $.evolve({ imported: count }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			CsvImport(h, {
				key: "contacts",
				props: { noun: "contact", fields, sample },
				onEmit: { RequestedImport: ({ rows }) => Message.Imported({ count: rows.length }) },
			}),
			model.imported === null ? null : h.p.attrs(sx(styles.note)).children("The app saves the rows now; this demo keeps nothing."),
		),
})

export const example = { title: "Importing contacts", description: "Try the sample file: its columns are matched by name, and the rows with no email or a bad one are skipped." }
