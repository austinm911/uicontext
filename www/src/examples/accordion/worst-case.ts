import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Accordion, type AccordionItemData } from "../../../../src/Accordion.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 34rem)" }, answer: { margin: 0 } })

type Question = AccordionItemData & { readonly answer: string }

const questions: ReadonlyArray<Question> = [
	{ value: "long", title: longTitle, meta: "1,284 replies", answer: `See the thread at ${longUrl} for the workaround until the fix ships.` },
	{ value: "word", title: `${germanLabel}überschreibungsrichtlinienverwaltung`, meta: "Optional", answer: "Eine Antwort." },
	{ value: "short", title: "?", answer: "" },
	{ value: "rtl", title: "كيف أغيّر طريقة الدفع لاشتراك الفريق السنوي؟", meta: "٣ إجابات", answer: "من الإعدادات ← الفوترة ← طريقة الدفع. يسري التغيير على الفاتورة التالية." },
	{ value: "cjk", title: "如何导出所有发票？", answer: "设置 → 账单 → 发票，每张发票都可以下载为 PDF。" },
	{ value: "locked", title: "Enterprise contract terms (ask your account owner, Christopher Alexander Montgomery III)", meta: "Locked", disabled: true, answer: "" },
	...Array.from({ length: 24 }, (_, i): Question => ({ value: `q${i}`, title: `Question ${i + 7} of 30`, answer: "🦊".repeat(i + 1) })),
]

const Message = UiSchema.TaggedEnum({ Toggled: { open: Schema.Array(Schema.String) } })

// a 120-character question, a German compound with no break, one character, Arabic, Chinese, a locked one, 30 in all, several open
export const AccordionWorstCase = Html.component({
	name: "AccordionWorstCase",
	model: Schema.Struct({ open: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: ["long", "word", "short", "rtl"] }),
	update: { Toggled: ($, { open }) => $.evolve({ open }) },
	view: (h, { open }) =>
		h.div.attrs(sx(styles.wrap)).children(
			Accordion(h, {
				items: questions,
				open,
				multiple: true,
				boxed: true,
				onOpenChange: (next) => Message.Toggled({ open: next }),
				panel: (q) => h.p.attrs({ dir: "auto", ...sx(styles.answer) }).children(q.answer),
			}),
		),
})

export const example = { title: "Worst case" }
