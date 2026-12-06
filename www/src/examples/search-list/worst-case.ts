import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { only } from "../../../../src/Emit.ts"
import { SearchList, type SearchListItem } from "../../../../src/SearchList.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl, worstPeople } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

const hard: ReadonlyArray<SearchListItem> = [
	{ value: "long", key: "#1284093", label: longTitle, detail: "Open · Same requester · Christopher Alexander Montgomery III · 14 Sep 2031" },
	{ value: "url", key: "#2", label: longUrl },
	{ value: "rtl", key: "#3", label: "الفاتورة لا تعرض اسم الشركة كاملاً", detail: "مفتوحة · أمس" },
	{ value: "cjk", key: "#4", label: "发票上的公司名称被截断", detail: "已关闭" },
	{ value: "x", label: "x" },
	{ value: "merged", key: "#5", label: "Already merged into this ticket", detail: "Can’t merge twice", disabled: true },
]

// 1,284 tickets the list filters itself
const tickets: ReadonlyArray<SearchListItem> = [
	...hard,
	...Array.from({ length: 1278 }, (_, i) => ({ value: `t${i}`, key: `#${10_000 + i}`, label: `Invoice question ${i + 1}`, detail: i % 3 === 0 ? "Open" : "Closed" })),
]

// people with names that break layouts, each with their avatar
const people: ReadonlyArray<SearchListItem> = worstPeople.map((p) => ({ value: p.value, label: p.label, glyph: p.glyph }))

const Message = UiSchema.TaggedEnum({ PickedTicket: { value: Schema.String }, PickedPerson: { value: Schema.String } })

// a 120-character subject with a long detail, a link with no spaces, Arabic, Chinese, one letter, a locked row, 1,284 rows, one picked; hard names with avatars
export const SearchListWorstCase = Html.component({
	name: "SearchListWorstCase",
	model: Schema.Struct({ ticket: Schema.NullOr(Schema.String), person: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ ticket: "long", person: null }),
	update: {
		PickedTicket: ($, { value }) => $.evolve({ ticket: value }),
		PickedPerson: ($, { value }) => $.evolve({ person: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SearchList(h, {
				key: "tickets",
				props: { label: "Find a ticket", placeholder: "Find a ticket by number, subject or status…", items: tickets, selected: model.ticket },
				onEmit: only({ Picked: ({ value }) => Message.PickedTicket({ value }) }),
			}),
			SearchList(h, {
				key: "people",
				props: { label: "Assign to", items: people, selected: model.person, empty: "Nobody by that name is in Northwind Industries Holdings. Invite them from Members first." },
				onEmit: only({ Picked: ({ value }) => Message.PickedPerson({ value }) }),
			}),
		),
})

export const example = { title: "Worst case" }
