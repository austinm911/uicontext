import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { showToast, Toaster, ToastProvider } from "../../../../src/Toast.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.md },
})

const Message = UiSchema.TaggedEnum({ ClickedSave: {}, ClickedSync: {}, ClickedExport: {} })

// Inside the Toaster, so its update can send to the provider.
const Actions = Html.component({
	name: "ToastActions",
	model: Schema.Struct({}),
	message: Message,
}).make({
	init: () => ({}),
	update: {
		ClickedSave: ($) => $.send(ToastProvider, showToast({ id: "saved", title: "Changes saved", variant: "success" })),
		ClickedSync: ($) =>
			$.send(ToastProvider, showToast({
				id: "sync-failed",
				title: "Couldn't sync your calendar",
				description: "Reconnect it from Settings → Connections.",
				variant: "danger",
			})),
		// a timeout of 0 keeps it until it's closed
		ClickedExport: ($) =>
			$.send(ToastProvider, showToast({ id: "export", title: "Export ready", description: "It stays here until you close it.", timeout: 0 })),
	},
	view: (h) =>
		h.div.attrs(sx(styles.row)).children(
			Button(h).on("click", Message.ClickedSave()).children("Save changes"),
			Button(h).on("click", Message.ClickedSync()).children("Sync calendar"),
			Button(h, { emphasis: "ghost" }).on("click", Message.ClickedExport()).children("Export workspace"),
		),
})

export const ToastDemo = Html.component({
	name: "ToastDemo",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => Toaster(h, { children: [Actions(h, {})] }),
})

export const example = { title: "Success, failure and a lasting toast" }
