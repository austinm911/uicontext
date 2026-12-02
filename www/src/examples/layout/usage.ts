import type { Html } from "@effect/ui/html"
import { Crumbs, EmptyState, Page } from "../../../../src/Layout.ts"

export const ProjectsPage = <M>(h: Html.H<M>) =>
	Page(h, {
		header: Crumbs(h, ["Northwind Freight", "Projects"]),
		body: [EmptyState(h, { title: "No projects yet", hint: "Projects you create or join show here." })],
	})
