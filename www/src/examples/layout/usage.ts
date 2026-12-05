import type { Html } from "effect/ui/html"
import { Crumbs, Page } from "../../../../src/Layout.ts"

export const ProjectsPage = <M>(h: Html.H<M>) =>
	Page(h, {
		header: Crumbs(h, ["Northwind Freight", "Projects"]),
		body: [h.p.children("Projects you create or join show here.")],
	})
