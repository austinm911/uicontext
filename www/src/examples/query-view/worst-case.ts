import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { LoadMore, QueryView } from "../../../../src/QueryView.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { longEmail, longTitle } from "../_shared/worst-case.ts"

// 10,000 runs shown 50 at a time with hard names, a failure whose sentence runs long, and a failure
// the app has no words for, with no way to retry, in a narrow panel
const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 300px)" },
	panel: { padding: space.lg, borderRadius: corner.card, backgroundColor: color.panel, boxShadow: `inset 0 0 0 1px ${color.line}` },
	list: { margin: 0, padding: 0, listStyle: "none", display: "grid", gap: space.sm, fontSize: font.sm, overflowWrap: "anywhere" },
})

type Failure = { readonly _tag: "Unreachable" } | { readonly _tag: "Unknown" }

const names = [longTitle, "Benachrichtigungseinstellungen", "🧾 Invoices", "发票同步", "مزامنة الفواتير", "X"]
const runs = Array.from({ length: 10_000 }, (_, i) => `${names[i % names.length]} #${(10_000 - i).toLocaleString("en-US")}`)

const copy = {
	Unreachable: `Couldn't load the 10,000 runs of “${longTitle}” because ${longEmail} revoked the key.`,
}

const Message = UiSchema.TaggedEnum({ ClickedMore: {}, ClickedRetry: {} })

export const QueryViewWorstCase = Html.component({
	name: "QueryViewWorstCase",
	model: Schema.Struct({ shown: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ shown: 50 }),
	update: {
		ClickedMore: ($) => $.evolve({ shown: (n) => Math.min(n + 50, runs.length) }),
		ClickedRetry: ($) => $.model,
	},
	view: (h, { shown }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.key("ready").attrs(sx(styles.panel)).children(QueryView(h, AsyncResult.success<ReadonlyArray<string>, Failure>(runs), {
				label: "Loading runs",
				ready: (all) => h.div.children(
					h.ul.attrs({ id: "query-view-worst-runs", ...sx(styles.list) }).children(all.slice(0, shown).map((run) => h.li.key(run).children(run))),
					LoadMore(h, { hasMore: shown < all.length, onMore: Message.ClickedMore(), label: `Load older runs (${(all.length - shown).toLocaleString("en-US")} left)`, controls: "query-view-worst-runs" }),
				),
			})),
			h.div.key("failed").attrs(sx(styles.panel)).children(QueryView(h, AsyncResult.fail<Failure, ReadonlyArray<string>>({ _tag: "Unreachable" }), {
				label: "Loading runs",
				copy,
				retry: Message.ClickedRetry(),
				ready: () => null,
			})),
			h.div.key("unknown").attrs(sx(styles.panel)).children(QueryView(h, AsyncResult.fail<Failure, ReadonlyArray<string>>({ _tag: "Unknown" }), {
				label: "Loading runs",
				copy,
				ready: () => null,
			})),
		),
})

export const example = { title: "Worst case" }
