import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { buttonStyle } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { Tip, TipGroup } from "../../../../src/Tip.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.sm, paddingBlock: space.xxl, inlineSize: "min(100%, 30rem)" },
})

const tips = [
	{ id: "long", label: "Sync", text: "Syncs every connected calendar, inbox and drive for all 1,284 members. It can take up to 45 minutes on a large workspace, and you can keep working while it runs." },
	{ id: "url", label: "Link", text: longUrl },
	{ id: "email", label: "Owner", text: longEmail },
	{ id: "de", label: "Einstellungen", text: germanLabel },
	{ id: "rtl", label: "مساعدة", text: "اضغط مرتين لفتح الإعدادات المتقدمة" },
	{ id: "short", label: "?", text: "x" },
]

const Message = UiSchema.TaggedEnum({ RequestedOpenTip: { id: Schema.String }, RequestedCloseTip: { id: Schema.String } })

// a paragraph-long tip, a link and an address with nowhere to break, a German compound, Arabic, one letter
export const TooltipWorstCase = Html.component({
	name: "TooltipWorstCase",
	model: Schema.Struct({ tip: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ tip: "long" }),
	update: {
		RequestedOpenTip: ($, { id }) => $.evolve({ tip: id }),
		RequestedCloseTip: ($, { id }) => ($.model.tip === id ? $.evolve({ tip: null }) : $.model),
	},
	view: (h, { tip }) =>
		TipGroup(h, () =>
			h.div.attrs(sx(styles.row)).children(
				tips.map((t) =>
					Tip(h, {
						key: t.id,
						open: tip === t.id,
						text: t.text,
						side: "bottom",
						onOpenChange: (open) => (open ? Message.RequestedOpenTip({ id: t.id }) : Message.RequestedCloseTip({ id: t.id })),
						trigger: (tooltip) => tooltip.trigger(h.button).attrs({ type: "button", dir: "auto", ...sx(...buttonStyle({ size: "sm" })) }).children(t.label),
					})),
			),
		),
})

export const example = { title: "Worst case", uses: "button" }
