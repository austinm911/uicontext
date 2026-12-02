import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { buttonStyle } from "../../../../src/Button.ts"
import { Sheet } from "../../../../src/Sheet.ts"
import { sx } from "../../../../src/Sx.ts"

const Message = UiSchema.TaggedEnum({ RequestedOpen: {}, RequestedClose: {} })

// `open` lives in your Model: RequestedOpen sets it, RequestedClose clears it
export const DetailsSheet = (h: Html.H<typeof Message.Type>, open: boolean) =>
	Sheet(h, {
		open,
		title: "Invoice INV-2041",
		onRequestedOpen: Message.RequestedOpen(),
		onRequestedClose: Message.RequestedClose(),
		trigger: (sheet) => sheet.trigger(h.button).attrs(sx(...buttonStyle())).children("Details"),
		children: [h.p.children("Due on March 3. Sent to accounts@harbor-supply.example.")],
	})
