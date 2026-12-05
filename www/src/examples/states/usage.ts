import type { Html } from "effect/ui/html"
import { EmptyState } from "../../../../src/kit/States.ts"

export const IssuesBody = <M>(h: Html.H<M>, issues: ReadonlyArray<string>) =>
	issues.length === 0
		? EmptyState(h, { title: "No open issues", hint: "Issues you're assigned show here." })
		: h.ul.children(issues.map((title) => h.li.key(title).children(title)))
