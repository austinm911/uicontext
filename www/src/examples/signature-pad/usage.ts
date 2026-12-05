import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { SignaturePad } from "../../../../src/SignaturePad.ts"

const Message = UiSchema.TaggedEnum({ Signed: { path: Schema.String, text: Schema.String } })

export const Delivery = (h: Html.H<typeof Message.Type>) =>
	SignaturePad(h, { key: "delivery", props: { label: "Received by" }, onEmit: { Changed: ({ path, text }) => Message.Signed({ path, text }) } })
