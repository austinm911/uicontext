import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InlineEdit, type InlineEditProps } from "../../../../src/InlineEdit.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ page: { display: "grid", gap: space.xs, inlineSize: "min(100%, 22rem)" } })

const Message = UiSchema.TaggedEnum({ Saved: { key: Schema.String, value: Schema.String } })

const start: Record<string, string> = {
	title: longTitle,
	url: longUrl,
	empty: "",
	rtl: "إعادة تصميم صفحة الدفع",
	one: "x",
}

const fields: ReadonlyArray<{ readonly key: string } & Omit<InlineEditProps, "value">> = [
	{ key: "title", label: "Project name", size: "title" },
	{ key: "url", label: "Link" },
	{ key: "empty", label: "Summary", placeholder: "Add a one-line summary that tells the team what this project is for", allowEmpty: true },
	{ key: "rtl", label: "Arabic name" },
	{ key: "one", label: "Code", maxLength: 1 },
]

// a 120-character title, a link with no spaces, an empty value with a long placeholder, Arabic, one character
export const InlineEditWorstCase = Html.component({
	name: "InlineEditWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.String) }),
	message: Message,
}).make({
	init: () => ({ values: start }),
	update: { Saved: ($, { key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }) },
	view: (h, { values }) =>
		h.div.attrs(sx(styles.page)).children(
			fields.map(({ key, ...field }) =>
				h.div.key(key).children(
					InlineEdit(h, {
						key,
						props: { ...field, value: values[key] ?? "" },
						onEmit: { Committed: ({ value }) => Message.Saved({ key, value }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
