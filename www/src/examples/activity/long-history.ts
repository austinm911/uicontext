import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Activity, type ActivityEntry } from "../../../../src/kit/Activity.ts"
import { sx } from "../../../../src/Sx.ts"
import { ben, mira, now } from "../_shared/team.ts"

// A record a sync has touched every few minutes for a week: 2,400 entries. The feed draws the newest
// page and adds one page per press. A run of one actor's changes folds after three.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const sync: Actor = { id: "sync", name: "Inventory sync", kind: "integration" }
const fields = ["Stock", "Reorder point", "Price", "Supplier"]
const start = Date.parse(now) - 2400 * 4 * 60 * 1000

// a fixed series, so every visitor sees the same history
const entries: ReadonlyArray<ActivityEntry> = Array.from({ length: 2400 }, (_, i) => {
	const at = new Date(start + i * 4 * 60 * 1000).toISOString()
	if (i % 97 === 0) return { id: `l${i}`, actor: i % 2 === 0 ? mira : ben, action: "changed the reorder point to", to: { label: String(40 + (i % 30)) }, at }
	return { id: `l${i}`, actor: sync, via: "the API", action: `updated ${fields[i % fields.length]!.toLowerCase()} to`, to: { label: String(100 + ((i * 37) % 400)) }, at }
})

export const SkuHistory = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Activity(h, {
			props: { label: "History of SKU-2210", agentId: "activity-long", entries, now, shown: 25 },
			onEmit: { RequestedRestore: () => undefined },
		}),
	)

export const example = {
	title: "A long history",
	description: "2,400 entries: the newest 25 show, and each press adds 25 more. Runs of one actor's changes fold.",
	order: 2,
}
