import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EmptyNote } from "../../../../src/EmptyNote.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	panel: { display: "grid", inlineSize: "min(100%, 24rem)", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	section: { borderBlockStartWidth: stroke.hairline, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	first: { borderBlockStartWidth: 0 },
	title: { margin: 0, paddingBlockStart: space.md, paddingInline: space.md, fontSize: font.xs, fontWeight: 600, color: color.muted },
	deal: { margin: 0, paddingBlock: space.md, paddingInline: space.md, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({ AddedDeal: {} })

// a company's side panel in a CRM: deals, tickets and notes, two of them empty
export const AccountPanel = Html.component({
	name: "AccountPanel",
	model: Schema.Struct({ deals: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ deals: [] }),
	update: { AddedDeal: ($) => $.evolve({ deals: (d) => [...d, `Renewal ${2027 + d.length} · $48,000`] }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			h.section.attrs(sx(styles.section, styles.first)).children(
				h.h3.attrs(sx(styles.title)).children("Deals"),
				model.deals.length === 0
					? EmptyNote(h, { text: "No open deals with Northwind.", action: { label: "Add a deal", onPress: Message.AddedDeal() } })
					: h.div.children(model.deals.map((d) => h.p.key(d).attrs(sx(styles.deal)).children(d))),
			),
			h.section.attrs(sx(styles.section)).children(h.h3.attrs(sx(styles.title)).children("Open tickets"), EmptyNote(h, { text: "Nothing open. The last ticket closed on 2 December." })),
			h.section.attrs(sx(styles.section)).children(h.h3.attrs(sx(styles.title)).children("Notes"), EmptyNote(h, { text: "No notes yet.", action: { label: "Write one", href: "#notes" } })),
		),
})

export const example = { title: "Empty sections of a panel" }
