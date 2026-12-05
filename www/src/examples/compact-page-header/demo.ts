import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chip } from "../../../../src/compact-dashboard/collection.ts"
import { Button } from "../../../../src/compact-dashboard/controls.ts"
import { PageHeader } from "../../../../src/compact-dashboard/page-header.ts"
import { sx } from "../../../../src/compact-dashboard/sx.ts"

// on a touch screen the crumb is a whole target
const styles = stylex.create({ crumb: { display: { default: null, "@media (pointer: coarse)": "inline-flex" }, alignItems: "center", minHeight: { default: null, "@media (pointer: coarse)": 44 } } })

export const DeploymentHeader = <M>(h: Html.H<M>) =>
	PageHeader(h, {
		title: "Production",
		description: "Runs every workflow marked live. Changes here reach customers.",
		breadcrumb: [h.a.attrs({ href: "#environments", ...sx(styles.crumb) }).children("Environments")],
		accessory: [Chip(h, "Healthy", "green", true)],
		actions: [Button(h, { variant: "outline" }).children("View logs"), Button(h).children("Deploy")],
	})

export const example = { title: "An environment", uses: "compact-dashboard" }
