import type { Html } from "effect/ui/html"
import { Button } from "../../../../src/Button.ts"
import { StatusBadge } from "../../../../src/kit/StatusBadge.ts"
import { PageHeader } from "../../../../src/PageHeader.ts"

export const EnvironmentHeader = <M>(h: Html.H<M>) =>
	PageHeader(h, {
		title: "Production",
		headingLevel: 2,
		density: "compact",
		description: "Runs every workflow marked live. Changes here reach customers.",
		accessory: StatusBadge(h, { tone: "success", label: "Healthy" }),
		actions: [Button(h, { size: "sm" }).children("View logs"), Button(h, { tone: "primary", size: "sm" }).children("Deploy")],
	})

export const example = { title: "Compact", description: "A smaller title and tighter gaps for dense admin screens and panels.", order: 2, uses: "status" }
