import type { Html } from "effect/ui/html"
import type { AsyncResult } from "effect/reactivity"
import { QueryView } from "../../../../src/QueryView.ts"

export const Notes = <M>(h: Html.H<M>, notes: AsyncResult.AsyncResult<ReadonlyArray<string>, unknown>, retry: M) =>
	QueryView(h, notes, {
		label: "Loading notes",
		isEmpty: (all) => all.length === 0,
		empty: () => h.p.children("No notes yet"),
		retry,
		ready: (all) => h.ul.children(all.map((note) => h.li.key(note).children(note))),
	})
