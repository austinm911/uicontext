import type { Html } from "@effect/ui/html"
import { PageHeader } from "../../../../src/compact-dashboard/page-header.ts"

export const EnvironmentsHeader = <M>(h: Html.H<M>) =>
	PageHeader(h, { title: "Environments", description: "Where your workflows run." })
