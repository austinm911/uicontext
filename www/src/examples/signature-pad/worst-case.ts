import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SignaturePad } from "../../../../src/SignaturePad.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 28rem)" } })

// a long name on the line and a long label, Arabic, a one-letter name, a pad that must be signed, one that's locked
const pads = [
	{
		id: "long",
		label: "Signature of the authorized representative of the receiving party",
		name: "Christopher Alexander Montgomery III, on behalf of Northwind Industries Holdings",
		hint: "By signing you confirm that every parcel listed above arrived sealed and undamaged, and that you may sign for the company.",
	},
	{ id: "arabic", label: "التوقيع", name: "عبد الرحمن بن عبد العزيز الشهري" },
	{ id: "short", label: "Signature", name: "J", invalid: true },
	{ id: "locked", label: "Witness", name: "王秀英", hint: "Signed on December 1, 2026. It can't be changed.", disabled: true },
]

export const SignaturePadWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		pads.map((props) => SignaturePad(h, { key: props.id, props })),
	)

export const example = { title: "Worst case" }
