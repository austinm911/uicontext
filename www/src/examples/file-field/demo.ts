import { Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Button } from "../../../../src/Button.ts"
import { uploadStatus } from "../../../../src/domain/Upload.ts"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { FileField } from "../../../../src/upload/FileField.ts"
import { AddUploads, ChangeUpload, simulatedTransport, uploadsLayer, WatchUploads } from "../../../../src/upload/Uploads.ts"

export const example = {
	title: "A receipt in an expense form",
	description: "The receipt uploads as soon as it's chosen, so Submit is ready when the rest of the form is. Choosing another file replaces it.",
	order: 1,
}

const styles = stylex.create({
	form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 26rem)" },
	pair: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 9rem), 1fr))", gap: space.lg },
	foot: { display: "flex", alignItems: "center", gap: space.md, flexWrap: "wrap" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({
	ChangedMerchant: { value: Schema.String },
	ChangedAmount: { value: Schema.String },
	PickedReceipt: { files: Schema.Array(Schema.instanceOf(File)), replacing: Schema.NullOr(Schema.String) },
	RequestedRemoveReceipt: { id: Schema.String },
	RequestedRetryReceipt: { id: Schema.String },
	SubmittedExpense: {},
})

const ExpenseFormNoDeps = Html.component({
	name: "ExpenseForm",
	model: Schema.Struct({ merchant: Schema.String, amount: Schema.String, submitted: Schema.Boolean }),
	message: Message,
	queries: { uploads: { query: WatchUploads, args: () => ({}) } },
}).make({
	init: () => ({ merchant: "Harbor Café", amount: "412.80", submitted: false }),
	update: {
		ChangedMerchant: ($, { value }) => $.evolve({ merchant: value, submitted: false }),
		ChangedAmount: ($, { value }) => $.evolve({ amount: value, submitted: false }),
		// one receipt: a new one takes the old one's place
		PickedReceipt: ($, { files, replacing }) =>
			$.evolve({ submitted: false }).run(AddUploads.make({ files })).run(...(replacing === null ? [] : [ChangeUpload.make({ id: replacing, action: "remove" })])),
		RequestedRemoveReceipt: ($, { id }) => $.evolve({ submitted: false }).run(ChangeUpload.make({ id, action: "remove" })),
		RequestedRetryReceipt: ($, { id }) => $.run(ChangeUpload.make({ id, action: "retry" })),
		SubmittedExpense: ($) => $.evolve({ submitted: true }),
	},
	view: (h, model) => {
		const receipt = AsyncResult.getOrElse(h.queries.uploads, () => []).slice(-1)
		const current = receipt[0]
		const ready = current !== undefined && uploadStatus(current) === "done" && model.merchant.trim() !== "" && Number(model.amount) > 0
		return h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", Message.SubmittedExpense()).children(
			FormField(h, { id: "merchant", label: "Merchant" }, (attrs) =>
				Input(h).attrs(attrs).value(model.merchant).on("input", ({ value }) => Message.ChangedMerchant({ value }))),
			FormField(h, { id: "amount", label: "Amount (USD)" }, (attrs) =>
				Input(h).attrs({ ...attrs, inputmode: "decimal" }).value(model.amount).on("input", ({ value }) => Message.ChangedAmount({ value }))),
			FormField(h, { id: "receipt", label: "Receipt", description: "A photo or a PDF, up to 10 MB." }, (field) =>
				FileField(h, {
					props: {
						field,
						value: receipt,
						accept: { types: ["image/*", ".pdf"], typeLabel: "a photo or a PDF", typeNoun: "a receipt we can read", maxSize: 10 * 1024 * 1024 },
						placeholder: "No receipt yet",
					},
					onEmit: {
						Picked: ({ files }) => Message.PickedReceipt({ files, replacing: current?.id ?? null }),
						Refused: () => undefined,
						RequestedRemove: ({ id }) => Message.RequestedRemoveReceipt({ id }),
						RequestedRetry: ({ id }) => Message.RequestedRetryReceipt({ id }),
					},
				})),
			h.div.attrs(sx(styles.foot)).children(
				Button(h, { tone: "primary", type: "submit" }).disabled(!ready).children("Submit expense"),
				h.p.attrs({ role: "status", ...sx(styles.note) }).children(
					model.submitted ? "Submitted for approval." : current === undefined ? "Add the receipt to submit." : uploadStatus(current) === "done" ? "" : "Uploading the receipt…",
				),
			),
		)
	},
})

export const ExpenseForm = ExpenseFormNoDeps.pipe(Component.provide(uploadsLayer(simulatedTransport({ bytesPerSecond: 900_000 }), { idPrefix: "receipt" })))
