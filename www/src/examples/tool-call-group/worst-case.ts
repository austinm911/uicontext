import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type ToolCall, ToolCallGroup } from "../../../../src/ToolCallGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-case.ts"

export const example = {
	title: "Worst case",
	description: "A long path, an unbroken URL, other scripts, a failed command with long output, 1,284 reads folded into one line, and a single call.",
}

const longPath = "packages/design-system/src/components/navigation/sidebar/workspace-switcher/WorkspaceSwitcherMenuItemWithKeyboardShortcut.tsx"

// still running, so it stays open
const running: ReadonlyArray<ToolCall> = [
	{ id: "1", kind: "read", target: longPath, status: "succeeded", duration: 120 },
	{ id: "2", kind: "fetch", target: longUrl, status: "succeeded", duration: 3_400 },
	{ id: "3", kind: "search", target: "請求書 OR فاتورة OR Rechnungsübersicht", status: "succeeded", duration: 800 },
	{ id: "4", kind: "edit", target: longPath, status: "succeeded", additions: 56_591, deletions: 19_914, duration: 4_812_000 },
	{
		id: "5", kind: "run", target: "bun test --coverage --reporter=junit --outfile=reports/junit/api-integration-results.xml src/api", status: "failed", duration: 72_000,
		output: "FAIL src/api/retry.test.ts > retries a 503 up to three times\nExpected: 3\nReceived: 0\n    at /home/runner/work/acme/acme/packages/api/src/retry.test.ts:48:17",
	},
	{ id: "6", kind: "other", target: "", label: "Took a screenshot 📸", status: "succeeded" },
	{ id: "7", kind: "edit", target: "src/i18n/ar.json", status: "running" },
	{ id: "8", kind: "run", target: "bun run build", status: "queued" },
]

const huge: ReadonlyArray<ToolCall> = Array.from({ length: 1_284 }, (_, i): ToolCall =>
	({ id: `r${i}`, kind: "read", target: `vendor/generated/file-${i}.ts`, status: "succeeded", duration: 40 }))

const one: ReadonlyArray<ToolCall> = [{ id: "t", kind: "think", target: "", status: "succeeded", duration: 900 }]

const styles = stylex.create({ frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" } })

export const ToolCallGroupWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ToolCallGroup(h, { key: "running", props: { id: "running", calls: running } }),
		ToolCallGroup(h, { key: "huge", props: { id: "huge", calls: huge } }),
		ToolCallGroup(h, { key: "one", props: { id: "one", calls: one } }),
	)
