import type { Html } from "effect/ui/html"
import { closeTab, moveTab, type StripTab, TabStrip } from "../../../../src/TabStrip.ts"
import { only } from "../../../../src/Emit.ts"

type Model = { readonly tabs: ReadonlyArray<StripTab>; readonly current: string | null }

// the app keeps the tabs; `closeTab` also picks the tab to show next
export const Tabs = <M>(h: Html.H<M>, model: Model, changed: (next: Model) => M) =>
	TabStrip(h, {
		props: { label: "Open tabs", tabs: model.tabs, current: model.current },
		onEmit: only({
			RequestedSelect: ({ id }) => changed({ ...model, current: id }),
			RequestedClose: ({ id }) => changed(closeTab(model.tabs, id, model.current)),
			RequestedMove: ({ id, index }) => changed({ ...model, tabs: moveTab(model.tabs, id, index) }),
		}),
	})
