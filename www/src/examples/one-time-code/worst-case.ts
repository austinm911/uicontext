import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted, Schema } from "effect"
import { OneTimeCode } from "../../../../src/OneTimeCode.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longEmail } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 24rem)" } })

const Message = UiSchema.TaggedEnum({
	UpdatedLong: { code: Schema.Redacted(Schema.String) },
	UpdatedWrong: { code: Schema.Redacted(Schema.String) },
	UpdatedMasked: { code: Schema.Redacted(Schema.String) },
})

// ten letters and digits in narrow boxes, a hint with an address that won't break, a refused code, a masked code half typed
export const OneTimeCodeWorstCase = Html.component({
	name: "OneTimeCodeWorstCase",
	model: Schema.Struct({ long: Schema.Redacted(Schema.String), wrong: Schema.Redacted(Schema.String), masked: Schema.Redacted(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ long: Redacted.make("K7Q2M"), wrong: Redacted.make("000000"), masked: Redacted.make("4242") }),
	update: {
		UpdatedLong: ($, { code }) => $.evolve({ long: code }),
		UpdatedWrong: ($, { code }) => $.evolve({ wrong: code }),
		UpdatedMasked: ($, { code }) => $.evolve({ masked: code }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			OneTimeCode(h, {
				key: "long",
				label: "Recovery code from the sheet you saved when you turned on two-step verification",
				value: model.long,
				length: 10,
				kind: "alphanumeric",
				groupSize: 5,
				hint: `We also sent it to ${longEmail}.`,
				onChange: (code) => Message.UpdatedLong({ code }),
			}),
			OneTimeCode(h, {
				key: "wrong",
				label: "Verification code",
				value: model.wrong,
				error: "That code has expired. We sent a new one 2 minutes ago; codes last 10 minutes and you have 1 try left.",
				onChange: (code) => Message.UpdatedWrong({ code }),
			}),
			OneTimeCode(h, {
				key: "masked",
				label: "رمز التحقق",
				value: model.masked,
				length: 8,
				mask: true,
				onChange: (code) => Message.UpdatedMasked({ code }),
			}),
		),
})

export const example = { title: "Worst case" }
