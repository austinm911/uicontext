import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { moreLabel, ShowMore } from "../../../../src/ShowMore.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, inlineSize: "min(100%, 26rem)" },
	who: { margin: 0, fontSize: font.sm, color: color.muted },
	list: { display: "grid", gap: space.xs, margin: 0, paddingInlineStart: space.lg, fontSize: font.sm },
})

const watchers = ["Ada Okafor", "Tomás García", "Priya Raman", "Wei Chen", "Lena Fischer", "Marisol Kowalczyk-Hernández", "Yusuf Demir"]

const Message = UiSchema.TaggedEnum({ Expanded: {} })

// who watches an issue: two names and "5 more" in a sentence, then the whole list centered
export const Watchers = Html.component({
	name: "Watchers",
	model: Schema.Struct({ shown: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ shown: 3 }),
	update: { Expanded: ($) => $.evolve({ shown: () => watchers.length }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.p.attrs(sx(styles.who)).children(`Watching: ${moreLabel(watchers.slice(0, 2), watchers.length, "en")}`),
			h.ul.attrs({ "aria-label": "Watchers", ...sx(styles.list) }).children(watchers.slice(0, model.shown).map((name) => h.li.key(name).children(name))),
			ShowMore(h, { shown: model.shown, total: watchers.length, noun: "watcher", align: "center", onMore: Message.Expanded() }),
		),
})

export const example = { title: "Cut short in place", description: "`moreLabel` writes “Ada, Tomás, and 5 more” in English; `align: \"center\"` stacks the count over the button.", order: 1 }
