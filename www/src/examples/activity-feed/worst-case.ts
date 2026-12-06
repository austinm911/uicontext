import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Activity, type ActivityEntry } from "../../../../src/Activity.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstActivity } from "../_shared/worst-activity.ts"
import { bot, christopher, fox, germanLabel, longUrl, ngocHan, worstNow, xiuying } from "../_shared/worst-case.ts"

// 10,000 entries, nearly all from one sync changing the same value, then values as long as a
// sentence or a link, Arabic and Chinese, an agent acting for someone through a long-named
// tool, a date years back, an entry with no values and a restore button.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const sync: Actor = { id: "sync", name: "Northwind Industries Holdings ledger reconciliation integration", kind: "integration" }
const start = Date.parse(worstNow) - 10_000 * 60 * 1000

const older: ReadonlyArray<ActivityEntry> = Array.from({ length: 10_000 - 8 }, (_, i) => ({
	id: `s${i}`,
	actor: sync,
	via: "the API",
	action: "updated the amount to",
	to: { label: `$${(1_284_903_117 + i).toLocaleString("en-US")}.42` },
	at: new Date(start + i * 60 * 1000).toISOString(),
}))

const newest: ReadonlyArray<ActivityEntry> = [
	...worstActivity,
	{ id: "n1", actor: bot, onBehalfOf: christopher, via: `${germanLabel} (Model Context Protocol)`, action: "changed the callback", from: { label: "https://example.com/hook" }, to: { label: longUrl }, at: "2026-12-01T11:59:50Z", restore: "Restore this version" },
	{ id: "n2", actor: ngocHan, action: "renamed the issue", to: { label: "يجب أن يظهر اسم الشركة كاملاً" }, at: "2026-12-01T11:59:55Z" },
	{ id: "n3", actor: xiuying, action: "added a comment", detail: "我来看看发票模板。", at: "2026-12-01T11:59:58Z" },
	{ id: "n4", actor: fox, action: "archived the issue", at: "2026-12-01T12:00:00Z" },
	{ id: "n5", actor: sync, action: "cleared the due date", from: { label: "29 Feb 2032" }, to: null, at: "2026-12-01T12:00:00Z" },
]

// oldest first, as the feed expects
const entries: ReadonlyArray<ActivityEntry> = [...older, ...newest].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

export const ActivityFeedWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Activity(h, { props: { label: "History of ENG-10482", agentId: "activity-worst", entries, now: worstNow, shown: 20, timeZone: "UTC" } }),
	)

export const example = { title: "Worst case" }
