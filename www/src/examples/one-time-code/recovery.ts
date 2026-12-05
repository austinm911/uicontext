import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted, Schema } from "effect"
import { OneTimeCode } from "../../../../src/OneTimeCode.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xxl } })

const Message = UiSchema.TaggedEnum({ UpdatedCode: { field: Schema.String, code: Schema.Redacted(Schema.String) } })

// a backup code has letters, a sign-in PIN is four masked digits, and a disabled field waits for a resend
export const CodeKinds = Html.component({
	name: "CodeKinds",
	model: Schema.Struct({ backup: Schema.Redacted(Schema.String), pin: Schema.Redacted(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ backup: Redacted.make("K7Q"), pin: Redacted.make("") }),
	update: {
		// backup codes are case-blind, so they're stored in capitals
		UpdatedCode: ($, { field, code }) =>
			field === "backup" ? $.evolve({ backup: Redacted.make(Redacted.value(code).toUpperCase()) }) : $.evolve({ pin: code }),
	},
	view: (h, { backup, pin }) =>
		h.div.attrs(sx(styles.stack)).children(
			OneTimeCode(h, {
				key: "backup",
				label: "Backup code",
				value: backup,
				length: 8,
				kind: "alphanumeric",
				hint: "One of the ten codes you saved when you turned on two-step sign-in.",
				onChange: (code) => Message.UpdatedCode({ field: "backup", code }),
			}),
			OneTimeCode(h, { key: "pin", label: "PIN", value: pin, length: 4, mask: true, groupSize: 0, onChange: (code) => Message.UpdatedCode({ field: "pin", code }) }),
			OneTimeCode(h, { key: "waiting", label: "Code", value: Redacted.make(""), disabled: true, hint: "Send a new code to try again.", onChange: (code) => Message.UpdatedCode({ field: "none", code }) }),
		),
})

export const example = { title: "Letters, masked and disabled", order: 1 }
