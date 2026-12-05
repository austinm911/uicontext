import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { EmptyState } from "../../../../src/States.ts"
import { LoadMore, QueryView } from "../../../../src/QueryView.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	panel: { minBlockSize: 220, padding: space.lg, borderRadius: corner.card, backgroundColor: color.panel, boxShadow: `inset 0 0 0 1px ${color.line}` },
	list: { margin: 0, padding: 0, listStyle: "none", display: "grid", gap: space.sm, fontSize: font.sm },
})

const Shown = Schema.Literals(["loading", "failed", "empty", "ready"])
const Message = UiSchema.TaggedEnum({ PickedState: { state: Shown }, ClickedRetry: {}, ClickedMore: {} })

const runs = ["Invoice sync, 9:41", "Invoice sync, 9:12", "Invoice sync, 8:40", "Invoice sync, 8:05", "Invoice sync, 7:31", "Invoice sync, 7:02"]

// stands in for a query: each state is what the runtime would hand the view
const resultOf = (state: typeof Shown.Type) =>
	state === "loading" ? AsyncResult.initial<ReadonlyArray<string>, { readonly _tag: "Unreachable" }>(true)
	: state === "failed" ? AsyncResult.fail<{ readonly _tag: "Unreachable" }, ReadonlyArray<string>>({ _tag: "Unreachable" })
	: AsyncResult.success<ReadonlyArray<string>, { readonly _tag: "Unreachable" }>(state === "empty" ? [] : runs)

export const RunsQuery = Html.component({
	name: "RunsQuery",
	model: Schema.Struct({ state: Shown, shown: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ state: "ready", shown: 3 }),
	update: {
		PickedState: ($, { state }) => $.evolve({ state, shown: 3 }),
		ClickedRetry: ($) => $.evolve({ state: "ready" }),
		ClickedMore: ($) => $.evolve({ shown: runs.length }),
	},
	view: (h, { state, shown }) =>
		h.div.attrs(sx(styles.stack)).children(
			SegmentedControl(h, {
				label: "State",
				size: "sm",
				value: state,
				options: [
					{ value: "loading", label: "Loading" },
					{ value: "failed", label: "Failed" },
					{ value: "empty", label: "Empty" },
					{ value: "ready", label: "Ready" },
				],
				onChange: (value) => Message.PickedState({ state: value === "loading" || value === "failed" || value === "empty" ? value : "ready" }),
			}),
			h.div.attrs(sx(styles.panel)).children(QueryView(h, resultOf(state), {
				label: "Loading runs",
				copy: { Unreachable: "Couldn't load the runs." },
				retry: Message.ClickedRetry(),
				isEmpty: (all) => all.length === 0,
				empty: () => EmptyState(h, { title: "No runs yet", hint: "Runs show here once Invoice sync is triggered." }),
				ready: (all) => h.div.children(
					h.ul.attrs({ id: "query-view-runs", ...sx(styles.list) }).children(all.slice(0, shown).map((run) => h.li.key(run).children(run))),
					LoadMore(h, { hasMore: shown < all.length, onMore: Message.ClickedMore(), label: "Load older runs", controls: "query-view-runs" }),
				),
			})),
		),
})

export const example = { title: "Loading, failed, empty and ready", uses: "segmented-control" }
