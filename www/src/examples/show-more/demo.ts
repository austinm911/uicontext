import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { ShowMore } from "../../../../src/ShowMore.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: { inlineSize: "min(100%, 30rem)", paddingInline: space.md, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	list: { margin: 0, padding: 0, listStyle: "none" },
	row: { display: "flex", justifyContent: "space-between", gap: space.md, paddingBlock: space.sm, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line, fontSize: font.sm },
	id: { fontVariantNumeric: "tabular-nums", color: color.muted },
	amount: { fontVariantNumeric: "tabular-nums", fontWeight: 500 },
})

const TOTAL = 23
const STEP = 8
const customers = ["Harborview Supply", "Halvorsen & Co", "Okafor Studio", "Rivera Bakery", "Lindqvist Design", "Tanaka Freight", "Mendes Clinic", "Novak Print"]
const order = (i: number) => ({ id: `#${String(4120 - i)}`, customer: customers[i % customers.length]!, amount: `$${(48 + ((i * 37) % 260)).toFixed(2)}` })

const Message = UiSchema.TaggedEnum({ RequestedMore: {}, LoadedMore: {} })

// stands in for the server: waits, then the next page is there
const FetchPage = Command.make("FetchPage", {}, () => Effect.sleep("700 millis").pipe(Effect.as(Message.LoadedMore())))

// a store's recent orders, eight at a time; the button waits while a page loads
export const RecentOrders = Html.component({
	name: "RecentOrders",
	model: Schema.Struct({ shown: Schema.Number, loading: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ shown: STEP, loading: false }),
	update: {
		RequestedMore: ($) => $.evolve({ loading: () => true }).run(FetchPage.make({})),
		LoadedMore: ($) => $.evolve({ shown: (n) => Math.min(TOTAL, n + STEP), loading: () => false }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.card)).children(
			h.ul.attrs({ "aria-label": "Recent orders", ...sx(styles.list) }).children(
				Array.from({ length: model.shown }, (_, i) => order(i)).map((o) =>
					h.li.key(o.id).attrs(sx(styles.row)).children(
						h.span.children(h.span.attrs(sx(styles.id)).children(o.id), ` ${o.customer}`),
						h.span.attrs(sx(styles.amount)).children(o.amount),
					)),
			),
			ShowMore(h, { shown: model.shown, total: TOTAL, noun: "order", step: STEP, loading: model.loading, onMore: Message.RequestedMore() }),
		),
})

export const example = { title: "A page at a time" }
