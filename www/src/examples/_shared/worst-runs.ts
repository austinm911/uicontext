import type { RunSummary } from "../../../../src/Runs.ts"
import { christopher, longUrl, longTitle, germanLabel } from "./worst-case.ts"

export const worstRuns: ReadonlyArray<RunSummary> = [
	{ id: "wr1", title: longTitle, status: "failed", reason: `Couldn't reach ${longUrl}`, trigger: "Webhook from the billing system", onBehalfOf: christopher, startedAt: "2026-12-01T11:00:00Z", durationMs: 4_620_000, cost: { value: 1284, unit: "tasks" }, replayCount: 1, can: ["replay", "delete"] },
	{ id: "wr2", title: "x", status: "succeeded", startedAt: "2023-01-01T00:00:00Z", can: [] },
	{ id: "wr3", title: germanLabel, status: "running", trigger: "Schedule", startedAt: "2026-12-01T11:59:00Z", durationMs: 0, can: ["stop"] },
]
