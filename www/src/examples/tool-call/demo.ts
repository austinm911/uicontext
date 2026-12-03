import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import type { Citation } from "../../../../src/kit/Cite.ts"
import { type ToolCall, ToolCallRow, ToolCalls } from "../../../../src/kit/ToolCall.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "What the tools did",
	description: "One past-tense row per call, closed until you open it. Three finished calls fold under one line; a running one reads in the present.",
	order: 1,
}

const source = (n: number, title: string, host: string): Citation => ({ id: `s${n}`, label: String(n), title, href: `https://${host}/`, source: host })
const sources = [
	source(1, "Passkey adoption report", "identity-research.example"),
	source(2, "Why people still pick passwords", "ux-quarterly.example"),
	source(3, "Synced passkeys and recovery", "standards-notes.example.org"),
]

const finished: ReadonlyArray<ToolCall> = [
	{ id: "a", tool: "web", title: "Searched the web for “passkey adoption”", status: "succeeded", sources },
	{ id: "b", tool: "read", title: "Read 3 pages", status: "succeeded", sources },
	{ id: "c", tool: "calendar", title: "Searched recent events", status: "succeeded", summary: "4 results", input: "{ \"query\": \"Acme\" }", result: "[4 events]" },
]

const styles = stylex.create({ frame: { display: "grid", gap: space.lg, width: "min(100%, 34rem)" } })

export const ToolCallDemo = Html.component({ name: "ToolCallDemo", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: {},
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			ToolCalls(h, { calls: finished, key: "done" }),
			ToolCallRow(h, { id: "d", tool: "mail", title: "Searched messages", active: "Searching messages", status: "running" }, { key: "live" }),
		),
})
