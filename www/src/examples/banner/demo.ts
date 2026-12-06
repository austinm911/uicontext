import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Banner } from "../../../../src/Banner.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", alignContent: "start", gap: space.md, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({ Dismissed: { id: Schema.String }, ClickedRetry: {} })

// the bands an app shows across its top: news you can dismiss, and states that stay until they're fixed
export const AppBanners = Html.component({
	name: "AppBanners",
	model: Schema.Struct({ dismissed: Schema.Array(Schema.String), retried: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ dismissed: [], retried: false }),
	update: {
		Dismissed: ($, { id }) => $.evolve({ dismissed: (d) => [...d, id] }),
		ClickedRetry: ($) => $.evolve({ retried: true }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.stack)).children(
			model.dismissed.includes("maintenance")
				? null
				: Banner(h, {
						tone: "info",
						inset: true,
						title: "Scheduled maintenance Sunday, 02:00–03:00 UTC.",
						body: "Sync pauses for up to 20 minutes. Nothing is lost.",
						onDismiss: Message.Dismissed({ id: "maintenance" }),
					}),
			Banner(h, { tone: "warning", inset: true, title: "Your trial ends in 3 days.", action: { label: "Choose a plan", href: "#billing" } }),
			Banner(h, {
				tone: "danger",
				inset: true,
				title: model.retried ? "Trying the card again…" : "Your last payment failed.",
				body: "Update the card ending 4242 to keep your workspace active.",
				action: { label: "Retry payment", onPress: Message.ClickedRetry() },
			}),
		),
})

export const example = { title: "Maintenance, trial and payment", stage: "fill" }
