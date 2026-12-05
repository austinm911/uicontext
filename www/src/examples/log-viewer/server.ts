import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { LogViewer, type LogLine } from "../../../../src/LogViewer.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const routes = ["GET /v1/projects", "GET /v1/issues?status=open", "POST /v1/comments", "PATCH /v1/issues/ENG-2391", "GET /v1/me"]
const workers = ["api-1", "api-2", "worker-1"]
const start = Date.parse("2026-12-05T14:00:00.000Z")

// an hour of a server's lines, fixed so every visit reads the same: mostly requests, some noise, a few failures
const lines: ReadonlyArray<LogLine> = Array.from({ length: 640 }, (_, i) => {
	const time = new Date(start + i * 5_413).toISOString()
	const source = workers[i % workers.length]!
	if (i % 97 === 41) return { id: String(i), time, level: "error", source, message: `POST /v1/comments 503: search index unavailable (attempt ${(i % 3) + 1} of 3)` }
	if (i % 53 === 7) return { id: String(i), time, level: "warn", source, message: `Slow query on issues (${820 + (i % 7) * 113}ms): SELECT … WHERE project_id = $1 ORDER BY updated_at` }
	if (i % 5 === 3) return { id: String(i), time, level: "debug", source, message: `cache ${i % 2 === 0 ? "hit" : "miss"} issues:list:${i % 11}` }
	const route = routes[i % routes.length]!
	return { id: String(i), time, level: "info", source, message: `${route} 200 in ${12 + (i * 7) % 180}ms` }
})

// a finished log: filter for "503" or "slow", hide Debug and Info to see only what went wrong
export const ServerLog = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		LogViewer(h, { key: "server", props: { label: "api server log", lines, timeZone: "UTC", maxHeight: 360 } }),
	)

export const example = { title: "Finding the failures in a busy log", description: "Type in the filter to narrow the lines and mark the words. The level buttons hide what's noise.", order: 1 }
