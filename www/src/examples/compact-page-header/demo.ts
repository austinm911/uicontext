import type { Html } from "@effect/ui/html"
import { Chip } from "../../../../src/compact-dashboard/collection.ts"
import { Button } from "../../../../src/compact-dashboard/controls.ts"
import { PageHeader } from "../../../../src/compact-dashboard/page-header.ts"

export const DeploymentHeader = <M>(h: Html.H<M>) =>
	PageHeader(h, {
		title: "Production",
		description: "Runs every workflow marked live. Changes here reach customers.",
		breadcrumb: [h.a.attr("href", "#environments").children("Environments")],
		accessory: [Chip(h, "Healthy", "green", true)],
		actions: [Button(h, { variant: "outline" }).children("View logs"), Button(h).children("Deploy")],
	})

export const example = { title: "An environment" }
