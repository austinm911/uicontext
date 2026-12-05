import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { UploadItem } from "../../../../src/domain/Upload.ts"
import { FormField } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { FileField } from "../../../../src/upload/FileField.ts"

export const example = {
	title: "Several files, kept for the form",
	description: "Up to five signed contracts, as PDFs. They're listed under the field and go with the form when it's sent; a sixth file or a Word document is turned away.",
	order: 2,
}

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)" } })

const Message = UiSchema.TaggedEnum({
	PickedContracts: { files: Schema.Array(Schema.Struct({ name: Schema.String, size: Schema.Number, type: Schema.String })) },
	RequestedRemoveContract: { id: Schema.String },
})

// the form keeps the plain facts; the `File`s would go in a FormData when it's sent
export const DealContracts = Html.component({
	name: "DealContracts",
	model: Schema.Struct({ contracts: Schema.Array(UploadItem), added: Schema.Number }),
	message: Message,
}).make({
	init: () => ({
		contracts: [{ id: "c0", name: "Northwind — Master services agreement (signed).pdf", size: 1_284_000, type: "application/pdf", outcome: { _tag: "Accepted", request: "c0" } }],
		added: 0,
	}),
	update: {
		PickedContracts: ($, { files }) =>
			$.evolve({
				contracts: (all) => [...all, ...files.map((f, i) => ({ id: `c${$.model.added + i + 1}`, ...f, outcome: { _tag: "Accepted" as const, request: `c${$.model.added + i + 1}` } }))],
				added: (n) => n + files.length,
			}),
		RequestedRemoveContract: ($, { id }) => $.evolve({ contracts: (all) => all.filter((c) => c.id !== id) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			FormField(h, { id: "contracts", label: "Signed contracts", description: "PDFs, up to 5 files and 20 MB each." }, (field) =>
				FileField(h, {
					props: {
						field,
						label: "Signed contracts",
						value: model.contracts,
						multiple: true,
						accept: { types: [".pdf"], typeLabel: "PDF", typeNoun: "a PDF", maxSize: 20 * 1024 * 1024, maxFiles: 5 },
					},
					onEmit: {
						RequestedPick: ({ files }) => Message.PickedContracts({ files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) }),
						Refused: () => undefined,
						RequestedRemove: ({ id }) => Message.RequestedRemoveContract({ id }),
						RequestedRetry: () => undefined,
					},
				})),
		),
})
