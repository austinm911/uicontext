import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Activity, type ActivityEntry } from "../../../../src/kit/Activity.ts"
import { sx } from "../../../../src/Sx.ts"
import { ada, mira, now, scout } from "../_shared/team.ts"

// A page's versions, newest first, one row each. Restore is off while an agent is still writing.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 32rem)" } })

const versions: ReadonlyArray<ActivityEntry> = [
	{ id: "v4", actor: scout, onBehalfOf: ada, action: "rewrote the summary", at: "2026-12-01T11:40:00Z", restore: "Restore" },
	{ id: "v3", actor: ada, action: "added the rollout plan", at: "2026-12-01T10:05:00Z", restore: "Restore" },
	{ id: "v2", actor: mira, action: "edited the goals", at: "2026-11-30T15:22:00Z", restore: "Restore" },
	{ id: "v1", actor: ada, action: "created the page", at: "2026-11-27T09:00:00Z", restore: "Restore" },
]

export const PageVersions = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Activity(h, {
			props: {
				label: "Versions of Checkout retries",
				agentId: "activity-revisions",
				entries: versions,
				now,
				order: "newest-first",
				presentation: "compact",
				restoreDisabled: "Scout is still writing. Restore when it finishes.",
			},
			onEmit: { RequestedRestore: () => undefined },
		}),
	)

export const example = {
	title: "Versions, newest first",
	description: "`presentation: \"compact\"` gives each version its own row; `restoreDisabled` says why Restore is off.",
	order: 3,
}
