import type { Html } from "@effect/ui/html"
import { Button } from "../../../../src/Button.ts"
import { PageHeader } from "../../../../src/PageHeader.ts"

export const ProjectsHeader = <M>(h: Html.H<M>, newProject: M) =>
	PageHeader(h, {
		title: "Projects",
		description: "Plan and share work across your team.",
		actions: Button(h, { tone: "primary" }).on("click", newProject).children("New project"),
	})
