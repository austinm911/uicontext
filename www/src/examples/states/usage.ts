import type { Html } from "@effect/ui/html"
import { Empty, Skeleton } from "../../../../src/kit/States.ts"

export const IssuesBody = <M>(h: Html.H<M>, issues: ReadonlyArray<string> | null) =>
	issues === null
		? Skeleton(h, { label: "Loading issues", shape: "rows", count: 5 })
		: issues.length === 0
			? Empty(h, { title: "No open issues", hint: "Issues you're assigned show here." })
			: h.ul.children(issues.map((title) => h.li.key(title).children(title)))
