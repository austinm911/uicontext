import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SignaturePad } from "../../../../src/SignaturePad.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 28rem)" },
	parcel: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
	got: { margin: 0, fontSize: font.sm, color: color.fg },
})

const Message = UiSchema.TaggedEnum({ Signed: { path: Schema.String, text: Schema.String } })

// a courier's proof of delivery, on a phone at the door
export const ProofOfDelivery = Html.component({
	name: "ProofOfDelivery",
	model: Schema.Struct({ signed: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ signed: false }),
	update: { Signed: ($, { path, text }) => $.evolve({ signed: path !== "" || text !== "" }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.p.attrs(sx(styles.parcel)).children("Parcel 3 of 3 · 12 Rua das Flores, Porto"),
			SignaturePad(h, { key: "delivery", props: { id: "delivery", label: "Received by" }, onEmit: { Changed: ({ path, text }) => Message.Signed({ path, text }) } }),
			h.p.attrs({ role: "status", ...sx(styles.got) }).children(model.signed ? "Ready to confirm delivery." : "Waiting for a signature."),
		),
})

export const example = {
	title: "Proof of delivery",
	description: "`Changed` fires after each stroke, so the app knows at once whether there's a signature.",
	order: 1,
}
