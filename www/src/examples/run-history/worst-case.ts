import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RunHistory, type RunSummary } from "../../../../src/Runs.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, longTitle, longUrl, xiuying } from "../_shared/worst-data.ts"
import { only } from "../../../../src/Emit.ts"

export const example = {
	title: "Worst case",
	description: "A long title and reason, an unbroken URL, Japanese and Arabic, a run of days, a huge cost, 1,284 replays, a refusal, 200 runs and older ones to load; then an empty history.",
	stage: "fill",
}

const hard: ReadonlyArray<RunSummary> = [
	{
		id: "long", title: longTitle, status: "failed", statusLabel: "Needs action", reason: `${longTitle}. The CRM answered 429 at ${longUrl}`,
		trigger: "Mentioned in #customer-escalations-northwind-industries-holdings", onBehalfOf: aleksandra,
		startedAt: "2026-11-29T15:02:00Z", durationMs: 356_400_000, cost: { value: 1_284_567.891, currency: "USD" },
		version: "v1284", replayCount: 1_284, sideEffects: true, group: "Version 1284 (restated after the audit)",
		can: ["replay", "replayFromStart", "delete"],
	},
	{
		id: "refused", title: "New lead to CRM", status: "succeeded", trigger: longUrl, onBehalfOf: bot,
		startedAt: "2026-11-29T14:00:00Z", durationMs: 1, cost: { value: 0, unit: "tasks" }, test: true, group: "Version 1284 (restated after the audit)",
		can: ["replay", "delete"], outcome: { _tag: "Refused", request: "replay", reason: "The automation is off, so runs can’t be replayed until someone turns it on." },
	},
	{ id: "ja", title: "週次ダイジェスト", status: "running", trigger: "スケジュール", onBehalfOf: xiuying, startedAt: "2026-11-29T13:00:00Z", can: ["stop"] },
	{ id: "ar", title: "تقرير المبيعات الأسبوعي", status: "skipped", reason: "لا يوجد بريد إلكتروني", trigger: "جدول", startedAt: "2026-11-28T09:00:00Z", can: ["delete"] },
	{ id: "far", title: "J", status: "queued", startedAt: "2099-12-31T23:59:00Z", can: [] },
	{ id: "old", title: "🧾", status: "waiting", startedAt: "1999-01-01T00:00:00Z", can: [] },
]

const filler: ReadonlyArray<RunSummary> = Array.from({ length: 200 }, (_, i): RunSummary => ({
	id: `run-${i}`, title: "New lead to CRM", status: i % 7 === 0 ? "failed" : "succeeded", ...(i % 7 === 0 ? { reason: "Rate limit exceeded" } : {}),
	trigger: "Webhook", startedAt: `2026-11-${String(27 - Math.floor(i / 10)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00:00Z`,
	durationMs: 4_200, cost: { value: 2, unit: "tasks" }, group: "Version 1283", can: ["replay", "delete"],
}))

const runs = [...hard, ...filler]

const Message = UiSchema.TaggedEnum({ OpenedRun: { id: Schema.String }, DeletedRuns: { ids: Schema.Array(Schema.String) } })

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "100%" } })

export const RunHistoryWorstCase = Html.component({
	name: "RunHistoryWorstCase",
	model: Schema.Struct({ selected: Schema.NullOr(Schema.String), deleted: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ selected: "long", deleted: [] }),
	update: {
		OpenedRun: ($, { id }) => $.evolve({ selected: id }),
		DeletedRuns: ($, { ids }) => $.evolve({ deleted: (d) => [...d, ...ids] }),
	},
	view: (h, { selected, deleted }) =>
		h.div.attrs(sx(styles.frame)).children(
			RunHistory(h, {
				key: "many",
				props: {
					label: "Run history", status: "ready", timeZone: "Pacific/Kiritimati", selected, selectable: true, hasMore: true,
					notice: { tone: "warning", text: "2 of 1,284 runs couldn’t be replayed: the automation is off." },
					runs: runs.filter((run) => !deleted.includes(run.id)),
				},
				onEmit: only({
					RequestedOpen: ({ id }) => Message.OpenedRun({ id }),
					RequestedDelete: ({ ids }) => Message.DeletedRuns({ ids }),
				}),
			}),
			RunHistory(h, { key: "empty", props: { label: "Empty run history", status: "ready", timeZone: "UTC", runs: [] } }),
		),
})
