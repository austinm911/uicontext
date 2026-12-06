import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Banner } from "../../../../src/Banner.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longUrl } from "../_shared/worst-data.ts"

// a long title and body with an action and a dismiss, an address with nowhere to break, a huge
// amount, a German action, Arabic, and a title alone
const styles = stylex.create({ stack: { display: "grid", alignContent: "start", gap: space.md, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({ Dismissed: { id: Schema.String }, ClickedRetry: {} })

export const BannerWorstCase = Html.component({
	name: "BannerWorstCase",
	model: Schema.Struct({ dismissed: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ dismissed: [] }),
	update: {
		Dismissed: ($, { id }) => $.evolve({ dismissed: (d) => [...d, id] }),
		ClickedRetry: ($) => $.model,
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.stack)).children(
			model.dismissed.includes("long")
				? null
				: Banner(h, {
						tone: "info",
						inset: true,
						title: "Scheduled maintenance for the European data centers on Sunday, January 1, 2099, from 02:00 to 06:00 UTC.",
						body: `Sync pauses for all 1,284 workspaces. Questions go to ${longEmail}.`,
						action: { label: "Read the status page", href: longUrl },
						onDismiss: Message.Dismissed({ id: "long" }),
					}),
			Banner(h, {
				tone: "danger",
				inset: true,
				title: "Your last payment of $1,284,000.00 failed.",
				action: { label: germanLabel, onPress: Message.ClickedRetry() },
			}),
			model.dismissed.includes("rtl")
				? null
				: Banner(h, {
						tone: "warning",
						inset: true,
						title: "تنتهي الفترة التجريبية خلال 3 أيام.",
						body: "اختر خطة للحفاظ على مساحة العمل.",
						onDismiss: Message.Dismissed({ id: "rtl" }),
					}),
			Banner(h, { inset: true, title: "🚧" }),
		),
})

export const example = { title: "Worst case", stage: "fill" }
