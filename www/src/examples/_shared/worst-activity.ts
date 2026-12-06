import type { ActivityEntry } from "../../../../src/Activity.ts"
import { aleksandra, christopher, j, bot, longFile, longTitle } from "./worst-data.ts"

export const worstActivity: ReadonlyArray<ActivityEntry> = [
	{ id: "wa1", actor: aleksandra, action: "changed the status", from: { label: "In Progress" }, to: { label: "Waiting for the customer's legal team" }, at: "2026-12-01T11:59:40Z" },
	{ id: "wa2", actor: bot, onBehalfOf: christopher, via: "Customer escalations routine", action: "attached", to: { label: longFile }, at: "2026-11-20T08:00:00Z" },
	{ id: "wa3", actor: j, action: "renamed the issue", to: { label: longTitle }, at: "2023-03-04T08:00:00Z" },
]
